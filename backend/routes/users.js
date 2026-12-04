const router = require('express').Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.use(authenticate, requireAdmin);

router.get('/maintenance', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.full_name, u.email, u.created_at,
              (SELECT COUNT(*) FROM reports r WHERE r.assigned_to = u.id AND r.status <> 'Resolved') AS open_reports
       FROM users u WHERE u.role = 'maintenance' ORDER BY u.full_name`
    );
    res.json(rows.map((r) => ({ ...r, open_reports: Number(r.open_reports) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/maintenance', async (req, res) => {
  try {
    const { full_name, email, password } = req.body;
    if (!full_name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const cleanEmail = email.trim().toLowerCase();
    const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (exists.length) return res.status(409).json({ message: 'Email is already registered' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'maintenance')",
      [full_name.trim(), cleanEmail, hash]
    );
    res.status(201).json({ id: result.insertId, full_name: full_name.trim(), email: cleanEmail, open_reports: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/maintenance/:id', async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM users WHERE id = ? AND role = 'maintenance'", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Maintenance staff not found' });
    res.json({ message: 'Removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;