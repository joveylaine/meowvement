const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const logActivity = require('../utils/logActivity');
const { checkDuplicateStrayReport } = require('../utils/duplicateCheck');

const router = express.Router();

const LOOKS_OWNED = ['yes', 'no', 'not_sure'];
const STATUSES = ['Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter', 'Rejected'];

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, 'report-' + Date.now() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG, or WEBP images are allowed'), ok);
  },
});

function handleUpload(req, res, next) {
  upload.single('photo')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });
}

function removePhoto(filename) {
  if (!filename) return;
  fs.unlink(path.join(uploadDir, filename), () => {});
}

function validate(b) {
  if (!b.location || !b.location.trim()) return 'Location is required';
  if (!b.date_seen) return 'Date seen is required';
  if (isNaN(Date.parse(b.date_seen))) return 'Invalid date';
  if (new Date(b.date_seen) > new Date(Date.now() + 24 * 60 * 60 * 1000)) {
    return 'Date seen cannot be in the future';
  }
  if (!b.looks_owned || !LOOKS_OWNED.includes(b.looks_owned)) {
    return 'Please tell us if the cat looks owned';
  }
  if (!b.description || !b.description.trim()) return 'Description is required';
  return null;
}

// CLIENT: my own reports (must come before any /:id route)
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, DATE_FORMAT(r.date_seen, '%Y-%m-%d') AS date_seen
       FROM stray_reports r
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ADMIN: all reports with search and filter
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  const { search = '', status = '' } = req.query;

  let sql = `
    SELECT r.*, DATE_FORMAT(r.date_seen, '%Y-%m-%d') AS date_seen,
           u.full_name AS reported_by, u.contact_number AS contact
    FROM stray_reports r
    JOIN users u ON r.user_id = u.id
    WHERE 1=1`;
  const params = [];

  if (status) {
    sql += ' AND r.status = ?';
    params.push(status);
  }
  if (search) {
    sql += ' AND (r.location LIKE ? OR r.description LIKE ? OR u.full_name LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY r.created_at DESC';

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CREATE (any logged-in user)
router.post('/', verifyToken, handleUpload, async (req, res) => {
  const b = req.body;
  const problem = validate(b);
  if (problem) {
    removePhoto(req.file?.filename);
    return res.status(400).json({ message: problem });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'A photo is required so the shelter can verify the report' });
  }

  try {
    const dupCheck = await checkDuplicateStrayReport(db, {
      file: req.file,
      location: b.location,
      forceSubmit: b.force_submit === 'true',
    });

    if (dupCheck.blocked) {
      removePhoto(req.file?.filename);
      return res.status(dupCheck.status).json(dupCheck);
    }

    const [result] = await db.query(
      `INSERT INTO stray_reports (user_id, location, description, photo, photo_hash, date_seen, looks_owned)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        b.location.trim(),
        b.description || null,
        req.file ? req.file.filename : null,
        dupCheck.photoHash,
        b.date_seen || null,
        b.looks_owned || 'not_sure',
      ]
    );
    await logActivity(req, req.user.id, 'Reported stray', 'Stray Reports',
      `Report #${result.insertId} at "${b.location.trim()}"`);
    res.status(201).json({ message: 'Report submitted', id: result.insertId });
  } catch (err) {
    console.error(err);
    removePhoto(req.file?.filename);
    res.status(500).json({ message: 'Server error' });
  }
});

// UPDATE (owner only, and only while status is Reported)
router.put('/:id', verifyToken, handleUpload, async (req, res) => {
  const b = req.body;
  const problem = validate(b);
  if (problem) {
    removePhoto(req.file?.filename);
    return res.status(400).json({ message: problem });
  }

  try {
    const [rows] = await db.query('SELECT * FROM stray_reports WHERE id = ?', [req.params.id]);
    const report = rows[0];
    if (!report) {
      removePhoto(req.file?.filename);
      return res.status(404).json({ message: 'Report not found' });
    }
    if (report.user_id !== req.user.id) {
      removePhoto(req.file?.filename);
      return res.status(403).json({ message: 'You can only edit your own reports' });
    }
    if (report.status !== 'Reported') {
      removePhoto(req.file?.filename);
      return res.status(403).json({ message: 'This report is already being reviewed and can no longer be edited' });
    }

    if (!req.file && !report.photo) {
      return res.status(400).json({ message: 'Please upload a photo for this report' });
    }

    let photo = report.photo;
    let photoHash = report.photo_hash;

    if (req.file) {
      const dupCheck = await checkDuplicateStrayReport(db, {
        file: req.file,
        location: b.location,
        excludeReportId: report.id,
        forceSubmit: true,
      });

      if (dupCheck.blocked) {
        removePhoto(req.file?.filename);
        return res.status(dupCheck.status).json(dupCheck);
      }

      photo = req.file.filename;
      photoHash = dupCheck.photoHash;
    }

    await db.query(
      `UPDATE stray_reports SET location=?, description=?, photo=?, photo_hash=?, date_seen=?, looks_owned=? WHERE id=?`,
      [
        b.location.trim(),
        b.description || null,
        photo,
        photoHash,
        b.date_seen || null,
        b.looks_owned || 'not_sure',
        req.params.id,
      ]
    );
    if (req.file) removePhoto(report.photo);

    await logActivity(req, req.user.id, 'Updated stray report', 'Stray Reports', `Updated report #${req.params.id}`);
    res.json({ message: 'Report updated' });
  } catch (err) {
    console.error(err);
    removePhoto(req.file?.filename);
    res.status(500).json({ message: 'Server error' });
  }
});

// ADMIN: update status and remarks
router.patch('/:id/status', verifyToken, requireAdmin, async (req, res) => {
  const { status, remarks } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  if (['Rejected', 'Possible Owner'].includes(status) && !(remarks && remarks.trim())) {
    return res.status(400).json({ message: 'Please add a remark for this status' });
  }

  try {
    const [rows] = await db.query('SELECT * FROM stray_reports WHERE id = ?', [req.params.id]);
    const report = rows[0];
    if (!report) return res.status(404).json({ message: 'Report not found' });

    await db.query('UPDATE stray_reports SET status = ?, remarks = ? WHERE id = ?',
      [status, remarks ? remarks.trim() : null, req.params.id]);

    await logActivity(req, req.user.id, 'Updated report status', 'Stray Reports',
      `Report #${req.params.id}: ${report.status} to ${status}`);
    res.json({ message: 'Status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE (owner while status is Reported, or admin any time)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM stray_reports WHERE id = ?', [req.params.id]);
    const report = rows[0];
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin) {
      if (report.user_id !== req.user.id) {
        return res.status(403).json({ message: 'You can only delete your own reports' });
      }
      if (report.status !== 'Reported') {
        return res.status(403).json({ message: 'This report is already being reviewed and can no longer be deleted' });
      }
    }

    await db.query('DELETE FROM stray_reports WHERE id = ?', [req.params.id]);
    removePhoto(report.photo);

    await logActivity(req, req.user.id, 'Deleted stray report', 'Stray Reports', `Deleted report #${report.id}`);
    res.json({ message: 'Report deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'A cat is linked to this report, so it cannot be deleted.' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;