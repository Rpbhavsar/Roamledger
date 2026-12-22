import { pool } from '../config/db.js';

const CATEGORY_MAP = {
  dining: 'Food',
  trip_food: 'Food',
  groceries: 'Food',
  shopping: 'Shopping',
  trip_shopping: 'Shopping',
  transport: 'Travel',
  travel: 'Travel',
  accommodation: 'Travel',
  stay: 'Travel',
  flights: 'Travel',
  local_travel: 'Travel',
  entertainment: 'Entertainment',
  activities: 'Entertainment',
  health: 'Health',
  healthcare: 'Health',
  education: 'Education',
  rent: 'Bills',
  utilities: 'Bills',
  subscriptions: 'Bills',
  internet: 'Bills',
  household: 'Bills',
  insurance: 'Bills',
  bills: 'Bills',
  salary: 'Salary',
  freelance: 'Freelance',
  refund: 'Other',
  gift_in: 'Other',
  income_other: 'Other',
  gifts: 'Other',
  personal_other: 'Other',
  general_other: 'Other',
  trip_misc: 'Other',
};

const PAYMENT_MAP = {
  cash: 'Cash',
  card: 'Credit Card',
  upi: 'UPI',
  bank: 'Bank Transfer',
  wallet: 'Wallet',
};

const METADATA_MARKER = '__roamledger';

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function serializeDescription({
  scope,
  notes,
  recurring,
  receiptImage,
  category,
  paymentMethod,
}) {
  return JSON.stringify({
    [METADATA_MARKER]: 1,
    scope,
    notes: notes || '',
    recurring: Boolean(recurring),
    receiptImage: receiptImage || '',
    category: category || '',
    paymentMethod: paymentMethod || '',
  });
}

function parseDescription(description) {
  if (typeof description !== 'string') {
    return {
      scope: 'personal',
      notes: '',
      recurring: false,
      receiptImage: '',
      category: '',
      paymentMethod: '',
    };
  }

  try {
    const metadata = JSON.parse(description);
    if (metadata?.[METADATA_MARKER] !== 1) {
      return {
        scope: 'personal',
        notes: description,
        recurring: false,
        receiptImage: '',
        category: '',
        paymentMethod: '',
      };
    }

    return {
      scope: ['general', 'income', 'trip'].includes(metadata.scope)
        ? metadata.scope
        : 'personal',
      notes: typeof metadata.notes === 'string' ? metadata.notes : '',
      recurring: Boolean(metadata.recurring),
      receiptImage: typeof metadata.receiptImage === 'string' ? metadata.receiptImage : '',
      category: typeof metadata.category === 'string' ? metadata.category : '',
      paymentMethod:
        typeof metadata.paymentMethod === 'string' ? metadata.paymentMethod : '',
    };
  } catch {
    return {
      scope: 'personal',
      notes: description,
      recurring: false,
      receiptImage: '',
      category: '',
      paymentMethod: '',
    };
  }
}

function mapCategoryName(name) {
  const categoryMap = {
    Food: 'dining',
    Travel: 'travel',
    Shopping: 'shopping',
    Entertainment: 'entertainment',
    Bills: 'bills',
    Health: 'health',
    Education: 'education',
    Salary: 'salary',
    Freelance: 'freelance',
    Other: 'personal_other',
  };
  return categoryMap[name] || 'personal_other';
}

function mapPaymentName(name) {
  const paymentMap = {
    Cash: 'cash',
    'Credit Card': 'card',
    'Debit Card': 'card',
    UPI: 'upi',
    'Bank Transfer': 'bank',
    Wallet: 'wallet',
  };
  return paymentMap[name] || 'upi';
}

