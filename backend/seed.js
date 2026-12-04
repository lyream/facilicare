require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./config/db');

(async () => {
  const email = 'admin@facilicare.com';
  const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (rows.length) {
    console.log('Admin already exists.');
  } else {
    const hash = await bcrypt.hash('admin123', 10);
    await db.query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ('Maintenance Admin', ?, ?, 'admin')",
      [email, hash]
    );
    console.log('Admin created: admin@facilicare.com / admin123');
  }
  process.exit(0);
})();