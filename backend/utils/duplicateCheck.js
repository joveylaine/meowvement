const crypto = require('crypto');
const fs = require('fs');

function computeFileHash(file) {
  if (!file) return null;
  if (file.buffer) {
    return crypto.createHash('sha256').update(file.buffer).digest('hex');
  }
  if (file.path && fs.existsSync(file.path)) {
    const buffer = fs.readFileSync(file.path);
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }
  return null;
}

function extractCoordinates(locationStr = '') {
  const match = String(locationStr).match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function checkDuplicateStrayReport(
  db,
  { file, location, excludeReportId = null, forceSubmit = false }
) {
  const photoHash = computeFileHash(file);

  if (photoHash) {
    const params = [photoHash];
    let sql = `
      SELECT id, location, status
      FROM stray_reports
      WHERE photo_hash = ?
        AND status IN ('Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter')`;

    if (excludeReportId) {
      sql += ' AND id != ?';
      params.push(excludeReportId);
    }
    sql += ' LIMIT 1';

    const [existingPhoto] = await db.query(sql, params);

    if (existingPhoto.length > 0) {
      return {
        blocked: true,
        status: 409,
        message: 'This exact cat photo has already been reported and is currently being handled.',
        duplicateReport: existingPhoto[0],
        photoHash,
      };
    }
  }

  const coords = extractCoordinates(location);
  if (coords && !forceSubmit) {
    const params = [];
    let sql = `
      SELECT id, location, description, photo, date_seen, status
      FROM stray_reports
      WHERE status IN ('Reported', 'Under Review', 'Possible Owner')
        AND created_at >= NOW() - INTERVAL 14 DAY`;

    if (excludeReportId) {
      sql += ' AND id != ?';
      params.push(excludeReportId);
    }

    const [recentReports] = await db.query(sql, params);

    const nearby = recentReports
      .map((row) => {
        const rowCoords = extractCoordinates(row.location);
        if (!rowCoords) return null;
        const distance = Math.round(
          haversineMeters(coords.lat, coords.lng, rowCoords.lat, rowCoords.lng)
        );
        return distance <= 150 ? { ...row, distance_meters: distance } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.distance_meters - b.distance_meters);

    if (nearby.length > 0) {
      return {
        blocked: true,
        status: 409,
        requiresConfirmation: true,
        message: `A stray cat was already reported ${nearby[0].distance_meters}m away within the last 14 days.`,
        nearbyReports: nearby.slice(0, 3),
        photoHash,
      };
    }
  }

  return { blocked: false, photoHash };
}

async function checkDuplicateCatListing(db, { file, reportId }) {
  const photoHash = computeFileHash(file);

  if (reportId) {
    const [existingByReport] = await db.query(
      'SELECT id, name FROM cats WHERE report_id = ? LIMIT 1',
      [reportId]
    );
    if (existingByReport.length > 0) {
      return {
        blocked: true,
        status: 409,
        message: `This rescue report was already published as "${existingByReport[0].name}".`,
        photoHash,
      };
    }
  }

  if (photoHash) {
    const [existingByPhoto] = await db.query(
      `SELECT id, name, status
       FROM cats
       WHERE photo_hash = ? AND status IN ('available', 'pending')
       LIMIT 1`,
      [photoHash]
    );
    if (existingByPhoto.length > 0) {
      return {
        blocked: true,
        status: 409,
        message: `A cat with this exact photo ("${existingByPhoto[0].name}") is already listed.`,
        photoHash,
      };
    }
  }

  return { blocked: false, photoHash };
}

async function checkDuplicateAdoptionRequest(db, { userId, catId }) {
  const [cats] = await db.query('SELECT id, name, status FROM cats WHERE id = ? LIMIT 1', [catId]);
  if (cats.length === 0) {
    return { blocked: true, status: 404, message: 'Cat not found.' };
  }
  if (String(cats[0].status).toLowerCase() !== 'available') {
    return {
      blocked: true,
      status: 400,
      message: `${cats[0].name} is no longer available for adoption.`,
    };
  }

  const [existing] = await db.query(
    `SELECT id, status
     FROM adoption_requests
     WHERE user_id = ? AND cat_id = ? AND status IN ('pending', 'approved')
     LIMIT 1`,
    [userId, catId]
  );

  if (existing.length > 0) {
    return {
      blocked: true,
      status: 409,
      message: `You already have a ${existing[0].status} adoption request for ${cats[0].name}.`,
    };
  }

  return { blocked: false };
}

module.exports = {
  computeFileHash,
  checkDuplicateStrayReport,
  checkDuplicateCatListing,
  checkDuplicateAdoptionRequest,
};