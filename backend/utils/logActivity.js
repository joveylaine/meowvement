const db = require('../db');

async function logActivity(req, userId, action, moduleName, description) {
  try {
    await db.query(
      'INSERT INTO activity_logs (user_id, action, module, description, ip_address) VALUES (?, ?, ?, ?, ?)',
      [userId, action, moduleName, description, req.ip]
    );
  } catch (err) {
    console.error('Log error:', err.message);
  }
}

module.exports = logActivity;