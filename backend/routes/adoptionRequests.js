const express = require('express');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const logActivity = require('../utils/logActivity');

const router = express.Router();

const HOME_TYPES = [
  'House - owned', 'House - rented',
  'Apartment or condo - owned', 'Apartment or condo - rented',
  'Dorm or boarding house',
];
const EXPERIENCE = ['First-time owner', 'Had pets before', 'Currently have pets'];

function validate(b) {
  if (!HOME_TYPES.includes(b.home_type)) return 'Please select your home type';
  if (!EXPERIENCE.includes(b.pet_experience)) return 'Please select your pet experience';
  if (!b.reason || !b.reason.trim()) return 'Please tell us why you want to adopt';
  if (!b.contact_number || !/^[0-9+\-\s]{7,20}$/.test(b.contact_number.trim())) {
    return 'Please enter a valid contact number';
  }
  return null;
}

// CLIENT: my requests (before any /:id route)
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ar.*, c.name AS cat_name, c.photo AS cat_photo
       FROM adoption_requests ar
       JOIN cats c ON ar.cat_id = c.id
       WHERE ar.user_id = ?
       ORDER BY ar.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ADMIN: all requests with search and filter (JOINs with aliases)
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  const { search = '', status = '' } = req.query;

  let sql = `
    SELECT ar.id, ar.status, ar.home_type, ar.pet_experience, ar.reason,
           ar.contact_number, ar.admin_remarks, ar.created_at,
           DATE_FORMAT(ar.agreed_adoption_at, '%Y-%m-%d %H:%i') AS agreed_at,
           c.id AS cat_id, c.name AS cat_name, c.photo AS cat_photo,
           b.breed_name AS breed,
           u.full_name AS requested_by, u.email AS requester_email
    FROM adoption_requests ar
    JOIN cats c ON ar.cat_id = c.id
    LEFT JOIN breeds b ON c.breed_id = b.id
    JOIN users u ON ar.user_id = u.id
    WHERE 1=1`;
  const params = [];

  if (status) {
    sql += ' AND ar.status = ?';
    params.push(status);
  }
  if (search) {
    sql += ' AND (c.name LIKE ? OR u.full_name LIKE ? OR ar.reason LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY ar.created_at DESC';

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CREATE (clients only). The cat must be Available, and becomes Pending.
router.post('/', verifyToken, async (req, res) => {
  if (req.user.role === 'admin') {
    return res.status(403).json({ message: 'Admins cannot send adoption requests' });
  }
  const b = req.body;
  if (!b.cat_id) return res.status(400).json({ message: 'Cat is required' });
  const problem = validate(b);
  if (problem) return res.status(400).json({ message: problem });
  if (b.agreed !== true) {
    return res.status(400).json({ message: 'You must agree to the Adoption Agreement' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [cats] = await conn.query('SELECT id, name, status FROM cats WHERE id = ? FOR UPDATE', [b.cat_id]);
    const cat = cats[0];
    if (!cat || cat.status !== 'Available') {
      await conn.rollback();
      return res.status(409).json({ message: 'This cat is no longer available for adoption' });
    }

    const [existingReq] = await conn.query(
      `SELECT id, status FROM adoption_requests
       WHERE user_id = ? AND cat_id = ? AND status IN ('Pending', 'Approved')
       LIMIT 1`,
      [req.user.id, cat.id]
    );
    if (existingReq.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        message: `You already have a ${existingReq[0].status.toLowerCase()} adoption request for ${cat.name}.`,
      });
    }

    const [result] = await conn.query(
      `INSERT INTO adoption_requests
         (cat_id, user_id, home_type, pet_experience, reason, contact_number, agreed_adoption_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [cat.id, req.user.id, b.home_type, b.pet_experience, b.reason.trim(), b.contact_number.trim()]
    );
    await conn.query("UPDATE cats SET status = 'Pending' WHERE id = ?", [cat.id]);
    await conn.commit();

    await logActivity(req, req.user.id, 'Sent adoption request', 'Adoption Requests',
      `Request #${result.insertId} for cat "${cat.name}" (ID ${cat.id})`);
    res.status(201).json({ message: 'Request sent', id: result.insertId });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
});

// UPDATE (owner only, only while Pending)
router.put('/:id', verifyToken, async (req, res) => {
  const b = req.body;
  const problem = validate(b);
  if (problem) return res.status(400).json({ message: problem });

  try {
    const [rows] = await db.query('SELECT * FROM adoption_requests WHERE id = ?', [req.params.id]);
    const request = rows[0];
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own requests' });
    }
    if (request.status !== 'Pending') {
      return res.status(403).json({ message: 'This request has already been decided and can no longer be edited' });
    }

    await db.query(
      `UPDATE adoption_requests SET home_type=?, pet_experience=?, reason=?, contact_number=? WHERE id=?`,
      [b.home_type, b.pet_experience, b.reason.trim(), b.contact_number.trim(), req.params.id]
    );
    await logActivity(req, req.user.id, 'Updated adoption request', 'Adoption Requests', `Updated request #${req.params.id}`);
    res.json({ message: 'Request updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CANCEL (owner only, only while Pending). The cat becomes Available again.
router.patch('/:id/cancel', verifyToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM adoption_requests WHERE id = ? FOR UPDATE', [req.params.id]);
    const request = rows[0];
    if (!request) {
      await conn.rollback();
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.user_id !== req.user.id) {
      await conn.rollback();
      return res.status(403).json({ message: 'You can only cancel your own requests' });
    }
    if (request.status !== 'Pending') {
      await conn.rollback();
      return res.status(403).json({ message: 'This request has already been decided and cannot be cancelled' });
    }

    await conn.query("UPDATE adoption_requests SET status = 'Cancelled' WHERE id = ?", [request.id]);
    await conn.query("UPDATE cats SET status = 'Available' WHERE id = ?", [request.cat_id]);
    await conn.commit();

    await logActivity(req, req.user.id, 'Cancelled adoption request', 'Adoption Requests', `Cancelled request #${request.id}`);
    res.json({ message: 'Request cancelled' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
});

// ADMIN: approve or reject a Pending request
router.patch('/:id/decision', verifyToken, requireAdmin, async (req, res) => {
  const { status, admin_remarks } = req.body;
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: 'Decision must be Approved or Rejected' });
  }
  if (status === 'Rejected' && !(admin_remarks && admin_remarks.trim())) {
    return res.status(400).json({ message: 'Please add a remark explaining the rejection' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM adoption_requests WHERE id = ? FOR UPDATE', [req.params.id]);
    const request = rows[0];
    if (!request) {
      await conn.rollback();
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'Pending') {
      await conn.rollback();
      return res.status(409).json({ message: 'This request was already decided or cancelled' });
    }

    await conn.query('UPDATE adoption_requests SET status = ?, admin_remarks = ? WHERE id = ?',
      [status, admin_remarks ? admin_remarks.trim() : null, request.id]);
    await conn.query('UPDATE cats SET status = ? WHERE id = ?',
      [status === 'Approved' ? 'Adopted' : 'Available', request.cat_id]);
    await conn.commit();

    await logActivity(req, req.user.id, `${status} adoption request`, 'Adoption Requests',
      `Request #${request.id} for cat ID ${request.cat_id} was ${status.toLowerCase()}`);
    res.json({ message: `Request ${status.toLowerCase()}` });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
});

// ADMIN: delete a request (approved ones are kept as the adoption record)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM adoption_requests WHERE id = ? FOR UPDATE', [req.params.id]);
    const request = rows[0];
    if (!request) {
      await conn.rollback();
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status === 'Approved') {
      await conn.rollback();
      return res.status(409).json({ message: 'Approved requests are the adoption record and cannot be deleted' });
    }

    if (request.status === 'Pending') {
      await conn.query("UPDATE cats SET status = 'Available' WHERE id = ?", [request.cat_id]);
    }
    await conn.query('DELETE FROM adoption_requests WHERE id = ?', [request.id]);
    await conn.commit();

    await logActivity(req, req.user.id, 'Deleted adoption request', 'Adoption Requests', `Deleted request #${request.id}`);
    res.json({ message: 'Request deleted' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
});

module.exports = router;