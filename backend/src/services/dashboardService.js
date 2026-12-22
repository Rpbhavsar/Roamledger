import { pool } from '../config/db.js';

function getMonthRange(offset = 0) {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset + 1, 1));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function rangeConditions(dateFrom, dateTo) {
  const conditions = ['t.user_id = ?', 't.trip_id IS NULL'];
  const values = [];

  if (dateFrom) {
    conditions.push('t.transaction_date >= ?');
    values.push(dateFrom);
  }
  if (dateTo) {
    conditions.push('t.transaction_date <= ?');
    values.push(dateTo);
  }

  return { conditions, values };
}

function mapTransaction(row) {
  const transactionDate =
    row.transaction_date instanceof Date
      ? row.transaction_date.toISOString().slice(0, 10)
      : String(row.transaction_date).slice(0, 10);

  return {
    id: String(row.id),
    type: row.type,
    scope: row.type === 'income' ? 'income' : 'personal',
    title: row.title,
    amount: Number(row.amount),
    category: row.category_name || 'Other',
    categoryName: row.category_name || 'Other',
    paymentMethod: row.payment_method_name || '',
    date: transactionDate,
  };
}

export async function getDashboardSummary(userId, { dateFrom, dateTo } = {}) {
  const { conditions, values } = rangeConditions(dateFrom, dateTo);
  const [rows] = await pool.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END),0) AS total_income,
       COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END),0) AS total_expenses,
       COUNT(*) AS total_transaction_count
     FROM transactions AS t
     WHERE ${conditions.join(' AND ')}`,
    [userId, ...values],
  );

  const current = getMonthRange();
  const [currentRows] = await pool.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) AS current_month_income,
       COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) AS current_month_expenses
     FROM transactions
     WHERE user_id=? AND trip_id IS NULL
       AND transaction_date >= ? AND transaction_date < ?`,
    [userId, current.start, current.end],
  );

  const [recentRows] = await pool.execute(
    `SELECT t.id,t.type,t.title,t.amount,t.transaction_date,
            c.name AS category_name,p.name AS payment_method_name
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     LEFT JOIN payment_methods AS p ON p.id=t.payment_method_id
     WHERE t.user_id=? AND t.trip_id IS NULL
     ORDER BY t.transaction_date DESC,t.id DESC
     LIMIT 6`,
    [userId],
  );

  const totalIncome = Number(rows[0].total_income);
  const totalExpenses = Number(rows[0].total_expenses);
  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
    currentMonthIncome: Number(currentRows[0].current_month_income),
    currentMonthExpenses: Number(currentRows[0].current_month_expenses),
    totalTransactionCount: Number(rows[0].total_transaction_count),
    recentTransactions: recentRows.map(mapTransaction),
  };
}

export async function getMonthlyDashboard(userId, months = 12) {
  const count = Math.min(Math.max(Number(months) || 12, 6), 12);
  const start = getMonthRange(-(count - 1)).start;
  const end = getMonthRange(1).start;
  const [rows] = await pool.execute(
    `SELECT DATE_FORMAT(transaction_date,'%Y-%m') AS month_key,
            COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) AS income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) AS expense
     FROM transactions
     WHERE user_id=? AND trip_id IS NULL
       AND transaction_date >= ? AND transaction_date < ?
     GROUP BY month_key
     ORDER BY month_key`,
    [userId, start, end],
  );

  const values = new Map(rows.map((row) => [
    row.month_key,
    { income: Number(row.income), expense: Number(row.expense) },
  ]));
  const result = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const month = getMonthRange(offset).start.slice(0, 7);
    result.push({
      month,
      income: values.get(month)?.income || 0,
      expense: values.get(month)?.expense || 0,
    });
  }

  return result;
}

export async function getDashboardCategories(userId, { dateFrom, dateTo } = {}) {
  const conditions = ['t.user_id = ?', 't.trip_id IS NULL', "t.type='expense'"];
  const values = [userId];

  if (dateFrom) {
    conditions.push('t.transaction_date >= ?');
    values.push(dateFrom);
  }
  if (dateTo) {
    conditions.push('t.transaction_date <= ?');
    values.push(dateTo);
  }

  const [rows] = await pool.execute(
    `SELECT c.name AS category_name,
            COALESCE(SUM(t.amount),0) AS total
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     WHERE ${conditions.join(' AND ')}
     GROUP BY c.name
     ORDER BY total DESC`,
    values,
  );

  return rows.map((row) => ({
    categoryName: row.category_name || 'Other',
    total: Number(row.total),
  }));
}

export async function getRecentTransactions(userId, limit = 6) {
  const count = Math.min(Math.max(Number(limit) || 6, 1), 20);
  const [rows] = await pool.execute(
    `SELECT t.id,t.type,t.title,t.amount,t.transaction_date,
            c.name AS category_name,p.name AS payment_method_name
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     LEFT JOIN payment_methods AS p ON p.id=t.payment_method_id
     WHERE t.user_id=? AND t.trip_id IS NULL
     ORDER BY t.transaction_date DESC,t.id DESC
     LIMIT ?`,
    [userId, count],
  );

  return rows.map(mapTransaction);
}
