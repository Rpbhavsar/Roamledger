import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { validateEnvironment } from '../config/env.js';

const env = validateEnvironment();
const SESSION_DAYS = 7;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function createSession(userId) {
  const token = jwt.sign(
    { sub: String(userId), jti: crypto.randomUUID() },
    env.jwtSecret,
    {
    expiresIn: `${SESSION_DAYS}d`,
    },
  );
  const tokenHash = hashToken(token);

  await pool.execute(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
    [userId, tokenHash, SESSION_DAYS],
  );

  return token;
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'user')`,
      [name, email, passwordHash],
    );

    const user = {
      id: result.insertId,
      name,
      email,
      is_active: true,
      role: 'user',
    };
    const token = await createSession(user.id);

    return { user, token };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw createError('An account with this email already exists.', 409);
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const [rows] = await pool.execute(
    `SELECT id, name, email, password_hash, is_active, role
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email],
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    throw createError('Invalid email or password.', 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw createError('Invalid email or password.', 401);
  }

  const token = await createSession(user.id);
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      is_active: Boolean(user.is_active),
      role: user.role,
    },
    token,
  };
}

export async function getAuthenticatedUser(token) {
  const tokenHash = hashToken(token);
  const [rows] = await pool.execute(
    `SELECT u.id, u.name, u.email, u.is_active, u.role, u.created_at
     FROM user_sessions AS s
     JOIN users AS u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > UTC_TIMESTAMP()
       AND u.is_active = 1
     LIMIT 1`,
    [tokenHash],
  );

  if (rows.length === 0) {
    throw createError('Authentication session is invalid or expired.', 401);
  }

  return rows[0];
}

export async function logoutUser(token) {
  const tokenHash = hashToken(token);
  await pool.execute('DELETE FROM user_sessions WHERE token_hash = ?', [tokenHash]);
}
