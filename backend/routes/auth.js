const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const logActivity = require('../utils/logActivity');
const validateMobileNumber = require('../utils/validatePhone');

const router = express.Router();

async function sendOtpEmail(email, fullName, otp) {
  const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Meowvement', email: process.env.BREVO_SENDER_EMAIL },
      to: [{ email, name: fullName }],
      subject: `${otp} is your Meowvement verification code`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #FFFDF8; border: 1px solid #EDE3D2; border-radius: 14px;">
          <h2 style="margin-top: 0; color: #222;">Verify Your Email</h2>
          <p style="color: #555; line-height: 1.5;">Hi ${fullName},</p>
          <p style="color: #555; line-height: 1.5;">Enter this 6-digit code to activate your Meowvement account (valid for 10 minutes):</p>
          <div style="margin: 22px 0; padding: 14px 20px; background: #FFF4DC; border: 1px solid #E8A93A; border-radius: 10px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #1E1C1A;">
            ${otp}
          </div>
          <p style="color: #888; font-size: 12.5px;">If you did not sign up for Meowvement, you can safely ignore this email.</p>
        </div>
      `,
      textContent: `Hi ${fullName}, your Meowvement verification code is ${otp} (valid for 10 minutes).`,
    }),
  });

  if (!brevoRes.ok) {
    const errBody = await brevoRes.text();
    console.error('Brevo OTP error:', errBody);
    throw new Error('Failed to send verification email');
  }
}

// REGISTER (creates unverified client + sends 6-digit OTP)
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

  const phoneCheck = validateMobileNumber(contact_number);
  if (!phoneCheck.valid) {
    return res.status(400).json({ message: phoneCheck.message });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await db.query(
      'SELECT id, is_verified FROM users WHERE email = ?',
      [cleanEmail]
    );

    const otp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
    const hashedPassword = await bcrypt.hash(password, 10);

    if (existing.length > 0) {
      if (existing[0].is_verified === 1) {
        return res.status(409).json({ message: 'Email is already registered' });
      }
      // Refresh unverified pending account and resend new OTP
      await db.query(
        `UPDATE users
         SET full_name = ?, password = ?, contact_number = ?, address = ?, agreed_terms_at = NOW(),
             verify_otp = ?, verify_otp_expires = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
         WHERE id = ?`,
        [full_name.trim(), hashedPassword, phoneCheck.normalized, address || null, hashedOtp, existing[0].id]
      );
      await sendOtpEmail(cleanEmail, full_name.trim(), otp);
      return res.status(200).json({
        message: 'Verification code sent! Check your email inbox.',
        email: cleanEmail,
      });
    }

    const [result] = await db.query(
      `INSERT INTO users
       (full_name, email, password, contact_number, address, role, agreed_terms_at, is_verified, verify_otp, verify_otp_expires)
       VALUES (?, ?, ?, ?, ?, 'client', NOW(), 0, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
      [full_name.trim(), cleanEmail, hashedPassword, phoneCheck.normalized, address || null, hashedOtp]
    );

    await sendOtpEmail(cleanEmail, full_name.trim(), otp);
    await logActivity(req, result.insertId, 'Registered', 'Users', `Pending OTP verification: ${cleanEmail}`);
    res.status(201).json({
      message: 'Verification code sent! Check your email inbox.',
      email: cleanEmail,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// VERIFY 6-DIGIT OTP
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and 6-digit code are required' });
  }

  try {
    const hashedOtp = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
    const [rows] = await db.query(
      `SELECT id, full_name, email FROM users
       WHERE email = ? AND verify_otp = ? AND verify_otp_expires > NOW()`,
      [email.trim().toLowerCase(), hashedOtp]
    );
    const user = rows[0];

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired 6-digit code' });
    }

    await db.query(
      'UPDATE users SET is_verified = 1, verify_otp = NULL, verify_otp_expires = NULL WHERE id = ?',
      [user.id]
    );

    await logActivity(req, user.id, 'Email Verified', 'Users', `${user.email} verified account via OTP`);
    res.json({ message: 'Email verified! Your account is now active.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// RESEND 6-DIGIT OTP
router.post('/resend-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await db.query(
      'SELECT id, full_name, email, is_verified FROM users WHERE email = ?',
      [cleanEmail]
    );
    const user = rows[0];

    if (!user) {
      return res.status(404).json({ message: 'No account found with that email' });
    }
    if (user.is_verified === 1) {
      return res.status(400).json({ message: 'This email is already verified. Please log in.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    await db.query(
      'UPDATE users SET verify_otp = ?, verify_otp_expires = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE id = ?',
      [hashedOtp, user.id]
    );

    await sendOtpEmail(user.email, user.full_name, otp);
    res.json({ message: 'A new 6-digit code has been sent to your email.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to resend verification code' });
  }
});

// LOGIN (blocks unverified accounts)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email.trim()]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    if (user.is_verified === 0) {
      return res.status(403).json({
        message: 'Please verify your email with the 6-digit code first.',
        needsVerification: true,
        email: user.email,
      });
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