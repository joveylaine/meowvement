const express = require('express');
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const [[reports]] = await db.query(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(status IN ('Reported', 'Under Review')), 0) AS awaiting
         FROM stray_reports`
      );
      const [[cats]] = await db.query(
        `SELECT COALESCE(SUM(status IN ('Rescued', 'In Shelter')), 0) AS in_care,
                COALESCE(SUM(status = 'Available'), 0) AS available,
                COALESCE(SUM(status = 'Adopted'), 0) AS adopted
         FROM cats`
      );
      const [[requests]] = await db.query(
        `SELECT COALESCE(SUM(status = 'Pending'), 0) AS pending FROM adoption_requests`
      );
      const [[users]] = await db.query(`SELECT COUNT(*) AS total FROM users WHERE role = 'client'`);
      const [recent] = await db.query(
        `SELECT ar.id, ar.status, ar.created_at,
                c.name AS cat_name, u.full_name AS requested_by
         FROM adoption_requests ar
         JOIN cats c ON ar.cat_id = c.id
         JOIN users u ON ar.user_id = u.id
         ORDER BY ar.created_at DESC
         LIMIT 5`
      );
      const [recentStrays] = await db.query(
        `SELECT r.id, r.location, r.status, r.created_at,
                u.full_name AS reported_by
         FROM stray_reports r
         JOIN users u ON r.user_id = u.id
         ORDER BY r.created_at DESC
         LIMIT 5`
      );

      return res.json({
        role: 'admin',
        cards: {
          strayReports: Number(reports.total),
          reportsAwaiting: Number(reports.awaiting),
          catsInCare: Number(cats.in_care),
          available: Number(cats.available),
          pendingRequests: Number(requests.pending),
          adopted: Number(cats.adopted),
          totalClients: Number(users.total),
        },
        recent,
        recentStrays,
      });
    }

    // Client: only their own records
    const [[myReports]] = await db.query(
      'SELECT COUNT(*) AS total FROM stray_reports WHERE user_id = ?', [req.user.id]
    );
    const [[myRequests]] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(status = 'Pending'), 0) AS pending,
              COALESCE(SUM(status = 'Approved'), 0) AS approved
       FROM adoption_requests WHERE user_id = ?`,
      [req.user.id]
    );
    const [[available]] = await db.query(
      `SELECT COUNT(*) AS total FROM cats WHERE status = 'Available'`
    );
    const [recent] = await db.query(
      `SELECT ar.id, ar.status, ar.created_at, c.name AS cat_name
       FROM adoption_requests ar
       JOIN cats c ON ar.cat_id = c.id
       WHERE ar.user_id = ?
       ORDER BY ar.created_at DESC
       LIMIT 5`,
      [req.user.id]
    );

    res.json({
      role: 'client',
      cards: {
        myReports: Number(myReports.total),
        myRequests: Number(myRequests.total),
        pendingRequests: Number(myRequests.pending),
        approvedRequests: Number(myRequests.approved),
        availableCats: Number(available.total),
      },
      recent,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;