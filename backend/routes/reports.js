
const router = require('express').Router();
const cloudinary = require('cloudinary').v2;
const db = require('../config/db');
const upload = require('../middleware/upload');
const notify = require('../utils/notify');
const { authenticate, requireAdmin, requireRole } = require('../middleware/auth');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const STATUSES = ['Pending', 'Ongoing', 'Resolved'];
const isAdmin = (req) => req.user.role === 'admin';
const isMaint = (req) => req.user.role === 'maintenance';

const removeFile = async (url) => {
  if (!url || !url.startsWith('https://res.cloudinary.com/')) return;

  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const uploadIndex = parts.indexOf('upload');

    if (uploadIndex === -1) return;

    const publicParts = parts.slice(uploadIndex + 1);

    if (publicParts[0] && /^v\d+$/.test(publicParts[0])) {
      publicParts.shift();
    }

    const last = publicParts.length - 1;
    if (last < 0) return;

    publicParts[last] = publicParts[last].replace(/\.[^/.]+$/, '');

    const publicId = publicParts.join('/');
    if (publicId) await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary deletion error:', err);
  }
};

const BASE_SELECT = `
  SELECT r.*, u.full_name AS reporter_name, u.role AS reporter_role, m.full_name AS assigned_name,
         (r.status <> 'Resolved' AND r.target_date IS NOT NULL AND r.target_date < CURDATE()) AS is_overdue,
         CASE WHEN r.status <> 'Resolved' AND r.target_date IS NOT NULL AND r.target_date < CURDATE()
              THEN DATEDIFF(CURDATE(), r.target_date) ELSE 0 END AS days_overdue
  FROM reports r
  JOIN users u ON u.id = r.user_id
  LEFT JOIN users m ON m.id = r.assigned_to`;

const shape = (r) => r && { ...r, is_overdue: !!r.is_overdue, days_overdue: Number(r.days_overdue) };

const findReport = async (id) => {
  const [rows] = await db.query(`${BASE_SELECT} WHERE r.id = ?`, [id]);
  return shape(rows[0]);
};

const canView = (req, report) =>
  isAdmin(req) || (isMaint(req) ? report.assigned_to === req.user.id : report.user_id === req.user.id);

const canWork = (req, report) => isAdmin(req) || (isMaint(req) && report.assigned_to === req.user.id);

const visibility = (req) => {
  if (isAdmin(req)) return { sql: '', params: [] };
  if (isMaint(req)) return { sql: ' AND r.assigned_to = ?', params: [req.user.id] };
  return { sql: ' AND r.user_id = ?', params: [req.user.id] };
};

router.use(authenticate);

