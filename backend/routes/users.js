const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const logActivity = require('../utils/logActivity');

const router = express.Router();

const ROLES = ['client', 'admin'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,20}$/;

function checkProfile(b) {
  if (!b.full_name || !b.full_name.trim()) return 'Full name is required';
  if (b.contact_number && !PHONE_RE.test(b.contact_number.trim())) {
    return 'Please enter a valid contact number';
  }
  return null;
}

async function isHeadAdminUser(userId) {
  const [rows] = await db.query(
    "SELECT MIN(id) AS headId FROM users WHERE role = 'admin'"
  );
  const headId = rows[0]?.headId;
  return headId != null && Number(userId) === Number(headId);
}

/* ---------- Own profile (any logged-in user). Keep these above the /:id routes. ---------- */

router.get('/me', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, full_name, email, contact_number, address, role, avatar_id,
              DATE_FORMAT(created_at, '%Y-%m-%d') AS member_since
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/me/avatar', verifyToken, async (req, res) => {
  const avatarId = String(req.body.avatar_id || '').trim();
  if (!avatarId || avatarId.length > 50) {
    return res.status(400).json({ message: 'Invalid avatar selection' });
  }

  try {
    await db.query('UPDATE users SET avatar_id = ? WHERE id = ?', [avatarId, req.user.id]);
    res.json({ message: 'Avatar updated', avatar_id: avatarId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/me', verifyToken, async (req, res) => {
  const b = req.body;
  const problem = checkProfile(b);
  if (problem) return res.status(400).json({ message: problem });

  try {
    const avatarId = b.avatar_id ? String(b.avatar_id).trim() : null;
    if (avatarId) {
      await db.query(
        'UPDATE users SET full_name = ?, contact_number = ?, address = ?, avatar_id = ? WHERE id = ?',
        [b.full_name.trim(), b.contact_number ? b.contact_number.trim() : null,
         b.address ? b.address.trim() : null, avatarId, req.user.id]
      );
    } else {
      await db.query(
        'UPDATE users SET full_name = ?, contact_number = ?, address = ? WHERE id = ?',
        [b.full_name.trim(), b.contact_number ? b.contact_number.trim() : null,
         b.address ? b.address.trim() : null, req.user.id]
      );
    }
    await logActivity(req, req.user.id, 'Updated profile', 'Users', 'Updated own profile');
    res.json({ message: 'Profile updated', full_name: b.full_name.trim(), avatar_id: avatarId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/me/password', verifyToken, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) {
    return res.status(400).json({ message: 'Please fill in all password fields' });
  }
  if (new_password.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }
  if (current_password === new_password) {
    return res.status(400).json({ message: 'New password must be different from the current one' });
  }

  try {
    const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    const ok = rows[0] && (await bcrypt.compare(current_password, rows[0].password));
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });

    const hashed = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    await logActivity(req, req.user.id, 'Changed password', 'Users', 'Changed own password');
    res.json({ message: 'Password changed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ---------- Admin: manage all users ---------- */

router.get('/', verifyToken, requireAdmin, async (req, res) => {
  const { search = '', role = '' } = req.query;

  let sql = `SELECT id, full_name, email, contact_number, address, role, avatar_id,
                    DATE_FORMAT(created_at, '%Y-%m-%d') AS registered
             FROM users WHERE 1=1`;
  const params = [];

  if (role && ROLES.includes(role)) {
    sql += ' AND role = ?';
    params.push(role);
  }
  if (search) {
    sql += ' AND (full_name LIKE ? OR email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  sql += ` ORDER BY
             CASE WHEN role = 'admin' THEN 1 ELSE 0 END ASC,
             created_at DESC,
             id DESC`;

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', verifyToken, requireAdmin, async (req, res) => {
  const b = req.body;
  const problem = checkProfile(b);
  if (problem) return res.status(400).json({ message: problem });
  if (!b.email || !EMAIL_RE.test(b.email.trim())) {
    return res.status(400).json({ message: 'Please enter a valid email' });
  }
  if (!b.password || b.password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (!ROLES.includes(b.role)) return res.status(400).json({ message: 'Invalid role' });

  try {
    if (b.role === 'admin' && !(await isHeadAdminUser(req.user.id))) {
      return res.status(403).json({ message: 'Only the Head Admin can create admin accounts' });
    }

    const email = b.email.trim().toLowerCase();
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(409).json({ message: 'Email is already registered' });

    const hashed = await bcrypt.hash(b.password, 10);
    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password, contact_number, address, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [b.full_name.trim(), email, hashed,
       b.contact_number ? b.contact_number.trim() : null,
       b.address ? b.address.trim() : null, b.role]
    );
    await logActivity(req, req.user.id, 'Created user', 'Users', `Created ${b.role} account for ${email} (ID ${result.insertId})`);
    res.status(201).json({ message: 'User created', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid user' });

  const b = req.body;
  const problem = checkProfile(b);
  if (problem) return res.status(400).json({ message: problem });
  if (!ROLES.includes(b.role)) return res.status(400).json({ message: 'Invalid role' });
  if (b.password && b.password.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }
  if (id === Number(req.user.id) && b.role !== req.user.role) {
    return res.status(400).json({ message: 'You cannot change your own role' });
  }

  try {
    const [rows] = await db.query('SELECT id, email, role FROM users WHERE id = ?', [id]);
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });

    const requesterIsHead = await isHeadAdminUser(req.user.id);
    if (rows[0].role === 'admin' && id !== Number(req.user.id) && !requesterIsHead) {
      return res.status(403).json({ message: 'Only the Head Admin can modify other admin accounts' });
    }
    if (b.role !== rows[0].role && !requesterIsHead) {
      return res.status(403).json({ message: 'Only the Head Admin can change user roles' });
    }

    await db.query(
      'UPDATE users SET full_name = ?, contact_number = ?, address = ?, role = ? WHERE id = ?',
      [b.full_name.trim(), b.contact_number ? b.contact_number.trim() : null,
       b.address ? b.address.trim() : null, b.role, id]
    );
    if (b.password) {
      const hashed = await bcrypt.hash(b.password, 10);
      await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, id]);
    }
    await logActivity(req, req.user.id, 'Updated user', 'Users',
      `Updated account of ${rows[0].email} (ID ${id})${b.password ? ', password reset' : ''}`);
    res.json({ message: 'User updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid user' });
  if (id === Number(req.user.id)) return res.status(400).json({ message: 'You cannot delete your own account' });

  try {
    const [rows] = await db.query('SELECT id, email, role FROM users WHERE id = ?', [id]);
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });

    if (rows[0].role === 'admin' && !(await isHeadAdminUser(req.user.id))) {
      return res.status(403).json({ message: 'Only the Head Admin can delete admin accounts' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [id]);
    await logActivity(req, req.user.id, 'Deleted user', 'Users', `Deleted account of ${rows[0].email} (ID ${id})`);
    res.json({ message: 'User deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'This user has stray reports or adoption requests, which must be kept as records, so the account cannot be deleted.',
      });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;