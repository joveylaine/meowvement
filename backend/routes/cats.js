const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const logActivity = require('../utils/logActivity');
const { computeFileHash, checkDuplicateCatListing } = require('../utils/duplicateCheck');

const router = express.Router();

const GENDERS = ['Male', 'Female', 'Unknown'];
const STATUSES = ['Rescued', 'In Shelter', 'Available', 'Pending', 'Adopted', 'Returned', 'Claimed'];
const COLORS = [
  'Black', 'White', 'Gray', 'Orange', 'Cream', 'Brown', 'Calico',
  'Tortoiseshell', 'Tabby', 'Black and White', 'Gray and White', 'Orange and White', 'Other',
];
const AGES = [
  'Kitten (under 6 months)', 'Young (6 months to 1 year)',
  'Adult (1 to 7 years)', 'Senior (over 7 years)',
];

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase()),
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
  if (!b.name || !b.name.trim()) return 'Cat name is required';
  if (!GENDERS.includes(b.gender)) return 'Invalid gender';
  if (!STATUSES.includes(b.status)) return 'Invalid status';
  if (!COLORS.includes(b.color)) return 'Please select a color';
  if (!AGES.includes(b.age)) return 'Please select an age group';
  if (!b.breed_id) return 'Please select a breed';
  if (!b.description || !b.description.trim()) return 'Description is required';
  return null;
}

// READ (list with search and filters). Clients only see Available cats.
router.get('/', verifyToken, async (req, res) => {
  const { search = '', breed = '', color = '', gender = '', status = '' } = req.query;

  let sql = `
    SELECT c.*, b.breed_name AS breed
    FROM cats c
    LEFT JOIN breeds b ON c.breed_id = b.id
    WHERE 1=1`;
  const params = [];

  if (req.user.role !== 'admin') {
    sql += " AND c.status = 'Available'";
  } else if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  if (search) {
    sql += ' AND (c.name LIKE ? OR c.color LIKE ? OR c.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (breed) {
    sql += ' AND c.breed_id = ?';
    params.push(breed);
  }
  if (color) {
    sql += ' AND c.color = ?';
    params.push(color);
  }
  if (gender) {
    sql += ' AND c.gender = ?';
    params.push(gender);
  }
  sql += ' ORDER BY c.created_at DESC';

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// READ ONE (clients can only see Available cats)
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, b.breed_name AS breed
       FROM cats c LEFT JOIN breeds b ON c.breed_id = b.id
       WHERE c.id = ?`,
      [req.params.id]
    );
    const cat = rows[0];
    if (!cat || (req.user.role !== 'admin' && cat.status !== 'Available')) {
      return res.status(404).json({ message: 'Cat not found' });
    }
    res.json(cat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CREATE (admin only)
router.post('/', verifyToken, requireAdmin, handleUpload, async (req, res) => {
  const b = req.body;
  const problem = validate(b);
  if (problem) {
    removePhoto(req.file?.filename);
    return res.status(400).json({ message: problem });
  }

  let photoFilename = req.file ? req.file.filename : null;

  // Support promoting an existing stray report photo safely (copied so report deletion won't break cat photo)
  if (!photoFilename && b.existing_photo) {
    const safeName = path.basename(b.existing_photo);
    const srcPath = path.join(uploadDir, safeName);
    if (fs.existsSync(srcPath)) {
      const copiedName = `${Date.now()}-${safeName}`;
      fs.copyFileSync(srcPath, path.join(uploadDir, copiedName));
      photoFilename = copiedName;
    }
  }

  if (!photoFilename) {
    return res.status(400).json({ message: 'A photo is required' });
  }

  const reportId = b.report_id ? Number(b.report_id) : null;

  try {
    const dupCheck = await checkDuplicateCatListing(db, {
      file: { path: path.join(uploadDir, photoFilename) },
      reportId,
    });

    if (dupCheck.blocked) {
      removePhoto(photoFilename);
      return res.status(dupCheck.status).json({ message: dupCheck.message });
    }

    const [result] = await db.query(
      `INSERT INTO cats (name, breed_id, gender, age, color, description, photo, photo_hash, report_id, vaccinated, neutered, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.name.trim(),
        b.breed_id || null,
        b.gender,
        b.age || null,
        b.color || null,
        b.description || null,
        photoFilename,
        dupCheck.photoHash,
        reportId,
        b.vaccinated === '1' ? 1 : 0,
        b.neutered === '1' ? 1 : 0,
        b.status,
      ]
    );
    await logActivity(req, req.user.id, 'Added cat', 'Cats', `Added cat "${b.name.trim()}" (ID ${result.insertId})`);
    res.status(201).json({ message: 'Cat added', id: result.insertId });
  } catch (err) {
    removePhoto(photoFilename);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This rescue report has already been listed as a cat.' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// UPDATE (admin only)
router.put('/:id', verifyToken, requireAdmin, handleUpload, async (req, res) => {
  const b = req.body;
  const problem = validate(b);
  if (problem) {
    removePhoto(req.file?.filename);
    return res.status(400).json({ message: problem });
  }

  try {
    const [rows] = await db.query('SELECT * FROM cats WHERE id = ?', [req.params.id]);
    const cat = rows[0];
    if (!cat) {
      removePhoto(req.file?.filename);
      return res.status(404).json({ message: 'Cat not found' });
    }

    if (!req.file && !cat.photo) {
      removePhoto(req.file?.filename);
      return res.status(400).json({ message: 'Please upload a photo for this cat' });
    }

    let photo = cat.photo;
    let photoHash = cat.photo_hash;

    if (req.file) {
      photoHash = computeFileHash(req.file);
      if (photoHash) {
        const [dupPhotos] = await db.query(
          `SELECT id, name FROM cats
           WHERE photo_hash = ? AND id != ? AND status IN ('Available', 'Pending', 'Rescued', 'In Shelter')
           LIMIT 1`,
          [photoHash, req.params.id]
        );
        if (dupPhotos.length > 0) {
          removePhoto(req.file.filename);
          return res.status(409).json({
            message: `A cat with this exact photo ("${dupPhotos[0].name}") is already listed.`,
          });
        }
      }
      photo = req.file.filename;
    }

    await db.query(
      `UPDATE cats SET name=?, breed_id=?, gender=?, age=?, color=?, description=?,
         photo=?, photo_hash=?, vaccinated=?, neutered=?, status=? WHERE id=?`,
      [
        b.name.trim(),
        b.breed_id || null,
        b.gender,
        b.age || null,
        b.color || null,
        b.description || null,
        photo,
        photoHash,
        b.vaccinated === '1' ? 1 : 0,
        b.neutered === '1' ? 1 : 0,
        b.status,
        req.params.id,
      ]
    );
    if (req.file) removePhoto(cat.photo);

    await logActivity(req, req.user.id, 'Updated cat', 'Cats', `Updated cat "${b.name.trim()}" (ID ${req.params.id})`);
    res.json({ message: 'Cat updated' });
  } catch (err) {
    console.error(err);
    removePhoto(req.file?.filename);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE (admin only)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM cats WHERE id = ?', [req.params.id]);
    const cat = rows[0];
    if (!cat) return res.status(404).json({ message: 'Cat not found' });

    await db.query('DELETE FROM cats WHERE id = ?', [req.params.id]);
    removePhoto(cat.photo);

    await logActivity(req, req.user.id, 'Deleted cat', 'Cats', `Deleted cat "${cat.name}" (ID ${cat.id})`);
    res.json({ message: 'Cat deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'This cat has adoption requests, so it cannot be deleted. Change its status instead.',
      });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;