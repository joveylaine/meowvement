const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const logActivity = require('../utils/logActivity');

const router = express.Router();

// REGISTER (always creates a client)
router.post('/register', async (req, res) => {
  const { full_name, email, password, contact_number, address, agreed } = req.body;

  if (!full_name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (agreed !== true) {
    return res.status(400).json({ message: 'You must agree to the Terms and Conditions' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password, contact_number, address, role, agreed_terms_at)
       VALUES (?, ?, ?, ?, ?, 'client', NOW())`,
      [full_name, email, hashed, contact_number || null, address || null]
    );

    await logActivity(req, result.insertId, 'Registered', 'Users', `New client registered: ${email}`);
    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    await logActivity(req, user.id, 'Login', 'Users', `${user.email} logged in`);
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// FORGOT PASSWORD (sends reset link via Brevo)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, full_name, email FROM users WHERE email = ?',
      [email.trim()]
    );
    const user = rows[0];

    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    await db.query(
      'UPDATE users SET reset_token = ?, reset_expires = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?',
      [hashedToken, user.id]
    );

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
    const resetLink = `${clientUrl}/reset-password/${rawToken}`;

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Meowvement', email: process.env.BREVO_SENDER_EMAIL },
        to: [{ email: user.email, name: user.full_name }],
        subject: 'Reset your Meowvement password',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #FFFDF8; border: 1px solid #EDE3D2; border-radius: 14px;">
            <h2 style="margin-top: 0; color: #222;">Reset Your Password</h2>
            <p style="color: #555; line-height: 1.5;">Hi ${user.full_name},</p>
            <p style="color: #555; line-height: 1.5;">We received a request to reset your Meowvement account password. Click the button below to choose a new password (valid for 15 minutes):</p>
            <p style="margin: 24px 0;">
              <a href="${resetLink}" style="background: #E8A93A; color: #1E1E1E; text-decoration: none; font-weight: bold; padding: 12px 22px; border-radius: 10px; display: inline-block;">
                Reset Password
              </a>
            </p>
            <p style="color: #888; font-size: 12.5px;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
        textContent: `Hi ${user.full_name}, reset your Meowvement password here (valid for 15 minutes): ${resetLink}`,
      }),
    });

    if (!brevoRes.ok) {
      const errBody = await brevoRes.text();
      console.error('Brevo API error:', errBody);
      return res.status(502).json({ message: 'Failed to send reset email. Check sender verification in Brevo.' });
    }

    await logActivity(req, user.id, 'Password Reset Requested', 'Users', `Reset link emailed to ${user.email}`);
    res.json({ message: 'Password reset link sent! Check your email inbox (and Spam folder).' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// RESET PASSWORD (verifies token from email link)
router.post('/reset-password/:token', async (req, res) => {
  const { new_password } = req.body;
  if (!new_password || new_password.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const [rows] = await db.query(
      'SELECT id, email FROM users WHERE reset_token = ? AND reset_expires > NOW()',
      [hashedToken]
    );
    const user = rows[0];

    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);
    await db.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );

    await logActivity(req, user.id, 'Password Reset', 'Users', `${user.email} completed password reset`);
    res.json({ message: 'Password updated! Redirecting to login...' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;