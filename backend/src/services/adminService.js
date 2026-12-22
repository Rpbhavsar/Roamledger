import { pool } from '../config/db.js';

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function listUsers() {
  const [rows] = await pool.execute(
    `SELECT id,name,email,is_active,role,created_at,updated_at
     FROM users ORDER BY created_at DESC,id DESC`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    email: row.email,
    isActive: Boolean(row.is_active),
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function setUserStatus(userId, isActive, adminId) {
  if (Number(userId) === Number(adminId)) {
    throw createError('You cannot deactivate your own account.', 400);
  }

  const [result] = await pool.execute(
    'UPDATE users SET is_active=? WHERE id=?',
    [isActive ? 1 : 0, userId],
  );
  if (result.affectedRows === 0) {
    throw createError('User not found.', 404);
  }

  if (!isActive) {
    await pool.execute('DELETE FROM user_sessions WHERE user_id=?', [userId]);
  }
}

export async function getApplicationStats() {
  const [rows] = await pool.execute(
    `SELECT
       (SELECT COUNT(*) FROM users) AS total_users,
       (SELECT COUNT(*) FROM users WHERE is_active=1) AS active_users,
       (SELECT COUNT(*) FROM users WHERE role='admin') AS admin_users,
       (SELECT COUNT(*) FROM transactions) AS total_transactions,
       (SELECT COUNT(*) FROM trips) AS total_trips`,
  );
  return {
    totalUsers: Number(rows[0].total_users),
    activeUsers: Number(rows[0].active_users),
    adminUsers: Number(rows[0].admin_users),
    totalTransactions: Number(rows[0].total_transactions),
    totalTrips: Number(rows[0].total_trips),
  };
}
