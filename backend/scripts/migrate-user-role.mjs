import { pool } from '../src/config/db.js';

const [columns] = await pool.query(
  "SELECT column_name FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name='role'",
);

if (columns.length === 0) {
  await pool.query(
    "ALTER TABLE users ADD COLUMN role ENUM('user','admin') NOT NULL DEFAULT 'user' AFTER is_active",
  );
}

await pool.end();
