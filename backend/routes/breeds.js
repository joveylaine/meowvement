const express = require('express');
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, async (req, res) => {
  const [rows] = await db.query('SELECT id, breed_name FROM breeds ORDER BY breed_name');
  res.json(rows);
});

module.exports = router;