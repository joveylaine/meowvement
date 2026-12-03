const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const db = require('../db');
const logActivity = require('../utils/logActivity');
const validateMobileNumber = require('../utils/validatePhone');

const router = express.Router();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  family: 4,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: (process.env.EMAIL_PASS || '').replace(/\s+/g, ''),
  },
});

async function sendEmail({ to, subject, html, text }) {
  if (process.env.BREVO_API_KEY) {
    const rawSender = (
      process.env.BREVO_SENDER_EMAIL ||
      process.env.BREVO_SENDER ||
      process.env.EMAIL_USER ||
      ''
    ).trim();
    const senderMatch = rawSender.match(/<([^>]+)>/);
    const senderEmail = senderMatch ? senderMatch[1].trim() : rawSender;

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY.trim(),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Meowvement', email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Brevo API error (${response.status}): ${errBody}`);
    }
    return;
  }

  // Fallback to Nodemailer for local development if BREVO_API_KEY is not set
  await transporter.sendMail({
    from: `"Meowvement" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text,
  });
}

async function sendOtpEmail(email, fullName, otp) {
  try {
    await sendEmail({
      to: email,
      subject: `${otp} is your Meowvement verification code`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #FFFDF8; border: 1px solid #EDE3D2; border-radius: 14px;">
          <h2 style="margin-top: 0; color: #222;">Verify Your Email</h2>
          <p style="color: #555; line-height: 1.5;">Hi ${fullName},</p>
          <p style="color: #555; line-height: 1.5;">Enter this 6-digit code to complete your Meowvement registration (valid for 10 minutes):</p>
          <div style="margin: 22px 0; padding: 14px 20px; background: #FFF4DC; border: 1px solid #E8A93A; border-radius: 10px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #1E1C1A;">
            ${otp}
          </div>
          <p style="color: #888; font-size: 12.5px;">If you did not sign up for Meowvement, you can safely ignore this email.</p>
        </div>
      `,
      text: `Hi ${fullName}, your Meowvement verification code is ${otp} (valid for 10 minutes).`,
    });
  } catch (err) {
    console.error('OTP email error:', err);
    throw new Error('Failed to send verification email');
  }
}

// 1. REGISTER (stores in pending_registrations + emails 6-digit OTP; does NOT create user yet)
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

    // Block if email is already an active user
    const [existingEmail] = await db.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existingEmail.length > 0) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO pending_registrations
       (full_name, email, password, contact_number, address, otp_hash, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         password = VALUES(password),
         contact_number = VALUES(contact_number),
         address = VALUES(address),
         otp_hash = VALUES(otp_hash),
         expires_at = VALUES(expires_at)`,
      [full_name.trim(), cleanEmail, hashedPassword, phoneCheck.normalized, address || null, otpHash]
    );

    await sendOtpEmail(cleanEmail, full_name.trim(), otp);
    res.status(200).json({
      message: 'Verification code sent! Check your email inbox.',
      email: cleanEmail,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// 2. VERIFY 6-DIGIT OTP (creates the actual account in users ONLY after valid OTP)
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and 6-digit code are required' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

    const [rows] = await db.query(
      'SELECT * FROM pending_registrations WHERE email = ? AND otp_hash = ? AND expires_at > NOW()',
      [cleanEmail, otpHash]
    );
    const pending = rows[0];

    if (!pending) {
      return res.status(400).json({ message: 'Invalid or expired 6-digit code' });
    }

    // Re-check uniqueness before final creation
    const [dupEmail] = await db.query('SELECT id FROM users WHERE email = ?', [pending.email]);
    if (dupEmail.length > 0) {
      await db.query('DELETE FROM pending_registrations WHERE id = ?', [pending.id]);
      return res.status(409).json({ message: 'Email is already registered. Please log in.' });
    }

    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password, contact_number, address, role, agreed_terms_at, is_verified)
       VALUES (?, ?, ?, ?, ?, 'client', NOW(), 1)`,
      [pending.full_name, pending.email, pending.password, pending.contact_number, pending.address]
    );

    await db.query('DELETE FROM pending_registrations WHERE id = ?', [pending.id]);
    await logActivity(req, result.insertId, 'Registered', 'Users', `Verified & registered: ${pending.email}`);

    res.status(201).json({ message: 'Email verified! Your account has been created.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. RESEND 6-DIGIT OTP
router.post('/resend-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await db.query(
      'SELECT id, full_name, email FROM pending_registrations WHERE email = ?',
      [cleanEmail]
    );
    const pending = rows[0];

    if (!pending) {
      const [activeUser] = await db.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
      if (activeUser.length > 0) {
        return res.status(400).json({ message: 'This email is already verified. Please log in.' });
      }
      return res.status(404).json({ message: 'No pending registration found. Please register again.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    await db.query(
      'UPDATE pending_registrations SET otp_hash = ?, expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE id = ?',
      [otpHash, pending.id]
    );

    await sendOtpEmail(pending.email, pending.full_name, otp);
    res.json({ message: 'A new 6-digit code has been sent to your email.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to resend verification code' });
  }
});

// 4. LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    const user = rows[0];

    if (!user) {
      const [pendingRows] = await db.query(
        'SELECT email FROM pending_registrations WHERE email = ?',
        [cleanEmail]
      );
      if (pendingRows.length > 0) {
        return res.status(403).json({
          message: 'Please verify your email with the 6-digit code first.',
          needsVerification: true,
          email: cleanEmail,
        });
      }
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    if (!(await bcrypt.compare(password, user.password))) {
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

// 5. FORGOT PASSWORD (sends reset link via Brevo API / Nodemailer)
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

    try {
      await sendEmail({
        to: user.email,
        subject: 'Reset your Meowvement password',
        html: `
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
        text: `Hi ${user.full_name}, reset your Meowvement password here (valid for 15 minutes): ${resetLink}`,
      });
    } catch (mailErr) {
      console.error('Reset email error:', mailErr);
      return res.status(502).json({ message: 'Failed to send reset email.' });
    }

    await logActivity(req, user.id, 'Password Reset Requested', 'Users', `Reset link emailed to ${user.email}`);
    res.json({ message: 'Password reset link sent! Check your email inbox (and Spam folder).' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// 6. RESET PASSWORD (verifies token from email link)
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