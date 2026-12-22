import { pool } from '../config/db.js';

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseDescription(description) {
  if (typeof description !== 'string') {
    return { notes: '', accent: 'terra', coverImage: '' };
  }
  try {
    const metadata = JSON.parse(description);
    if (metadata?.__roamledger_trip !== 1) {
      return { notes: description, accent: 'terra', coverImage: '' };
    }
    return {
      notes: typeof metadata.notes === 'string' ? metadata.notes : '',
      accent: typeof metadata.accent === 'string' ? metadata.accent : 'terra',
      coverImage: typeof metadata.coverImage === 'string' ? metadata.coverImage : '',
    };
  } catch {
    return { notes: description, accent: 'terra', coverImage: '' };
  }
}

function serializeDescription({ notes, accent, coverImage }) {
  return JSON.stringify({
    __roamledger_trip: 1,
    notes: notes || '',
    accent: accent || 'terra',
    coverImage: coverImage || '',
  });
}

function formatDate(value) {
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value).slice(0, 10);
}

function mapCategoryName(name) {
  return {
    Food: 'dining',
    Travel: 'travel',
    Shopping: 'shopping',
    Entertainment: 'entertainment',
    Bills: 'bills',
    Health: 'health',
    Education: 'education',
    Other: 'trip_misc',
  }[name] || 'trip_misc';
}

function mapPaymentName(name) {
  return {
    Cash: 'cash',
    'Credit Card': 'card',
    'Debit Card': 'card',
    UPI: 'upi',
    'Bank Transfer': 'bank',
    Wallet: 'wallet',
  }[name] || 'upi';
}

