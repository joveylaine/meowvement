const express = require('express');
const db = require('../db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const logActivity = require('../utils/logActivity');

const router = express.Router();

const PREVIEW_LIMIT = 200;
const EXPORT_LIMIT = 5000;

// Each report is a JOIN query. The column aliases (AS ...) become the report headers.
const REPORTS = {
  cats: {
    title: 'Cats Report',
    select: `c.id AS cat_id, c.name AS cat_name, b.breed_name AS breed, c.gender, c.age, c.color,
             IF(c.vaccinated, 'Yes', 'No') AS vaccinated, IF(c.neutered, 'Yes', 'No') AS neutered,
             c.status AS cat_status, DATE_FORMAT(c.created_at, '%Y-%m-%d') AS date_added`,
    from: 'cats c LEFT JOIN breeds b ON c.breed_id = b.id',
    dateCol: 'c.created_at',
    filterLabel: 'Status',
    filterCol: 'c.status',
    filterOptions: ['Rescued', 'In Shelter', 'Available', 'Pending', 'Adopted', 'Returned', 'Claimed'],
    searchCols: ['c.name', 'c.color', 'b.breed_name'],
    orderBy: 'c.created_at DESC',
  },
  'stray-reports': {
    title: 'Stray Reports Report',
    select: `r.id AS report_id, u.full_name AS reported_by, u.contact_number AS reporter_contact,
             r.location, DATE_FORMAT(r.date_seen, '%Y-%m-%d') AS date_seen,
             r.looks_owned, r.status AS report_status, r.remarks AS shelter_remarks,
             DATE_FORMAT(r.created_at, '%Y-%m-%d %H:%i') AS date_reported`,
    from: 'stray_reports r JOIN users u ON r.user_id = u.id',
    dateCol: 'r.created_at',
    filterLabel: 'Status',
    filterCol: 'r.status',
    filterOptions: ['Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter', 'Rejected'],
    searchCols: ['r.location', 'r.description', 'u.full_name'],
    orderBy: 'r.created_at DESC',
  },
  'adoption-requests': {
    title: 'Adoption Requests Report',
    select: `ar.id AS request_id, c.name AS cat_name, b.breed_name AS breed,
             u.full_name AS requested_by, u.email AS requester_email,
             ar.home_type, ar.pet_experience, ar.status AS request_status,
             ar.admin_remarks, DATE_FORMAT(ar.created_at, '%Y-%m-%d %H:%i') AS date_requested`,
    from: `adoption_requests ar
           JOIN cats c ON ar.cat_id = c.id
           LEFT JOIN breeds b ON c.breed_id = b.id
           JOIN users u ON ar.user_id = u.id`,
    dateCol: 'ar.created_at',
    filterLabel: 'Status',
    filterCol: 'ar.status',
    filterOptions: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
    searchCols: ['c.name', 'u.full_name', 'ar.reason'],
    orderBy: 'ar.created_at DESC',
  },
  users: {
    title: 'Users Report',
    select: `u.id AS user_id, u.full_name, u.email, u.contact_number, u.address,
             u.role AS user_role, DATE_FORMAT(u.agreed_terms_at, '%Y-%m-%d %H:%i') AS agreed_terms_on,
             DATE_FORMAT(u.created_at, '%Y-%m-%d') AS date_registered`,
    from: 'users u',
    dateCol: 'u.created_at',
    filterLabel: 'Role',
    filterCol: 'u.role',
    filterOptions: ['client', 'admin'],
    searchCols: ['u.full_name', 'u.email'],
    orderBy: 'u.created_at DESC',
  },
  'activity-logs': {
    title: 'Activity Logs Report',
    select: `l.id AS log_id, DATE_FORMAT(l.created_at, '%Y-%m-%d %H:%i:%s') AS date_time,
             u.full_name AS user_name, l.action, l.module, l.description, l.ip_address`,
    from: 'activity_logs l LEFT JOIN users u ON l.user_id = u.id',
    dateCol: 'l.created_at',
    filterLabel: 'Module',
    filterCol: 'l.module',
    filterOptions: ['Users', 'Cats', 'Stray Reports', 'Adoption Requests', 'Reports'],
    searchCols: ['u.full_name', 'l.action', 'l.description'],
    orderBy: 'l.created_at DESC',
  },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function buildQuery(cfg, q, limit) {
  const { search = '', filter = '', from = '', to = '' } = q;

  if (from && !DATE_RE.test(from)) return { error: 'Invalid "from" date' };
  if (to && !DATE_RE.test(to)) return { error: 'Invalid "to" date' };
  if (from && to && from > to) return { error: 'The "from" date must be before the "to" date' };
  if (filter && !cfg.filterOptions.includes(filter)) return { error: 'Invalid filter' };

  let sql = `SELECT ${cfg.select} FROM ${cfg.from} WHERE 1=1`;
  const params = [];

  if (filter) {
    sql += ` AND ${cfg.filterCol} = ?`;
    params.push(filter);
  }
  if (from) {
    sql += ` AND DATE(${cfg.dateCol}) >= ?`;
    params.push(from);
  }
  if (to) {
    sql += ` AND DATE(${cfg.dateCol}) <= ?`;
    params.push(to);
  }
  if (search) {
    sql += ' AND (' + cfg.searchCols.map((c) => `${c} LIKE ?`).join(' OR ') + ')';
    cfg.searchCols.forEach(() => params.push(`%${search}%`));
  }
  sql += ` ORDER BY ${cfg.orderBy} LIMIT ${limit}`;
  return { sql, params };
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // stop spreadsheet formulas such as =CMD(...) typed into a text field
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

// PREVIEW (admin only)
router.get('/:type', verifyToken, requireAdmin, async (req, res) => {
  const cfg = REPORTS[req.params.type];
  if (!cfg) return res.status(404).json({ message: 'Report not found' });

  const q = buildQuery(cfg, req.query, PREVIEW_LIMIT);
  if (q.error) return res.status(400).json({ message: q.error });

  try {
    const [rows] = await db.query(q.sql, q.params);
    res.json({
      title: cfg.title,
      filterLabel: cfg.filterLabel,
      filterOptions: cfg.filterOptions,
      columns: rows.length ? Object.keys(rows[0]) : [],
      rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// EXPORT CSV (admin only, same filters as the preview)
router.get('/:type/export', verifyToken, requireAdmin, async (req, res) => {
  const cfg = REPORTS[req.params.type];
  if (!cfg) return res.status(404).json({ message: 'Report not found' });

  const q = buildQuery(cfg, req.query, EXPORT_LIMIT);
  if (q.error) return res.status(400).json({ message: q.error });

  try {
    const [rows] = await db.query(q.sql, q.params);
    if (rows.length === 0) return res.status(400).json({ message: 'No records to export' });

    const headers = Object.keys(rows[0]);
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach((row) => lines.push(headers.map((h) => csvCell(row[h])).join(',')));

    await logActivity(req, req.user.id, 'Exported report', 'Reports',
      `Exported ${cfg.title} (CSV, ${rows.length} rows)`);

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="meowvement-${req.params.type}-${date}.csv"`);
    res.send('\uFEFF' + lines.join('\r\n')); // BOM so Excel reads UTF-8 correctly
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;