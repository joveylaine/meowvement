const express = require('express');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, requireAdmin, async (req, res) => {
  const { search = '', moduleName = '', from = '', to = '' } = req.query;

  let sql = `
    SELECT l.id, u.full_name AS user_name, u.role, l.action,
           l.module, l.description, l.ip_address, l.created_at
    FROM activity_logs l
    LEFT JOIN users u ON l.user_id = u.id
    WHERE 1=1`;
  const params = [];

  if (search) {
    sql += ' AND (u.full_name LIKE ? OR l.action LIKE ? OR l.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (moduleName) {
    sql += ' AND l.module = ?';
    params.push(moduleName);
  }
  if (from) {
    sql += ' AND DATE(l.created_at) >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND DATE(l.created_at) <= ?';
    params.push(to);
  }
  sql += ' ORDER BY l.created_at DESC LIMIT 500';

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;