function mapTrip(row, members = [], expenses = []) {
  const metadata = parseDescription(row.description);
  const totalSpent = expenses
    .filter((entry) => entry.type === 'expense')
    .reduce((sum, entry) => sum + entry.amount, 0);

  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: row.name,
    destination: row.destination || '',
    startDate: formatDate(row.start_date),
    endDate: formatDate(row.end_date),
    budget: Number(row.budget),
    currencyCode: row.currency_code,
    status: row.status,
    notes: metadata.notes,
    accent: metadata.accent,
    coverImage: metadata.coverImage,
    members,
    accountIds: members.map((member) => member.accountId),
    expenses,
    totalSpent,
    remainingBudget: Number(row.budget) - totalSpent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function ensureCurrency(currencyCode) {
  const [rows] = await pool.execute(
    'SELECT code FROM currencies WHERE code=? AND is_active=1 LIMIT 1',
    [currencyCode],
  );
  if (rows.length === 0) {
    throw createError('Currency is not available.', 400);
  }
}

async function getAccess(tripId, userId) {
  const [rows] = await pool.execute(
    `SELECT t.*,tm.role
     FROM trips AS t
     JOIN trip_members AS tm ON tm.trip_id=t.id
     WHERE t.id=? AND tm.user_id=? LIMIT 1`,
    [tripId, userId],
  );
  if (rows.length === 0) {
    throw createError('Trip not found.', 404);
  }
  return rows[0];
}

async function getMembers(tripId, currentUserId) {
  const [rows] = await pool.execute(
    `SELECT tm.user_id,tm.role,u.name
     FROM trip_members AS tm
     JOIN users AS u ON u.id=tm.user_id
     WHERE tm.trip_id=? ORDER BY tm.role='owner' DESC,tm.joined_at,tm.id`,
    [tripId],
  );

  return rows.map((row) => ({
    id: `acct_${row.user_id}`,
    accountId: String(row.user_id),
    name: row.name,
    role: row.role,
    isSelf: Number(row.user_id) === Number(currentUserId),
  }));
}

async function getExpenses(tripId) {
  const [rows] = await pool.execute(
    `SELECT t.id,t.type,t.title,t.description,t.amount,t.transaction_date,
            c.name AS category_name,p.name AS payment_method_name
     FROM transactions AS t
     LEFT JOIN categories AS c ON c.id=t.category_id
     LEFT JOIN payment_methods AS p ON p.id=t.payment_method_id
     WHERE t.trip_id=? ORDER BY t.transaction_date DESC,t.id DESC`,
    [tripId],
  );

  return rows.map((row) => {
    let metadata = {};
    try {
      metadata = JSON.parse(row.description || '{}');
    } catch {
      metadata = {};
    }
    return {
      id: String(row.id),
      tripId: String(tripId),
      scope: 'trip',
      type: row.type,
      title: row.title,
      amount: Number(row.amount),
      date: formatDate(row.transaction_date),
      category: metadata.category || mapCategoryName(row.category_name),
      paymentMethod:
        metadata.paymentMethod || mapPaymentName(row.payment_method_name),
      notes: metadata.notes || '',
      recurring: false,
      receiptImage: metadata.receiptImage || '',
      categoryName: row.category_name,
      paymentMethodName: row.payment_method_name,
    };
  });
}

async function ensureOwner(tripId, userId) {
  const trip = await getAccess(tripId, userId);
  if (Number(trip.owner_id) !== Number(userId) || trip.role !== 'owner') {
    throw createError('Only the trip owner can manage this trip.', 403);
  }
  return trip;
}

export async function listTrips(userId) {
  const [rows] = await pool.execute(
    `SELECT t.*
     FROM trips AS t
     JOIN trip_members AS tm ON tm.trip_id=t.id
     WHERE tm.user_id=?
     ORDER BY t.start_date DESC,t.id DESC`,
    [userId],
  );

  const trips = [];
  for (const row of rows) {
    const members = await getMembers(row.id, userId);
    const expenses = await getExpenses(row.id);
    trips.push(mapTrip(row, members, expenses));
  }
  return trips;
}

export async function getTrip(tripId, userId) {
  const trip = await getAccess(tripId, userId);
  const members = await getMembers(tripId, userId);
  const expenses = await getExpenses(tripId);
  return mapTrip(trip, members, expenses);
}

export async function createTrip(userId, input) {
  await ensureCurrency(input.currencyCode);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO trips
       (owner_id,name,destination,description,start_date,end_date,budget,currency_code,status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        input.name,
        input.destination || null,
        serializeDescription(input),
        input.startDate,
        input.endDate,
        input.budget,
        input.currencyCode,
        input.status,
      ],
    );
    const tripId = result.insertId;
    await connection.execute(
      `INSERT INTO trip_members (trip_id,user_id,role) VALUES (?, ?, 'owner')`,
      [tripId, userId],
    );

    const memberIds = [...new Set((input.memberIds || []).map(Number))]
      .filter((id) => id && id !== userId);
    for (const memberId of memberIds) {
      const [users] = await connection.execute(
        'SELECT id FROM users WHERE id=? AND is_active=1 LIMIT 1',
        [memberId],
      );
      if (users.length === 0) {
        throw createError('A selected trip member account does not exist.', 400);
      }
      await connection.execute(
        `INSERT INTO trip_members (trip_id,user_id,role) VALUES (?, ?, 'member')`,
        [tripId, memberId],
      );
    }

    await connection.commit();
    return getTrip(tripId, userId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateTrip(tripId, userId, input) {
  await ensureOwner(tripId, userId);
  await ensureCurrency(input.currencyCode);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE trips
       SET name=?,destination=?,description=?,start_date=?,end_date=?,
           budget=?,currency_code=?,status=?
       WHERE id=? AND owner_id=?`,
      [
        input.name,
        input.destination || null,
        serializeDescription(input),
        input.startDate,
        input.endDate,
        input.budget,
        input.currencyCode,
        input.status,
        tripId,
        userId,
      ],
    );

    await connection.execute(
      `DELETE FROM trip_members
       WHERE trip_id=? AND role='member'`,
      [tripId],
    );
    const memberIds = [...new Set((input.memberIds || []).map(Number))]
      .filter((id) => id && id !== Number(userId));
    for (const memberId of memberIds) {
      const [users] = await connection.execute(
        'SELECT id FROM users WHERE id=? AND is_active=1 LIMIT 1',
        [memberId],
      );
      if (users.length === 0) {
        throw createError('A selected trip member account does not exist.', 400);
      }
      await connection.execute(
        `INSERT INTO trip_members (trip_id,user_id,role) VALUES (?, ?, 'member')`,
        [tripId, memberId],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getTrip(tripId, userId);
}

export async function deleteTrip(tripId, userId) {
  await ensureOwner(tripId, userId);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      'UPDATE transactions SET trip_id=NULL WHERE trip_id=? AND user_id=?',
      [tripId, userId],
    );
    await connection.execute(
      'DELETE FROM trips WHERE id=? AND owner_id=?',
      [tripId, userId],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function addTripMember(tripId, ownerId, memberId) {
  await ensureOwner(tripId, ownerId);
  const [users] = await pool.execute(
    'SELECT id FROM users WHERE id=? AND is_active=1 LIMIT 1',
    [memberId],
  );
  if (users.length === 0) {
    throw createError('Member account does not exist.', 404);
  }
  try {
    await pool.execute(
      `INSERT INTO trip_members (trip_id,user_id,role) VALUES (?, ?, 'member')`,
      [tripId, memberId],
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw createError('User is already a trip member.', 409);
    }
    throw error;
  }
  return getTrip(tripId, ownerId);
}

export async function removeTripMember(tripId, ownerId, memberId) {
  await ensureOwner(tripId, ownerId);
  if (Number(memberId) === Number(ownerId)) {
    throw createError('The trip owner cannot be removed.', 400);
  }
  const [result] = await pool.execute(
    `DELETE FROM trip_members WHERE trip_id=? AND user_id=? AND role='member'`,
    [tripId, memberId],
  );
  if (result.affectedRows === 0) {
    throw createError('Trip member not found.', 404);
  }
  return getTrip(tripId, ownerId);
}
