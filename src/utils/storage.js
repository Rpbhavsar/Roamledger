import { generateSalt, generateTravelerCode, generateUid, hashPassword } from './crypto';
import { todayISO } from './format';

const ACCOUNTS_KEY = 'roamledger_accounts_v1';
const SESSION_KEY = 'roamledger_active_session_v1';
const DATA_PREFIX = 'roamledger_data_v1_';
const SHARED_TRIPS_KEY = 'roamledger_shared_trips_v1';

export function getAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setActiveSession(accountId, remember = true) {
  if (!accountId) {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    return;
  }
  const payload = JSON.stringify({ accountId, remember, lastLoginAt: new Date().toISOString() });
  if (remember) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getSavedSessionAccountId() {
  const fromLocal = getActiveSession();
  if (fromLocal?.accountId) return fromLocal.accountId;
  try {
    const fromSession = sessionStorage.getItem(SESSION_KEY);
    if (fromSession) return JSON.parse(fromSession)?.accountId || null;
  } catch {
    return null;
  }
  return null;
}

export function createEmptyUserData() {
  return {
    trips: [],
    expenses: [],
    settlements: [],
    budgets: {
      monthlyOverall: 35000,
      categories: {
        dining: 6000,
        groceries: 7500,
        transport: 3500,
        shopping: 5000,
        utilities: 4000,
        entertainment: 3000,
      },
    },
    groups: [],
    goals: [],
    preferences: {
      theme: 'light',
      notifications: true,
      budgetAlerts: true,
      compactMode: false,
    },
  };
}

export function getUserData(accountId) {
  if (!accountId) return createEmptyUserData();
  try {
    const raw = localStorage.getItem(`${DATA_PREFIX}${accountId}`);
    if (!raw) return createEmptyUserData();
    const parsed = JSON.parse(raw);
    return {
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
      budgets: {
        monthlyOverall: Number.isFinite(Number(parsed.budgets?.monthlyOverall))
          ? Number(parsed.budgets?.monthlyOverall)
          : 35000,
        categories: parsed.budgets?.categories || {},
      },
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      preferences: {
        theme: parsed.preferences?.theme === 'dark' ? 'dark' : 'light',
        notifications: parsed.preferences?.notifications !== false,
        budgetAlerts: parsed.preferences?.budgetAlerts !== false,
        compactMode: parsed.preferences?.compactMode === true,
      },
    };
  } catch {
    return createEmptyUserData();
  }
}

export function saveUserData(accountId, data) {
  if (!accountId) return;
  localStorage.setItem(`${DATA_PREFIX}${accountId}`, JSON.stringify(data));
}

export function removeUserData(accountId) {
  if (!accountId) return;
  localStorage.removeItem(`${DATA_PREFIX}${accountId}`);
}

export function getSharedTrips() {
  try {
    const raw = localStorage.getItem(SHARED_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSharedTrips(sharedTrips) {
  localStorage.setItem(SHARED_TRIPS_KEY, JSON.stringify(sharedTrips));
}

function offsetDate(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSampleUserData(userName = 'You') {
  const shortName = userName.trim().split(/\s+/)[0] || 'You';
  const meId = 'mem_self';
  const aaravId = 'mem_aarav';
  const priyaId = 'mem_priya';
  const kabirId = 'mem_kabir';

  const goaTripId = generateUid('trip');
  const jaipurTripId = generateUid('trip');
  const ladakhTripId = generateUid('trip');

  const trips = [
    {
      id: goaTripId,
      name: 'Goa Coastal Escape',
      destination: 'North & South Goa, India',
      startDate: offsetDate(-5),
      endDate: offsetDate(2),
      budget: 28000,
      status: 'active',
      accent: 'terra',
      notes: 'Beach villas, scooty rentals, and seafood cafes with friends.',
      members: [
        { id: meId, name: shortName, isSelf: true },
        { id: aaravId, name: 'Aarav', isSelf: false },
        { id: priyaId, name: 'Priya', isSelf: false },
        { id: kabirId, name: 'Kabir', isSelf: false },
      ],
      createdAt: offsetDate(-12),
    },
    {
      id: jaipurTripId,
      name: 'Jaipur Weekend Circuit',
      destination: 'Jaipur, Rajasthan',
      startDate: offsetDate(-38),
      endDate: offsetDate(-35),
      budget: 16000,
      status: 'completed',
      accent: 'amber',
      notes: 'Forts, heritage haveli stay, and old-city food walk.',
      members: [
        { id: meId, name: shortName, isSelf: true },
        { id: priyaId, name: 'Priya', isSelf: false },
      ],
      createdAt: offsetDate(-48),
    },
    {
      id: ladakhTripId,
      name: 'Ladakh High Passes',
      destination: 'Leh, Nubra & Pangong',
      startDate: offsetDate(28),
      endDate: offsetDate(36),
      budget: 45000,
      status: 'planning',
      accent: 'cobalt',
      notes: 'Summer road trip planning budget for flights, bikes, and permits.',
      members: [
        { id: meId, name: shortName, isSelf: true },
        { id: aaravId, name: 'Aarav', isSelf: false },
        { id: kabirId, name: 'Kabir', isSelf: false },
      ],
      createdAt: offsetDate(-7),
    },
  ];

  const expenses = [
    // Active Goa Trip expenses
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: goaTripId,
      title: 'Sea-view Airbnb Villa (4 nights)',
      amount: 16000,
      category: 'stay',
      date: offsetDate(-5),
      paymentMethod: 'card',
      paidBy: meId,
      splitMode: 'equal',
      splitBetween: [meId, aaravId, priyaId, kabirId],
      notes: 'Anjuna cliffside villa booking',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: goaTripId,
      title: 'Scooter Rentals & Fuel',
      amount: 3200,
      category: 'local_travel',
      date: offsetDate(-4),
      paymentMethod: 'cash',
      paidBy: aaravId,
      splitMode: 'equal',
      splitBetween: [meId, aaravId, priyaId, kabirId],
      notes: '4 Activas for 3 days + petrol',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: goaTripId,
      title: 'Dinner at Fisherman’s Wharf',
      amount: 4800,
      category: 'trip_food',
      date: offsetDate(-3),
      paymentMethod: 'upi',
      paidBy: priyaId,
      splitMode: 'equal',
      splitBetween: [meId, aaravId, priyaId, kabirId],
      notes: 'Seafood platter & drinks',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: goaTripId,
      title: 'Sunset Kayaking Pass',
      amount: 2400,
      category: 'activities',
      date: offsetDate(-2),
      paymentMethod: 'upi',
      paidBy: meId,
      splitMode: 'equal',
      splitBetween: [meId, priyaId, kabirId],
      notes: 'Aarav skipped kayaking',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: goaTripId,
      title: 'Personal Souvenir Shirt & Coffee Beans',
      amount: 1450,
      category: 'trip_shopping',
      date: offsetDate(-1),
      paymentMethod: 'card',
      paidBy: meId,
      splitMode: 'personal',
      splitBetween: [meId],
      notes: 'Bought from Assagao market',
      recurring: false,
    },
    // Completed Jaipur trip
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: jaipurTripId,
      title: 'Heritage Haveli Stay',
      amount: 7600,
      category: 'stay',
      date: offsetDate(-38),
      paymentMethod: 'card',
      paidBy: meId,
      splitMode: 'equal',
      splitBetween: [meId, priyaId],
      notes: '2 nights near Johari Bazaar',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: jaipurTripId,
      title: 'Intercity Express Tickets',
      amount: 2800,
      category: 'flights',
      date: offsetDate(-38),
      paymentMethod: 'upi',
      paidBy: priyaId,
      splitMode: 'equal',
      splitBetween: [meId, priyaId],
      notes: 'Round-trip chair car',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: jaipurTripId,
      title: 'Amer Fort & City Palace Entry',
      amount: 1800,
      category: 'activities',
      date: offsetDate(-36),
      paymentMethod: 'cash',
      paidBy: meId,
      splitMode: 'equal',
      splitBetween: [meId, priyaId],
      notes: 'Composite pass + audio guide',
      recurring: false,
    },
    // Ladakh advance booking
    {
      id: generateUid('exp'),
      scope: 'trip',
      tripId: ladakhTripId,
      title: 'Leh Flight Advance Hold',
      amount: 9200,
      category: 'flights',
      date: offsetDate(-6),
      paymentMethod: 'card',
      paidBy: meId,
      splitMode: 'personal',
      splitBetween: [meId],
      notes: 'Early bird return ticket',
      recurring: false,
    },

    // Personal & General — Current Month
    {
      id: generateUid('exp'),
      scope: 'income',
      tripId: null,
      title: 'Monthly Salary',
      amount: 78000,
      category: 'salary',
      date: offsetDate(-14),
      paymentMethod: 'bank',
      notes: 'Net credit after deductions',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'income',
      tripId: null,
      title: 'UI Consulting Sprint',
      amount: 15000,
      category: 'freelance',
      date: offsetDate(-7),
      paymentMethod: 'bank',
      notes: 'Landing page review',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Apartment Rent',
      amount: 16500,
      category: 'rent',
      date: offsetDate(-12),
      paymentMethod: 'bank',
      notes: 'Monthly lease payment',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Monthly Groceries & Produce',
      amount: 4250,
      category: 'groceries',
      date: offsetDate(-9),
      paymentMethod: 'upi',
      notes: 'Supermarket stock-up',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Electricity & Fiber Internet',
      amount: 2150,
      category: 'utilities',
      date: offsetDate(-8),
      paymentMethod: 'upi',
      notes: 'Combined monthly bill',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Cloud Storage & Streaming Bundle',
      amount: 899,
      category: 'subscriptions',
      date: offsetDate(-4),
      paymentMethod: 'card',
      notes: 'Monthly auto-debit',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Specialty Coffee & Brunch',
      amount: 1240,
      category: 'dining',
      date: offsetDate(-6),
      paymentMethod: 'upi',
      notes: 'Weekend catch-up',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Running Shoes',
      amount: 3499,
      category: 'shopping',
      date: offsetDate(-10),
      paymentMethod: 'card',
      notes: 'Replacement trainers',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Metro Pass & Ride Hailing',
      amount: 1180,
      category: 'transport',
      date: offsetDate(-3),
      paymentMethod: 'upi',
      notes: 'Office commute',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Gym Membership',
      amount: 1800,
      category: 'health',
      date: offsetDate(-11),
      paymentMethod: 'card',
      notes: 'Monthly renewal',
      recurring: true,
    },

    // Previous month entries for richer trend charts
    {
      id: generateUid('exp'),
      scope: 'income',
      tripId: null,
      title: 'Monthly Salary',
      amount: 78000,
      category: 'salary',
      date: offsetDate(-44),
      paymentMethod: 'bank',
      notes: 'Previous month salary',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Apartment Rent',
      amount: 16500,
      category: 'rent',
      date: offsetDate(-42),
      paymentMethod: 'bank',
      notes: 'Monthly lease payment',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Groceries & Pantry',
      amount: 5400,
      category: 'groceries',
      date: offsetDate(-35),
      paymentMethod: 'upi',
      notes: 'Household essentials',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Weekend Cinema & Dinner',
      amount: 2150,
      category: 'entertainment',
      date: offsetDate(-32),
      paymentMethod: 'card',
      notes: 'Movie night out',
      recurring: false,
    },
    {
      id: generateUid('exp'),
      scope: 'income',
      tripId: null,
      title: 'Monthly Salary',
      amount: 75000,
      category: 'salary',
      date: offsetDate(-74),
      paymentMethod: 'bank',
      notes: 'Salary deposit',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'general',
      tripId: null,
      title: 'Apartment Rent',
      amount: 16500,
      category: 'rent',
      date: offsetDate(-72),
      paymentMethod: 'bank',
      notes: 'Monthly lease payment',
      recurring: true,
    },
    {
      id: generateUid('exp'),
      scope: 'personal',
      tripId: null,
      title: 'Online Course Subscription',
      amount: 2999,
      category: 'education',
      date: offsetDate(-66),
      paymentMethod: 'card',
      notes: 'Annual skill workshop',
      recurring: false,
    },
  ];

  const settlements = [
    {
      id: generateUid('stl'),
      tripId: jaipurTripId,
      fromId: priyaId,
      toId: meId,
      amount: 3300,
      date: offsetDate(-33),
      notes: 'Settled via UPI after Jaipur trip',
    },
  ];

  return {
    trips,
    expenses,
    settlements,
    budgets: {
      monthlyOverall: 38000,
      categories: {
        rent: 17000,
        groceries: 6500,
        dining: 4500,
        shopping: 5000,
        transport: 3000,
        utilities: 3500,
        health: 2500,
        entertainment: 3000,
      },
    },
  };
}

export async function ensureDemoAccount() {
  const accounts = getAccounts();
  let demo = accounts.find((a) => a.isDemo);
  if (!demo) {
    const salt = generateSalt();
    const passwordHash = await hashPassword('demo1234', salt);
    demo = {
      id: 'acct_demo_roamledger',
      travelerCode: 'RL-2026-DM',
      handle: 'demo.traveler',
      name: 'Riya Sharma',
      email: 'demo@roamledger.app',
      currency: 'INR',
      avatarColor: 'pine',
      passwordHash,
      salt,
      isDemo: true,
      createdAt: todayISO(),
    };
    saveAccounts([demo, ...accounts]);
    saveUserData(demo.id, createSampleUserData(demo.name));
  } else {
    const data = getUserData(demo.id);
    if (data.trips.length === 0 && data.expenses.length === 0) {
      saveUserData(demo.id, createSampleUserData(demo.name));
    }
  }
  return demo;
}

export function buildBackupPayload(account, data) {
  return {
    app: 'RoamLedger',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    account: {
      id: account.id,
      travelerCode: account.travelerCode,
      handle: account.handle,
      name: account.name,
      email: account.email,
      currency: account.currency,
      avatarColor: account.avatarColor,
      passwordHash: account.passwordHash,
      salt: account.salt,
      createdAt: account.createdAt,
    },
    data: {
      trips: data.trips || [],
      expenses: data.expenses || [],
      settlements: data.settlements || [],
      budgets: data.budgets || createEmptyUserData().budgets,
      groups: data.groups || [],
      goals: data.goals || [],
      preferences: data.preferences || createEmptyUserData().preferences,
    },
  };
}

export function validateBackupPayload(raw) {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid backup file format.' };
  }
  if (!raw.account || !raw.account.name || !raw.account.handle) {
    return { valid: false, error: 'Backup is missing Traveler ID details.' };
  }
  if (!raw.data || !Array.isArray(raw.data.trips) || !Array.isArray(raw.data.expenses)) {
    return { valid: false, error: 'Backup is missing trips or expenses records.' };
  }
  return { valid: true };
}

export function generateUniqueCode(existingAccounts = []) {
  const taken = new Set(existingAccounts.map((a) => a.travelerCode));
  let code = generateTravelerCode();
  let tries = 0;
  while (taken.has(code) && tries < 20) {
    code = generateTravelerCode();
    tries++;
  }
  return code;
}
