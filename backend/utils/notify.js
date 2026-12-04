const db = require('../config/db');

module.exports = async (userId, reportId, message) => {
  try {
    await db.query('INSERT INTO notifications (user_id, report_id, message) VALUES (?, ?, ?)', [userId, reportId, message]);
  } catch (err) {
    console.error('notify failed:', err.message);
  }
};