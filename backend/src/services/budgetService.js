import { pool } from '../config/db.js';

const CATEGORY_NAMES = {
  dining: 'Food',
  groceries: 'Food',
  shopping: 'Shopping',
  transport: 'Travel',
  travel: 'Travel',
  accommodation: 'Travel',
  health: 'Health',
  healthcare: 'Health',
  education: 'Education',
  entertainment: 'Entertainment',
  rent: 'Bills',
  utilities: 'Bills',
  subscriptions: 'Bills',
  internet: 'Bills',
  household: 'Bills',
  insurance: 'Bills',
  bills: 'Bills',
  gifts: 'Other',
  personal_other: 'Other',
  general_other: 'Other',
};

const CATEGORY_IDS = {
  Food: 'dining',
  Shopping: 'shopping',
  Travel: 'travel',
  Health: 'health',
  Education: 'education',
  Entertainment: 'entertainment',
  Bills: 'bills',
  Other: 'personal_other',
};

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function formatDate(value) {
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value).slice(0, 10);
}

function getPeriodDates(period, startDate, endDate) {
  if (period === 'custom') {
    return { startDate, endDate };
  }
  const now = new Date();
  if (period === 'weekly') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    };
  }
  if (period === 'yearly') {
    return {
      startDate: `${now.getFullYear()}-01-01`,
      endDate: `${now.getFullYear() + 1}-01-01`,
    };
  }
  return {
    startDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
    endDate: new Date(now.getFullYear(), now.getMonth() + 1, 1)
      .toISOString()
      .slice(0, 10),
  };
}

async function resolveCategory(category, userId) {
  if (!category) return null;
  const categoryName = CATEGORY_NAMES[category];
  if (!categoryName) throw createError('Invalid category.', 400);
  const [rows] = await pool.execute(
    `SELECT id FROM categories
     WHERE name=? AND type IN ('expense','both')
       AND (user_id IS NULL OR user_id=?)
     ORDER BY (user_id=? ) DESC,id LIMIT 1`,
    [categoryName, userId, userId],
  );
  if (rows.length === 0) {
    throw createError('Category is not available.', 400);
  }
  return rows[0].id;
}

async function ensureCurrency(currencyCode) {
  const [rows] = await pool.execute(
    'SELECT code FROM currencies WHERE code=? AND is_active=1 LIMIT 1',
    [currencyCode],
  );
  if (rows.length === 0) throw createError('Currency is not available.', 400);
}

function mapBudget(row, spent) {
  const amount = Number(row.amount);
  const percentageUsed = amount > 0 ? Math.round((spent / amount) * 100) : 0;
  return {
    id: String(row.id),
    category: row.category_name ? CATEGORY_IDS[row.category_name] || 'personal_other' : null,
    categoryId: row.category_id ? String(row.category_id) : null,
    categoryName: row.category_name || null,
    name: row.name,
    amount,
    currencyCode: row.currency_code,
    period: row.period,
    startDate: formatDate(row.start_date),
    endDate: formatDate(row.end_date),
    spent,
    remaining: amount - spent,
    percentageUsed,
    isOverspent: spent > amount,
    createdAt: row.created_at,
  };
}

async function getBudgetRow(id, userId) {
  const [rows] = await pool.execute(
    `SELECT b.*,c.name AS category_name
     FROM budgets AS b
     LEFT JOIN categories AS c ON c.id=b.category_id
     WHERE b.id=? AND b.user_id=? LIMIT 1`,
    [id, userId],
  );
  if (rows.length === 0) throw createError('Budget not found.', 404);
  return rows[0];
}

async function calculateSpent(budget) {
  const conditions = [
    't.user_id=?',
    "t.type='expense'",
    't.trip_id IS NULL',
    't.transaction_date >= ?',
    't.transaction_date < ?',
  ];
  const values = [budget.user_id, budget.start_date, budget.end_date];
  if (budget.category_id) {
    conditions.push('t.category_id=?');
    values.push(budget.category_id);
  }
  const [rows] = await pool.execute(
    `SELECT COALESCE(SUM(t.amount),0) AS spent
     FROM transactions AS t WHERE ${conditions.join(' AND ')}`,
    values,
  );
  return Number(rows[0].spent);
}

async function hydrateBudget(row) {
  const spent = await calculateSpent(row);
  return mapBudget(row, spent);
}

export async function listBudgets(userId) {
  const [rows] = await pool.execute(
    `SELECT b.*,c.name AS category_name
     FROM budgets AS b
     LEFT JOIN categories AS c ON c.id=b.category_id
     WHERE b.user_id=? ORDER BY b.category_id IS NULL DESC,b.created_at DESC`,
    [userId],
  );
  return Promise.all(rows.map(hydrateBudget));
}

export async function getBudget(id, userId) {
  const row = await getBudgetRow(id, userId);
  return hydrateBudget(row);
}

export async function createBudget(userId, input) {
  await ensureCurrency(input.currencyCode);
  const categoryId = await resolveCategory(input.category, userId);
  const dates = getPeriodDates(
    input.period,
    input.startDate,
    input.endDate,
  );
  const [result] = await pool.execute(
    `INSERT INTO budgets
     (user_id,category_id,name,amount,currency_code,period,start_date,end_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      categoryId,
      input.name,
      input.amount,
      input.currencyCode,
      input.period,
      dates.startDate,
      dates.endDate,
    ],
  );
  return getBudget(result.insertId, userId);
}

export async function updateBudget(id, userId, input) {
  await getBudgetRow(id, userId);
  await ensureCurrency(input.currencyCode);
  const categoryId = await resolveCategory(input.category, userId);
  const dates = getPeriodDates(input.period, input.startDate, input.endDate);
  await pool.execute(
    `UPDATE budgets
     SET category_id=?,name=?,amount=?,currency_code=?,period=?,
         start_date=?,end_date=? WHERE id=? AND user_id=?`,
    [
      categoryId,
      input.name,
      input.amount,
      input.currencyCode,
      input.period,
      dates.startDate,
      dates.endDate,
      id,
      userId,
    ],
  );
  return getBudget(id, userId);
}

export async function deleteBudget(id, userId) {
  const [result] = await pool.execute(
    'DELETE FROM budgets WHERE id=? AND user_id=?',
    [id, userId],
  );
  if (result.affectedRows === 0) throw createError('Budget not found.', 404);
}