function mapRow(row) {
  const metadata = parseDescription(row.description);
  const transactionDate =
    row.transaction_date instanceof Date
      ? row.transaction_date.toISOString().slice(0, 10)
      : String(row.transaction_date).slice(0, 10);
  return {
    id: String(row.id),
    type: row.type,
    scope:
      row.type === 'income'
        ? 'income'
        : row.trip_id
          ? metadata.scope
          : metadata.scope === 'trip'
            ? 'personal'
            : metadata.scope,
    title: row.title,
    amount: Number(row.amount),
    currencyCode: row.currency_code,
    date: transactionDate,
    category: metadata.category || mapCategoryName(row.category_name),
    categoryId: row.category_id ? String(row.category_id) : null,
    paymentMethod:
      metadata.paymentMethod || mapPaymentName(row.payment_method_name),
    paymentMethodId: row.payment_method_id ? String(row.payment_method_id) : null,
    notes: metadata.notes,
    recurring: metadata.recurring,
    receiptImage: metadata.receiptImage,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function resolveCategory(category, type, userId) {
  const categoryName = CATEGORY_MAP[category];
  if (!categoryName) {
    throw createError('Invalid category.', 400);
  }

  const [rows] = await pool.execute(
    `SELECT id
     FROM categories
     WHERE name = ?
       AND type IN (?, 'both')
       AND (user_id IS NULL OR user_id = ?)
     ORDER BY (user_id = ?) DESC, id
     LIMIT 1`,
    [categoryName, type, userId, userId],
  );

  if (rows.length === 0) {
    throw createError('Category is not available for this transaction type.', 400);
  }
  return rows[0].id;
}

async function resolvePaymentMethod(paymentMethod) {
  const methodName = PAYMENT_MAP[paymentMethod];
  if (!methodName) {
    throw createError('Invalid payment method.', 400);
  }

  const [rows] = await pool.execute(
    `SELECT id
     FROM payment_methods
     WHERE name = ? AND is_active = 1
     LIMIT 1`,
    [methodName],
  );

  if (rows.length === 0) {
    throw createError('Payment method is not available.', 400);
  }
  return rows[0].id;
}

async function resolveCurrency(currencyCode) {
  const [rows] = await pool.execute(
    'SELECT code FROM currencies WHERE code = ? AND is_active = 1 LIMIT 1',
    [currencyCode],
  );
  if (rows.length === 0) {
    throw createError('Currency is not available.', 400);
  }
}

async function resolveTrip(tripId, userId) {
  if (!tripId) {
    throw createError('A trip is required for a trip transaction.', 400);
  }
  const [rows] = await pool.execute(
    `SELECT t.id
     FROM trips AS t
     JOIN trip_members AS tm ON tm.trip_id=t.id
     WHERE t.id=? AND tm.user_id=? LIMIT 1`,
    [tripId, userId],
  );
  if (rows.length === 0) {
    throw createError('Trip not found.', 404);
  }
  return rows[0].id;
}

async function findTransaction(id, userId) {
  const [rows] = await pool.execute(
    `SELECT t.id,t.trip_id,t.type,t.title,t.description,t.amount,t.currency_code,
            t.transaction_date,t.category_id,c.name AS category_name,
            t.payment_method_id,p.name AS payment_method_name,
            t.created_at,t.updated_at
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     LEFT JOIN payment_methods AS p ON p.id=t.payment_method_id
     WHERE t.id=? AND t.user_id=?
     LIMIT 1`,
    [id, userId],
  );

  if (rows.length === 0) {
    throw createError('Transaction not found.', 404);
  }
  return mapRow(rows[0]);
}

export async function listTransactions(userId, filters = {}) {
  const conditions = ['t.user_id = ?', 't.trip_id IS NULL'];
  const values = [userId];

  if (filters.type) {
    conditions.push('t.type = ?');
    values.push(filters.type);
  }
  if (filters.category) {
    const categoryName = CATEGORY_MAP[filters.category];
    if (!categoryName) throw createError('Invalid category filter.', 400);
    conditions.push('c.name = ?');
    values.push(categoryName);
  }
  if (filters.paymentMethod) {
    const methodName = PAYMENT_MAP[filters.paymentMethod];
    if (!methodName) throw createError('Invalid payment method filter.', 400);
    conditions.push('p.name = ?');
    values.push(methodName);
  }
  if (filters.dateFrom) {
    conditions.push('t.transaction_date >= ?');
    values.push(filters.dateFrom);
  }
  if (filters.dateTo) {
    conditions.push('t.transaction_date <= ?');
    values.push(filters.dateTo);
  }
  if (filters.search) {
    conditions.push('(t.title LIKE ? OR t.description LIKE ?)');
    values.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  const orderBy = {
    'date-asc': 't.transaction_date ASC, t.id ASC',
    'amount-desc': 't.amount DESC, t.id DESC',
    'amount-asc': 't.amount ASC, t.id ASC',
    'date-desc': 't.transaction_date DESC, t.id DESC',
  }[filters.sort] || 't.transaction_date DESC, t.id DESC';

  const [rows] = await pool.execute(
    `SELECT t.id,t.trip_id,t.type,t.title,t.description,t.amount,t.currency_code,
            t.transaction_date,t.category_id,c.name AS category_name,
            t.payment_method_id,p.name AS payment_method_name,
            t.created_at,t.updated_at
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     LEFT JOIN payment_methods AS p ON p.id=t.payment_method_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${orderBy}`,
    values,
  );

  return rows.map(mapRow);
}

export async function getTransaction(id, userId) {
  return findTransaction(id, userId);
}

export async function createTransaction(userId, input) {
  const type = input.scope === 'income' ? 'income' : 'expense';
  const categoryId = await resolveCategory(input.category, type, userId);
  const paymentMethodId = await resolvePaymentMethod(input.paymentMethod);
  await resolveCurrency(input.currencyCode);
  const tripId =
    input.scope === 'trip' ? await resolveTrip(input.tripId, userId) : null;

  const [result] = await pool.execute(
    `INSERT INTO transactions
       (user_id,category_id,payment_method_id,trip_id,type,title,description,
        amount,currency_code,exchange_rate,base_amount,base_currency,transaction_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    [
      userId,
      categoryId,
      paymentMethodId,
      tripId,
      type,
      input.title,
      serializeDescription(input),
      input.amount,
      input.currencyCode,
      input.amount,
      input.currencyCode,
      input.date,
    ],
  );

  return findTransaction(result.insertId, userId);
}

export async function updateTransaction(id, userId, input) {
  await findTransaction(id, userId);
  const type = input.scope === 'income' ? 'income' : 'expense';
  const categoryId = await resolveCategory(input.category, type, userId);
  const paymentMethodId = await resolvePaymentMethod(input.paymentMethod);
  await resolveCurrency(input.currencyCode);
  const tripId =
    input.scope === 'trip' ? await resolveTrip(input.tripId, userId) : null;

  await pool.execute(
    `UPDATE transactions
     SET category_id=?,payment_method_id=?,trip_id=?,type=?,title=?,description=?,
         amount=?,currency_code=?,exchange_rate=1,base_amount=?,
         base_currency=?,transaction_date=?
     WHERE id=? AND user_id=?`,
    [
      categoryId,
      paymentMethodId,
      tripId,
      type,
      input.title,
      serializeDescription(input),
      input.amount,
      input.currencyCode,
      input.amount,
      input.currencyCode,
      input.date,
      id,
      userId,
    ],
  );

  return findTransaction(id, userId);
}

export async function deleteTransaction(id, userId) {
  const [result] = await pool.execute(
    'DELETE FROM transactions WHERE id=? AND user_id=?',
    [id, userId],
  );

  if (result.affectedRows === 0) {
    throw createError('Transaction not found.', 404);
  }
}