router.get('/stats/summary', requireAdmin, async (req, res) => {
  try {
    const cond = [];
    const params = [];
    if (req.query.from) { cond.push('r.created_at >= ?'); params.push(req.query.from); }
    if (req.query.to) { cond.push('r.created_at < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(req.query.to); }
    const where = cond.length ? 'WHERE ' + cond.join(' AND ') : '';
    const and = cond.length ? ' AND ' + cond.join(' AND ') : '';

    const [byStatus] = await db.query(`SELECT r.status, COUNT(*) AS total FROM reports r ${where} GROUP BY r.status`, params);
    const [byCategory] = await db.query(
      `SELECT r.category, COUNT(*) AS total, SUM(r.status <> 'Resolved') AS unresolved
       FROM reports r ${where} GROUP BY r.category ORDER BY total DESC`, params);
    const [byLocation] = await db.query(
      `SELECT r.location, COUNT(*) AS total, SUM(r.status <> 'Resolved') AS unresolved
       FROM reports r ${where} GROUP BY r.location ORDER BY unresolved DESC, total DESC LIMIT 10`, params);
    const [unresolved] = await db.query(
      `SELECT r.id, r.title, r.category, r.location, r.status, r.created_at,
              DATEDIFF(NOW(), r.created_at) AS days_open, u.full_name AS reporter_name
       FROM reports r JOIN users u ON u.id = r.user_id
       WHERE r.status <> 'Resolved' ${and} ORDER BY r.created_at ASC`, params);

    const num = (rows) => rows.map((x) => ({ ...x, total: Number(x.total), unresolved: Number(x.unresolved ?? 0) }));
    res.json({
      byStatus: byStatus.map((x) => ({ status: x.status, total: Number(x.total) })),
      byCategory: num(byCategory),
      byLocation: num(byLocation),
      unresolved,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/overdue', requireRole('admin', 'maintenance'), async (req, res) => {
  try {
    const v = visibility(req);
    const [rows] = await db.query(
      `${BASE_SELECT}
       WHERE r.status <> 'Resolved' AND r.target_date IS NOT NULL AND r.target_date < CURDATE() ${v.sql}
       ORDER BY r.target_date ASC, r.id ASC`,
      v.params
    );
    res.json(rows.map(shape));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const v = visibility(req);
    const [rows] = await db.query(`${BASE_SELECT} WHERE 1 = 1 ${v.sql} ORDER BY r.created_at DESC, r.id DESC`, v.params);
    res.json(rows.map(shape));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (!canView(req, report)) return res.status(403).json({ message: 'Forbidden' });
    res.json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/notes', requireRole('admin', 'maintenance'), async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (!canWork(req, report)) return res.status(403).json({ message: 'Forbidden' });

    const [rows] = await db.query(
      `SELECT n.id, n.note, n.created_at, u.full_name AS author_name
       FROM report_notes n JOIN users u ON u.id = n.user_id
       WHERE n.report_id = ? ORDER BY n.created_at DESC, n.id DESC`,
      [report.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/:id/notes', requireRole('admin', 'maintenance'), async (req, res) => {
  try {
    const note = (req.body.note || '').trim();
    if (!note) return res.status(400).json({ message: 'Note cannot be empty' });

    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (!canWork(req, report)) return res.status(403).json({ message: 'Forbidden' });

    const [result] = await db.query(
      'INSERT INTO report_notes (report_id, user_id, note) VALUES (?, ?, ?)',
      [report.id, req.user.id, note]
    );

    const [rows] = await db.query(
      `SELECT n.id, n.note, n.created_at, u.full_name AS author_name
       FROM report_notes n JOIN users u ON u.id = n.user_id WHERE n.id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', requireRole('student', 'staff', 'admin'), upload.single('photo'), async (req, res) => {
  try {
    const { title, description, category, location } = req.body;

    if (!title || !description || !category || !location) {
      return res.status(400).json({ message: 'Title, description, category and location are required' });
    }

    const photo = req.file ? (await upload.toCloudinary(req.file)).secure_url : null;

    const [result] = await db.query(
      `INSERT INTO reports (user_id, title, description, category, location, photo, target_date)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 7 DAY))`,
      [req.user.id, title.trim(), description.trim(), category, location.trim(), photo]
    );

    await notify(req.user.id, result.insertId, 'Your report has been received.');
    res.status(201).json(await findReport(result.insertId));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', requireRole('student', 'staff', 'admin'), upload.single('photo'), async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const owner = report.user_id === req.user.id;
    if (!isAdmin(req) && (!owner || report.status !== 'Pending')) {
      return res.status(403).json({ message: 'You can only edit your own reports while they are Pending' });
    }

    const { title, description, category, location } = req.body;
    if (!title || !description || !category || !location) {
      return res.status(400).json({ message: 'Title, description, category and location are required' });
    }

    const photo = req.file ? (await upload.toCloudinary(req.file)).secure_url : report.photo;

    await db.query(
      `UPDATE reports SET title = ?, description = ?, category = ?, location = ?, photo = ? WHERE id = ?`,
      [title.trim(), description.trim(), category, location.trim(), photo, report.id]
    );

    if (req.file && report.photo) await removeFile(report.photo);

    res.json(await findReport(report.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:id/manage', requireAdmin, async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const { assigned_to, target_date } = req.body;

    let assignee = null;
    if (assigned_to) {
      const [u] = await db.query("SELECT id FROM users WHERE id = ? AND role = 'maintenance'", [assigned_to]);
      if (!u.length) return res.status(400).json({ message: 'Please choose a valid maintenance staff member' });
      assignee = u[0].id;
    }

    if (target_date && !/^\d{4}-\d{2}-\d{2}$/.test(target_date)) {
      return res.status(400).json({ message: 'Invalid target date' });
    }

    await db.query('UPDATE reports SET assigned_to = ?, target_date = ? WHERE id = ?', [
      assignee,
      target_date || report.target_date,
      report.id,
    ]);

    if (assignee && assignee !== report.assigned_to) {
      await notify(assignee, report.id, `You were assigned to a report: ${report.title}`);
    }

    res.json(await findReport(report.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:id/status', requireRole('admin', 'maintenance'), async (req, res) => {
  try {
    const { status, admin_remarks } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });

    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (!canWork(req, report)) return res.status(403).json({ message: 'Forbidden' });

    if (report.status === 'Resolved' && status !== 'Resolved') {
      return res.status(400).json({ message: 'This report is resolved. Use "Reopen report" instead.' });
    }

    const changed = report.status !== status;

    await db.query('UPDATE reports SET status = ?, admin_remarks = ?, resolved_at = ? WHERE id = ?', [
      status,
      admin_remarks?.trim() || null,
      status === 'Resolved' ? (changed ? new Date() : report.resolved_at) : null,
      report.id,
    ]);

    if (changed && status === 'Ongoing') {
      await notify(report.user_id, report.id, 'Your reported issue is now being repaired.');
    }
    if (changed && status === 'Resolved') {
      await notify(report.user_id, report.id, 'Your reported issue has been resolved.');
    }

    res.json(await findReport(report.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/:id/after-photo', requireRole('admin', 'maintenance'), upload.single('after_photo'), async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (!canWork(req, report)) return res.status(403).json({ message: 'Forbidden' });
    if (!req.file) return res.status(400).json({ message: 'Please choose a photo' });

    const photo = (await upload.toCloudinary(req.file)).secure_url;

    await db.query('UPDATE reports SET after_photo = ? WHERE id = ?', [photo, report.id]);

    if (report.after_photo) await removeFile(report.after_photo);

    res.json(await findReport(report.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/:id/reopen', requireAdmin, async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (report.status !== 'Resolved') return res.status(400).json({ message: 'Only resolved reports can be reopened' });

    const reason = (req.body.reason || '').trim();
    if (!reason) return res.status(400).json({ message: 'Please give a reason for reopening' });

    await db.query(
      `UPDATE reports SET status = 'Pending', resolved_at = NULL, after_photo = NULL,
              reopened_count = reopened_count + 1, target_date = DATE_ADD(CURDATE(), INTERVAL 7 DAY)
       WHERE id = ?`,
      [report.id]
    );

    if (report.after_photo) await removeFile(report.after_photo);

    await db.query(
      'INSERT INTO report_notes (report_id, user_id, note) VALUES (?, ?, ?)',
      [report.id, req.user.id, `Reopened: ${reason}`]
    );

    await notify(report.user_id, report.id, 'Your reported issue has been reopened.');
    if (report.assigned_to) {
      await notify(report.assigned_to, report.id, `A report assigned to you was reopened: ${report.title}`);
    }

    res.json(await findReport(report.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', requireRole('student', 'staff', 'admin'), async (req, res) => {
  try {
    const report = await findReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const owner = report.user_id === req.user.id;
    if (!isAdmin(req) && (!owner || report.status !== 'Pending')) {
      return res.status(403).json({ message: 'You can only delete your own reports while they are Pending' });
    }

    await db.query('DELETE FROM reports WHERE id = ?', [report.id]);

    if (report.photo) await removeFile(report.photo);
    if (report.after_photo) await removeFile(report.after_photo);

    res.json({ message: 'Report deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
