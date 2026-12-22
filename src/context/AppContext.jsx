import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildBackupPayload,
  createEmptyUserData,
  createSampleUserData,
  ensureDemoAccount,
  generateUniqueCode,
  getAccounts,
  getSharedTrips,
  getSavedSessionAccountId,
  getUserData,
  removeUserData,
  saveAccounts,
  saveSharedTrips,
  saveUserData,
  setActiveSession,
  validateBackupPayload,
} from '../utils/storage';
import { generateSalt, generateUid, hashPassword, sanitizeHandle } from '../utils/crypto';
import { buildCsv, downloadFile, formatDate, todayISO } from '../utils/format';
import { CATEGORY_MAP, PAYMENT_MAP } from '../utils/constants';
import {
  authApi,
  budgetApi,
  clearAuthToken,
  hasAuthToken,
  setAuthToken,
  tripApi,
  transactionApi,
} from '../utils/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [accounts, setAccounts] = useState(() => getAccounts());
  const [activeAccountId, setActiveAccountId] = useState(() => {
    const savedId = getSavedSessionAccountId();
    const all = getAccounts();
    return savedId && all.some((a) => a.id === savedId) ? savedId : null;
  });
  const [accountData, setAccountData] = useState(() => {
    const savedId = getSavedSessionAccountId();
    return savedId ? getUserData(savedId) : createEmptyUserData();
  });
  const [sharedTrips, setSharedTrips] = useState(() => getSharedTrips());
  const [toasts, setToasts] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState('');
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [tripsLoading, setTripsLoading] = useState(false);
  const [tripsError, setTripsError] = useState('');
  const [budgetRecords, setBudgetRecords] = useState([]);
  const [budgetsLoading, setBudgetsLoading] = useState(false);
  const [budgetsError, setBudgetsError] = useState('');
  const [authChecking, setAuthChecking] = useState(true);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) || null,
    [accounts, activeAccountId]
  );

  const userData = useMemo(() => {
    if (!activeAccountId) return accountData;
    const visibleSharedTrips = sharedTrips.filter(
      (trip) => Array.isArray(trip.accountIds) && trip.accountIds.includes(activeAccountId)
    );
    return {
      ...accountData,
      trips: [
        ...accountData.trips.filter((trip) => !trip.isShared),
        ...visibleSharedTrips.map(({ expenses, settlements, ...trip }) => trip),
      ],
      expenses: [
        ...accountData.expenses,
        ...visibleSharedTrips.flatMap((trip) => trip.expenses || []),
      ],
      settlements: [
        ...accountData.settlements,
        ...visibleSharedTrips.flatMap((trip) => trip.settlements || []),
      ],
    };
  }, [accountData, sharedTrips, activeAccountId]);

  // Sync account data whenever activeAccountId changes
  useEffect(() => {
    if (activeAccountId) {
      setAccountData(getUserData(activeAccountId));
    } else {
      setAccountData(createEmptyUserData());
    }
  }, [activeAccountId]);

  const notify = useCallback((message, type = 'success') => {
    const id = generateUid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistData = useCallback(
    (updater) => {
      if (!activeAccountId) return;
      setAccountData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveUserData(activeAccountId, next);
        return next;
      });
    },
    [activeAccountId]
  );

  const persistSharedTrips = useCallback((updater) => {
    setSharedTrips((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveSharedTrips(next);
      return next;
    });
  }, []);

  const persistAccounts = useCallback((nextAccounts) => {
    setAccounts(nextAccounts);
    saveAccounts(nextAccounts);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const verifySession = async () => {
      if (!hasAuthToken()) {
        const savedId = getSavedSessionAccountId();
        const savedAccount = getAccounts().find(
          (account) => String(account.id) === String(savedId)
        );
        if (!savedAccount?.isDemo) {
          setActiveSession(null);
          setActiveAccountId(null);
        }
        setAuthChecking(false);
        return;
      }
      try {
        const response = await authApi.profile();
        if (cancelled) return;
        const currentAccounts = getAccounts();
        let account = currentAccounts.find(
          (item) => String(item.id) === String(response.user.id)
        );
        if (!account) {
          account = {
            id: String(response.user.id),
            travelerCode: `RL-${response.user.id}`,
            handle: response.user.email.split('@')[0],
            name: response.user.name,
            email: response.user.email,
            currency: 'INR',
            avatarColor: 'pine',
            passwordHash: '',
            salt: '',
            isDemo: false,
            createdAt: response.user.created_at,
          };
        }
        const nextAccount = { ...account, role: response.user.role };
        persistAccounts(
          currentAccounts.some((item) => String(item.id) === String(response.user.id))
            ? currentAccounts.map((item) =>
                String(item.id) === String(response.user.id) ? nextAccount : item
              )
            : [nextAccount, ...currentAccounts]
        );
        setActiveAccountId(String(response.user.id));
      } catch {
        if (!cancelled) {
          clearAuthToken();
          setActiveAccountId(null);
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    };
    verifySession();
    return () => {
      cancelled = true;
    };
  }, [persistAccounts]);

  useEffect(() => {
    const handleExpired = () => {
      setActiveAccountId(null);
      setAuthChecking(false);
    };
    window.addEventListener('roamledger-auth-expired', handleExpired);
    return () => window.removeEventListener('roamledger-auth-expired', handleExpired);
  }, []);

  const refreshTransactions = useCallback(async () => {
    if (!hasAuthToken()) return;
    setTransactionsLoading(true);
    setTransactionsError('');
    try {
      const response = await transactionApi.list();
      const backendTransactions = response.transactions || [];
      setAccountData((prev) => ({
        ...prev,
        expenses: [
          ...backendTransactions,
          ...prev.expenses.filter((entry) => entry.scope === 'trip'),
        ],
      }));
    } catch (error) {
      setTransactionsError(error.message || 'Unable to load transactions.');
    } finally {
      setTransactionsLoading(false);
    }
  }, []);

  const bumpDashboardRefresh = useCallback(() => {
    setDashboardRefreshKey((value) => value + 1);
  }, []);

  const refreshTrips = useCallback(async () => {
    if (!hasAuthToken()) return;
    setTripsLoading(true);
    setTripsError('');
    try {
      const response = await tripApi.list();
      const trips = response.trips || [];
      const tripExpenses = trips.flatMap((trip) => trip.expenses || []);
      setAccountData((prev) => ({
        ...prev,
        trips,
        expenses: [
          ...prev.expenses.filter((entry) => entry.scope !== 'trip'),
          ...tripExpenses,
        ],
      }));
    } catch (error) {
      setTripsError(error.message || 'Unable to load trips.');
    } finally {
      setTripsLoading(false);
    }
  }, []);

  const refreshBudgets = useCallback(async () => {
    if (!hasAuthToken()) return;
    setBudgetsLoading(true);
    setBudgetsError('');
    try {
      const response = await budgetApi.list();
      const records = response.budgets || [];
      setBudgetRecords(records);
      const overall = records.find((budget) => !budget.category);
      const categories = {};
      records.forEach((budget) => {
        if (budget.category) categories[budget.category] = budget.amount;
      });
      setAccountData((prev) => ({
        ...prev,
        budgets: {
          monthlyOverall: overall?.amount || 0,
          categories,
        },
      }));
    } catch (error) {
      setBudgetsError(error.message || 'Unable to load budgets.');
    } finally {
      setBudgetsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeAccountId) refreshTransactions();
  }, [activeAccountId, refreshTransactions]);

  useEffect(() => {
    if (activeAccountId) refreshTrips();
  }, [activeAccountId, refreshTrips]);

  useEffect(() => {
    if (activeAccountId) refreshBudgets();
  }, [activeAccountId, refreshBudgets]);

  // --- AUTH ACTIONS ---

  const registerAccount = useCallback(
    async ({ name, handle, email, password, currency = 'INR', avatarColor = 'pine', loadSample = false, remember = true }) => {
      const cleanName = name.trim();
      const cleanHandle = sanitizeHandle(handle);
      const cleanEmail = email.trim().toLowerCase();

      if (!cleanName) return { ok: false, error: 'Please enter your full name.' };
      if (!cleanHandle || cleanHandle.length < 3) {
        return { ok: false, error: 'Traveler ID handle must be at least 3 characters (letters, numbers, . _ -).' };
      }
      if (!cleanEmail) {
        return { ok: false, error: 'Please enter your email address.' };
      }
      if (password.length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters.' };
      }

      const currentAccounts = getAccounts();
      if (currentAccounts.some((a) => a.handle.toLowerCase() === cleanHandle)) {
        return { ok: false, error: `The ID @${cleanHandle} is already saved on this device.` };
      }
      if (cleanEmail && currentAccounts.some((a) => a.email && a.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists on this device.' };
      }

      let authResult;
      try {
        authResult = await authApi.register({
          name: cleanName,
          email: cleanEmail,
          password,
        });
      } catch (error) {
        return { ok: false, error: error.message || 'Registration failed.' };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(password, salt);
      const newAccount = {
        id: String(authResult.user.id),
        travelerCode: generateUniqueCode(currentAccounts),
        handle: cleanHandle,
        name: cleanName,
        email: cleanEmail,
        currency,
        avatarColor,
        passwordHash,
        salt,
        isDemo: false,
        role: authResult.user.role,
        createdAt: todayISO(),
      };

      const nextAccounts = [newAccount, ...currentAccounts];
      persistAccounts(nextAccounts);

      const initialData = loadSample ? createSampleUserData(cleanName) : createEmptyUserData();
      saveUserData(newAccount.id, initialData);

      setAuthToken(authResult.token, remember);
      setActiveSession(newAccount.id, remember);
      setActiveAccountId(newAccount.id);
      setAccountData(initialData);

      notify(`Traveler ID ${newAccount.travelerCode} created & saved!`);
      return { ok: true, account: newAccount };
    },
    [persistAccounts, notify]
  );

  const loginAccount = useCallback(
    async ({ identifier, password, remember = true }) => {
      const lookup = identifier.trim().toLowerCase().replace(/^@+/, '');
      if (!lookup || !password) {
        return { ok: false, error: 'Enter your Traveler ID, handle, or email and password.' };
      }

      let authResult;
      try {
        authResult = await authApi.login({ email: lookup, password });
      } catch (error) {
        return { ok: false, error: error.message || 'Sign in failed.' };
      }

      setAuthToken(authResult.token, remember);
      let profile;
      try {
        profile = await authApi.profile();
      } catch (error) {
        clearAuthToken();
        return { ok: false, error: error.message || 'Unable to retrieve your profile.' };
      }

      const currentAccounts = getAccounts();
      let account = currentAccounts.find(
        (item) => item.email && item.email.toLowerCase() === lookup
      );

      if (!account) {
        const salt = generateSalt();
        const passwordHash = await hashPassword(password, salt);
        account = {
          id: String(profile.user.id),
          travelerCode: generateUniqueCode(currentAccounts),
          handle: lookup.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 30) || 'traveler',
          name: profile.user.name,
          email: profile.user.email,
          currency: 'INR',
          avatarColor: 'pine',
          passwordHash,
          salt,
          isDemo: false,
          role: profile.user.role,
          createdAt: profile.user.created_at,
        };
        persistAccounts([account, ...currentAccounts]);
        saveUserData(account.id, createEmptyUserData());
      } else if (account.role !== profile.user.role) {
        account = { ...account, role: profile.user.role };
        persistAccounts(
          currentAccounts.map((item) =>
            String(item.id) === String(account.id) ? account : item
          )
        );
      }

      setActiveSession(account.id, remember);
      setActiveAccountId(account.id);
      notify(`Welcome back, ${account.name.split(' ')[0]}!`);
      return { ok: true, account };
    },
    [notify]
  );

  const quickLoginSavedAccount = useCallback(
    async (accountId, remember = true) => {
      const currentAccounts = getAccounts();
      const found = currentAccounts.find((a) => a.id === accountId);
      if (!found) return { ok: false, error: 'Saved ID not found.' };
      if (!hasAuthToken()) {
        return { ok: false, error: 'Please sign in with your email and password.' };
      }
      try {
        const response = await authApi.profile();
        if (String(response.user.id) !== String(found.id)) {
          return { ok: false, error: 'This saved ID does not match the active session.' };
        }
        const updated = { ...found, role: response.user.role };
        persistAccounts(
          currentAccounts.map((item) => item.id === found.id ? updated : item)
        );
      } catch (error) {
        return { ok: false, error: error.message || 'Unable to restore the session.' };
      }
      setActiveSession(found.id, remember);
      setActiveAccountId(found.id);
      notify(`Signed in as @${found.handle}`);
      return { ok: true, account: found };
    },
    [persistAccounts, notify]
  );

  const loginDemoAccount = useCallback(async () => {
    const demo = await ensureDemoAccount();
    setAccounts(getAccounts());
    setActiveSession(demo.id, true);
    setActiveAccountId(demo.id);
    notify('Exploring demo Traveler ID with sample trips & expenses', 'info');
  }, [notify]);

  const logout = useCallback(() => {
    authApi.logout().catch((error) => {
      console.error('Unable to revoke backend session', {
        name: error.name,
        status: error.status,
      });
    });
    clearAuthToken();
    setActiveSession(null);
    setActiveAccountId(null);
    notify('Signed out safely. Your ID remains saved on this device.', 'info');
  }, [notify]);

  const updateProfile = useCallback(
    ({ name, handle, email, currency, avatarColor }) => {
      if (!activeAccount) return { ok: false, error: 'Not signed in.' };
      const cleanHandle = sanitizeHandle(handle || activeAccount.handle);
      if (!name?.trim()) return { ok: false, error: 'Name cannot be empty.' };
      if (!cleanHandle || cleanHandle.length < 3) {
        return { ok: false, error: 'Handle must be at least 3 characters.' };
      }
      if (accounts.some((a) => a.id !== activeAccount.id && a.handle.toLowerCase() === cleanHandle)) {
        return { ok: false, error: `Handle @${cleanHandle} is already taken.` };
      }

      const nextAccounts = accounts.map((a) =>
        a.id === activeAccount.id
          ? {
              ...a,
              name: name.trim(),
              handle: cleanHandle,
              email: (email ?? '').trim().toLowerCase(),
              currency: currency || a.currency,
              avatarColor: avatarColor || a.avatarColor,
            }
          : a
      );
      persistAccounts(nextAccounts);
      notify('Profile & ID settings updated');
      return { ok: true };
    },
    [activeAccount, accounts, persistAccounts, notify]
  );

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      if (!activeAccount) return { ok: false, error: 'Not signed in.' };
      const verify = await hashPassword(currentPassword, activeAccount.salt);
      if (verify !== activeAccount.passwordHash) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (!newPassword || newPassword.length < 4) {
        return { ok: false, error: 'New password must be at least 4 characters.' };
      }
      const newSalt = generateSalt();
      const newHash = await hashPassword(newPassword, newSalt);
      const nextAccounts = accounts.map((a) =>
        a.id === activeAccount.id ? { ...a, salt: newSalt, passwordHash: newHash } : a
      );
      persistAccounts(nextAccounts);
      notify('Password updated successfully');
      return { ok: true };
    },
    [activeAccount, accounts, persistAccounts, notify]
  );

  const deleteAccount = useCallback(
    (accountIdToDelete) => {
      const targetId = accountIdToDelete || activeAccountId;
      if (!targetId) return;
      const nextAccounts = accounts.filter((a) => a.id !== targetId);
      persistAccounts(nextAccounts);
      removeUserData(targetId);
      if (targetId === activeAccountId) {
        setActiveSession(null);
        setActiveAccountId(null);
      }
      notify('Saved ID removed from this device', 'info');
    },
    [accounts, activeAccountId, persistAccounts, notify]
  );

  // --- BACKUP / EXPORT / IMPORT ---

  const exportBackupJson = useCallback(() => {
    if (!activeAccount) return;
    const payload = buildBackupPayload(activeAccount, userData);
    const filename = `roamledger-${activeAccount.handle}-${todayISO()}.json`;
    downloadFile(JSON.stringify(payload, null, 2), filename, 'application/json');
    notify(`Saved ID backup downloaded (${filename})`);
  }, [activeAccount, userData, notify]);

  const importBackupJson = useCallback(
    (jsonText, options = { autoSignIn: true }) => {
      try {
        const parsed = JSON.parse(jsonText);
        const check = validateBackupPayload(parsed);
        if (!check.valid) return { ok: false, error: check.error };

        const currentAccounts = getAccounts();
        const incoming = parsed.account;
        const existingIdx = currentAccounts.findIndex(
          (a) =>
            a.id === incoming.id ||
            a.travelerCode === incoming.travelerCode ||
            a.handle.toLowerCase() === incoming.handle.toLowerCase()
        );

        let targetId = incoming.id || generateUid('acct');
        const restoredAccount = {
          id: existingIdx >= 0 ? currentAccounts[existingIdx].id : targetId,
          travelerCode: incoming.travelerCode || generateUniqueCode(currentAccounts),
          handle: sanitizeHandle(incoming.handle),
          name: incoming.name,
          email: incoming.email || '',
          currency: incoming.currency || 'INR',
          avatarColor: incoming.avatarColor || 'pine',
          passwordHash: incoming.passwordHash || '',
          salt: incoming.salt || generateSalt(),
          isDemo: false,
          createdAt: incoming.createdAt || todayISO(),
        };
        targetId = restoredAccount.id;

        const nextAccounts =
          existingIdx >= 0
            ? currentAccounts.map((a, idx) => (idx === existingIdx ? restoredAccount : a))
            : [restoredAccount, ...currentAccounts];

        persistAccounts(nextAccounts);
        const restoredData = {
          trips: parsed.data.trips || [],
          expenses: parsed.data.expenses || [],
          settlements: parsed.data.settlements || [],
          budgets: parsed.data.budgets || createEmptyUserData().budgets,
          groups: parsed.data.groups || [],
          goals: parsed.data.goals || [],
          preferences: parsed.data.preferences || createEmptyUserData().preferences,
        };
        saveUserData(targetId, restoredData);

        if (options.autoSignIn) {
          setActiveSession(targetId, true);
          setActiveAccountId(targetId);
          setAccountData(restoredData);
        } else if (targetId === activeAccountId) {
          setAccountData(restoredData);
        }

        notify(`Restored ID @${restoredAccount.handle} (${restoredData.trips.length} trips, ${restoredData.expenses.length} entries)`);
        return { ok: true, account: restoredAccount };
      } catch {
        return { ok: false, error: 'Could not read that JSON file. Please pick a valid RoamLedger backup.' };
      }
    },
    [activeAccountId, persistAccounts, notify]
  );

  const exportExpensesCsv = useCallback(
    (rowsToExport, label = 'all-expenses') => {
      const tripMap = Object.fromEntries((userData.trips || []).map((t) => [t.id, t.name]));
      const headers = ['Date', 'Type', 'Title', 'Category', 'Trip', 'Payment Method', 'Amount', 'Currency', 'Recurring', 'Notes'];
      const rows = (rowsToExport || userData.expenses).map((exp) => [
        exp.date || formatDate(exp.date),
        exp.scope,
        exp.title,
        CATEGORY_MAP[exp.category]?.label || exp.category,
        exp.tripId ? tripMap[exp.tripId] || '' : '',
        PAYMENT_MAP[exp.paymentMethod]?.label || exp.paymentMethod || '',
        exp.scope === 'income' ? exp.amount : -Math.abs(exp.amount),
        activeAccount?.currency || 'INR',
        exp.recurring ? 'Yes' : 'No',
        exp.notes || '',
      ]);
      const csv = buildCsv(headers, rows);
      downloadFile(csv, `roamledger-${label}-${todayISO()}.csv`, 'text/csv;charset=utf-8;');
      notify(`Exported ${rows.length} entries to CSV`);
    },
    [userData, activeAccount, notify]
  );

  // --- TRIP CRUD ---

  const addTrip = useCallback(
    async (tripInput) => {
      if (hasAuthToken()) {
        try {
          const response = await tripApi.create({
            name: tripInput.name,
            destination: tripInput.destination || '',
            startDate: tripInput.startDate,
            endDate: tripInput.endDate,
            budget: Number(tripInput.budget) || 0,
            currencyCode: activeAccount?.currency || 'INR',
            status:
              tripInput.status === 'planning'
                ? 'upcoming'
                : tripInput.status === 'active'
                  ? 'ongoing'
                  : tripInput.status || 'upcoming',
            notes: tripInput.notes || '',
            accent: tripInput.accent || 'terra',
            coverImage: tripInput.coverImage || '',
            memberIds: (tripInput.accountIds || [])
              .map(Number)
              .filter((id) => id && id !== Number(activeAccount?.id)),
          });
          await refreshTrips();
          notify(`Trip "${response.trip.name}" created`);
          return { ok: true, trip: response.trip };
        } catch (error) {
          notify(error.message || 'Unable to create trip.', 'error');
          return { ok: false, error: error.message || 'Unable to create trip.' };
        }
      }

      const newTrip = {
        id: generateUid('trip'),
        name: tripInput.name.trim(),
        destination: tripInput.destination?.trim() || '',
        startDate: tripInput.startDate || todayISO(),
        endDate: tripInput.endDate || tripInput.startDate || todayISO(),
        budget: Number(tripInput.budget) || 0,
        status: tripInput.status || 'active',
        accent: tripInput.accent || 'terra',
        notes: tripInput.notes?.trim() || '',
        coverImage: tripInput.coverImage || '',
        members:
          Array.isArray(tripInput.members) && tripInput.members.length > 0
            ? tripInput.members
            : [{ id: 'mem_self', name: activeAccount?.name?.split(' ')[0] || 'You', isSelf: true }],
        createdAt: todayISO(),
        budgetHistory:
          Number(tripInput.budget) > 0
            ? [
                {
                  id: generateUid('budget'),
                  date: todayISO(),
                  createdAt: new Date().toISOString(),
                  previousBudget: 0,
                  newBudget: Number(tripInput.budget) || 0,
                  change: Number(tripInput.budget) || 0,
                  type: 'initial',
                },
              ]
            : [],
      };
      const accountIds = Array.isArray(tripInput.accountIds)
        ? tripInput.accountIds
        : [activeAccountId];
      if (accountIds.length > 1) {
        persistSharedTrips((prev) => [
          {
            ...newTrip,
            isShared: true,
            accountIds,
            expenses: [],
            settlements: [],
          },
          ...prev,
        ]);
      } else {
        persistData((prev) => ({ ...prev, trips: [newTrip, ...prev.trips] }));
      }
      notify(`Trip "${newTrip.name}" created`);
      return newTrip;
    },
    [activeAccount, activeAccountId, persistData, persistSharedTrips, refreshTrips, notify]
  );

  const updateTrip = useCallback(
    async (tripId, patch) => {
      if (hasAuthToken() && /^\d+$/.test(String(tripId))) {
        try {
          const response = await tripApi.update(tripId, {
            name: patch.name,
            destination: patch.destination || '',
            startDate: patch.startDate,
            endDate: patch.endDate,
            budget: Number(patch.budget) || 0,
            currencyCode: activeAccount?.currency || 'INR',
            status:
              patch.status === 'planning'
                ? 'upcoming'
                : patch.status === 'active'
                  ? 'ongoing'
                  : patch.status || 'upcoming',
            notes: patch.notes || '',
            accent: patch.accent || 'terra',
            coverImage: patch.coverImage || '',
            memberIds: (patch.accountIds || [])
              .map(Number)
              .filter((id) => id && id !== Number(activeAccount?.id)),
          });
          await refreshTrips();
          notify('Trip updated');
          return { ok: true, trip: response.trip };
        } catch (error) {
          notify(error.message || 'Unable to update trip.', 'error');
          return { ok: false, error: error.message || 'Unable to update trip.' };
        }
      }

      const buildBudgetPatch = (trip) => {
        const previousBudget = Number(trip.budget) || 0;
        const newBudget = Number(patch.budget);
        if (!Number.isFinite(newBudget) || newBudget === previousBudget) return patch;

        const change = newBudget - previousBudget;
        const budgetRecord = {
          id: generateUid('budget'),
          date: todayISO(),
          createdAt: new Date().toISOString(),
          previousBudget,
          newBudget,
          change,
          type: change > 0 ? 'increase' : 'decrease',
        };
        return {
          ...patch,
          budgetHistory: [...(trip.budgetHistory || []), budgetRecord],
        };
      };

      const sharedTrip = sharedTrips.find((trip) => trip.id === tripId);
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === tripId ? { ...trip, ...buildBudgetPatch(trip), ...patch } : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          trips: prev.trips.map((t) =>
            t.id === tripId
              ? { ...t, ...patch, ...buildBudgetPatch(t) }
              : t
          ),
        }));
      }
      notify('Trip updated');
    },
    [activeAccount, sharedTrips, persistData, persistSharedTrips, refreshTrips, notify]
  );

  const deleteTrip = useCallback(
    async (tripId) => {
      if (hasAuthToken() && /^\d+$/.test(String(tripId))) {
        try {
          await tripApi.delete(tripId);
          await refreshTrips();
          bumpDashboardRefresh();
          notify('Trip deleted', 'info');
          return { ok: true };
        } catch (error) {
          notify(error.message || 'Unable to delete trip.', 'error');
          return { ok: false, error: error.message || 'Unable to delete trip.' };
        }
      }

      if (sharedTrips.some((trip) => trip.id === tripId)) {
        persistSharedTrips((prev) => prev.filter((trip) => trip.id !== tripId));
      } else {
        persistData((prev) => ({
          ...prev,
          trips: prev.trips.filter((t) => t.id !== tripId),
          expenses: prev.expenses.filter((e) => e.tripId !== tripId),
          settlements: prev.settlements.filter((s) => s.tripId !== tripId),
        }));
      }
      notify('Trip and its linked expenses deleted', 'info');
    },
    [sharedTrips, persistData, persistSharedTrips, refreshTrips, bumpDashboardRefresh, notify]
  );

  // --- EXPENSE / INCOME CRUD ---

  const addExpense = useCallback(
    async (entry) => {
      if (hasAuthToken()) {
        try {
          const response = await transactionApi.create({
            scope: entry.scope || 'personal',
            tripId: entry.scope === 'trip' ? entry.tripId : undefined,
            title: entry.title.trim(),
            amount: Math.abs(Number(entry.amount) || 0),
            category: entry.category || 'personal_other',
            date: entry.date || todayISO(),
            paymentMethod: entry.paymentMethod || 'upi',
            currencyCode: activeAccount?.currency || 'INR',
            notes: entry.notes?.trim() || '',
            recurring: Boolean(entry.recurring),
            receiptImage: entry.receiptImage || '',
          });
          await refreshTransactions();
          await refreshBudgets();
          if (entry.scope === 'trip') await refreshTrips();
          bumpDashboardRefresh();
          notify(
            entry.scope === 'income'
              ? `Income "${entry.title}" recorded`
              : `Expense "${entry.title}" added`
          );
          return { ok: true, entry: response.transaction };
        } catch (error) {
          notify(error.message || 'Unable to add transaction.', 'error');
          return { ok: false, error: error.message || 'Unable to add transaction.' };
        }
      }

      const newEntry = {
        id: generateUid('exp'),
        scope: entry.scope || 'personal',
        tripId: entry.scope === 'trip' ? entry.tripId || null : null,
        title: entry.title.trim(),
        amount: Math.abs(Number(entry.amount) || 0),
        category: entry.category || 'personal_other',
        date: entry.date || todayISO(),
        paymentMethod: entry.paymentMethod || 'upi',
        notes: entry.notes?.trim() || '',
        receiptImage: entry.receiptImage || '',
        recurring: Boolean(entry.recurring),
        paidBy: entry.scope === 'trip' ? entry.paidBy || 'mem_self' : null,
        splitMode: entry.scope === 'trip' ? entry.splitMode || 'equal' : null,
        splitBetween: entry.scope === 'trip' ? entry.splitBetween || [] : [],
        customSplits: entry.scope === 'trip' ? entry.customSplits || null : null,
      };
      const sharedTrip = sharedTrips.find(
        (trip) => trip.id === newEntry.tripId && trip.accountIds?.includes(activeAccountId)
      );
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === sharedTrip.id
              ? { ...trip, expenses: [newEntry, ...(trip.expenses || [])] }
              : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          expenses: [newEntry, ...prev.expenses],
        }));
      }
      notify(
        newEntry.scope === 'income'
          ? `Income "${newEntry.title}" recorded`
          : `Expense "${newEntry.title}" added`
      );
      return newEntry;
    },
    [activeAccount, activeAccountId, sharedTrips, persistData, persistSharedTrips, refreshTransactions, refreshTrips, refreshBudgets, bumpDashboardRefresh, notify]
  );

  const updateExpense = useCallback(
    async (expenseId, patch) => {
      if (hasAuthToken() && /^\d+$/.test(String(expenseId))) {
        try {
          await transactionApi.update(expenseId, {
            scope: patch.scope || 'personal',
            tripId: patch.scope === 'trip' ? patch.tripId : undefined,
            title: patch.title.trim(),
            amount: Math.abs(Number(patch.amount) || 0),
            category: patch.category || 'personal_other',
            date: patch.date || todayISO(),
            paymentMethod: patch.paymentMethod || 'upi',
            currencyCode: activeAccount?.currency || 'INR',
            notes: patch.notes?.trim() || '',
            recurring: Boolean(patch.recurring),
            receiptImage: patch.receiptImage || '',
          });
          await refreshTransactions();
          await refreshBudgets();
          if (patch.scope === 'trip') await refreshTrips();
          bumpDashboardRefresh();
          notify('Entry updated');
          return { ok: true };
        } catch (error) {
          notify(error.message || 'Unable to update transaction.', 'error');
          return { ok: false, error: error.message || 'Unable to update transaction.' };
        }
      }

      const sharedTrip = sharedTrips.find((trip) =>
        (trip.expenses || []).some((expense) => expense.id === expenseId)
      );
      const applyPatch = (expense) =>
        expense.id === expenseId
          ? {
              ...expense,
              ...patch,
              amount:
                patch.amount !== undefined
                  ? Math.abs(Number(patch.amount) || 0)
                  : expense.amount,
              tripId:
                (patch.scope ?? expense.scope) === 'trip'
                  ? patch.tripId ?? expense.tripId
                  : null,
            }
          : expense;
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === sharedTrip.id
              ? { ...trip, expenses: (trip.expenses || []).map(applyPatch) }
              : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          expenses: prev.expenses.map(applyPatch),
        }));
      }
      notify('Entry updated');
    },
    [activeAccount, sharedTrips, persistData, persistSharedTrips, refreshTransactions, refreshTrips, refreshBudgets, bumpDashboardRefresh, notify]
  );

  const deleteExpense = useCallback(
    async (expenseId) => {
      if (hasAuthToken() && /^\d+$/.test(String(expenseId))) {
        try {
          await transactionApi.delete(expenseId);
          await refreshTransactions();
          await refreshBudgets();
          await refreshTrips();
          bumpDashboardRefresh();
          notify('Entry removed', 'info');
          return { ok: true };
        } catch (error) {
          notify(error.message || 'Unable to delete transaction.', 'error');
          return { ok: false, error: error.message || 'Unable to delete transaction.' };
        }
      }

      const sharedTrip = sharedTrips.find((trip) =>
        (trip.expenses || []).some((expense) => expense.id === expenseId)
      );
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === sharedTrip.id
              ? {
                  ...trip,
                  expenses: (trip.expenses || []).filter((expense) => expense.id !== expenseId),
                }
              : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          expenses: prev.expenses.filter((e) => e.id !== expenseId),
        }));
      }
      notify('Entry removed', 'info');
    },
    [sharedTrips, persistData, persistSharedTrips, refreshTransactions, refreshTrips, refreshBudgets, bumpDashboardRefresh, notify]
  );

  // --- SETTLEMENT CRUD ---

  const addSettlement = useCallback(
    ({ tripId, fromId, toId, amount, notes = '' }) => {
      const settlement = {
        id: generateUid('stl'),
        tripId,
        fromId,
        toId,
        amount: Math.abs(Number(amount) || 0),
        date: todayISO(),
        notes,
      };
      const sharedTrip = sharedTrips.find(
        (trip) => trip.id === tripId && trip.accountIds?.includes(activeAccountId)
      );
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === tripId
              ? { ...trip, settlements: [settlement, ...(trip.settlements || [])] }
              : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          settlements: [settlement, ...(prev.settlements || [])],
        }));
      }
      notify('Settlement recorded!');
      return settlement;
    },
    [activeAccountId, sharedTrips, persistData, persistSharedTrips, notify]
  );

  const deleteSettlement = useCallback(
    (settlementId) => {
      const sharedTrip = sharedTrips.find((trip) =>
        (trip.settlements || []).some((settlement) => settlement.id === settlementId)
      );
      if (sharedTrip) {
        persistSharedTrips((prev) =>
          prev.map((trip) =>
            trip.id === sharedTrip.id
              ? {
                  ...trip,
                  settlements: (trip.settlements || []).filter(
                    (settlement) => settlement.id !== settlementId
                  ),
                }
              : trip
          )
        );
      } else {
        persistData((prev) => ({
          ...prev,
          settlements: (prev.settlements || []).filter((s) => s.id !== settlementId),
        }));
      }
      notify('Settlement undone', 'info');
    },
    [sharedTrips, persistData, persistSharedTrips, notify]
  );

  // --- BUDGETS ---

  const updateMonthlyBudget = useCallback(
    async (monthlyOverall) => {
      const amount = Math.max(0, Number(monthlyOverall) || 0);
      const existing = budgetRecords.find((budget) => !budget.category);
      try {
        if (amount === 0 && existing) {
          await budgetApi.delete(existing.id);
        } else if (existing) {
          await budgetApi.update(existing.id, {
            name: 'Monthly Personal & General Budget',
            amount,
            currencyCode: activeAccount?.currency || 'INR',
            period: 'monthly',
            category: null,
          });
        } else {
          await budgetApi.create({
            name: 'Monthly Personal & General Budget',
            amount,
            currencyCode: activeAccount?.currency || 'INR',
            period: 'monthly',
            category: null,
          });
        }
        await refreshBudgets();
        notify(amount === 0 ? 'Monthly budget removed' : 'Monthly budget updated');
        return { ok: true };
      } catch (error) {
        notify(error.message || 'Unable to update budget.', 'error');
        return { ok: false, error: error.message || 'Unable to update budget.' };
      }
    },
    [activeAccount, budgetRecords, refreshBudgets, notify]
  );

  const updateCategoryBudget = useCallback(
    async (categoryId, limitAmount) => {
      const amount = Math.max(0, Number(limitAmount) || 0);
      const existing = budgetRecords.find(
        (budget) => budget.category === categoryId,
      );

      try {
        if (amount === 0 && existing) {
          await budgetApi.delete(existing.id);
        } else if (existing) {
          await budgetApi.update(existing.id, {
            name: `${CATEGORY_MAP[categoryId]?.label || categoryId} Budget`,
            amount,
            currencyCode: activeAccount?.currency || 'INR',
            period: 'monthly',
            category: categoryId,
          });
        } else {
          await budgetApi.create({
            name: `${CATEGORY_MAP[categoryId]?.label || categoryId} Budget`,
            amount,
            currencyCode: activeAccount?.currency || 'INR',
            period: 'monthly',
            category: categoryId,
          });
        }
        await refreshBudgets();
        notify(amount === 0 ? 'Category budget removed' : 'Category budget saved');
        return { ok: true };
      } catch (error) {
        notify(error.message || 'Unable to update category budget.', 'error');
        return { ok: false, error: error.message || 'Unable to update category budget.' };
      }
    },
    [activeAccount, budgetRecords, refreshBudgets, notify]
  );

  const deleteBudget = useCallback(
    async (category = null) => {
      const record = budgetRecords.find((budget) =>
        category ? budget.category === category : !budget.category
      );
      if (!record) return { ok: true };
      try {
        await budgetApi.delete(record.id);
        await refreshBudgets();
        notify(category ? 'Category budget removed' : 'Monthly budget removed', 'info');
        return { ok: true };
      } catch (error) {
        notify(error.message || 'Unable to delete budget.', 'error');
        return { ok: false, error: error.message || 'Unable to delete budget.' };
      }
    },
    [budgetRecords, refreshBudgets, notify]
  );

  const updatePreferences = useCallback(
    (patch) => {
      persistData((prev) => ({
        ...prev,
        preferences: {
          ...createEmptyUserData().preferences,
          ...(prev.preferences || {}),
          ...patch,
        },
      }));
      notify('Preferences saved');
    },
    [persistData, notify]
  );

  const addGroup = useCallback(
    ({ name, members = [] }) => {
      const group = {
        id: generateUid('group'),
        name: name.trim(),
        members: members.filter((member) => member?.name?.trim()).map((member) => ({
          id: member.id || generateUid('member'),
          name: member.name.trim(),
        })),
        expenses: [],
        createdAt: todayISO(),
      };
      persistData((prev) => ({ ...prev, groups: [group, ...(prev.groups || [])] }));
      notify(`Group "${group.name}" created`);
      return group;
    },
    [persistData, notify]
  );

  const updateGroup = useCallback(
    (groupId, patch) => {
      persistData((prev) => ({
        ...prev,
        groups: (prev.groups || []).map((group) =>
          group.id === groupId ? { ...group, ...patch } : group
        ),
      }));
      notify('Group updated');
    },
    [persistData, notify]
  );

  const deleteGroup = useCallback(
    (groupId) => {
      persistData((prev) => ({
        ...prev,
        groups: (prev.groups || []).filter((group) => group.id !== groupId),
      }));
      notify('Group deleted', 'info');
    },
    [persistData, notify]
  );

  const addGroupExpense = useCallback(
    (groupId, entry) => {
      const expense = {
        id: generateUid('group-exp'),
        title: entry.title.trim(),
        amount: Math.abs(Number(entry.amount) || 0),
        date: entry.date || todayISO(),
        paidBy: entry.paidBy,
        splitMode: entry.splitMode || 'equal',
        splitBetween: entry.splitBetween || [],
        customSplits: entry.customSplits || {},
        notes: entry.notes?.trim() || '',
        settled: false,
      };
      persistData((prev) => ({
        ...prev,
        groups: (prev.groups || []).map((group) =>
          group.id === groupId
            ? { ...group, expenses: [expense, ...(group.expenses || [])] }
            : group
        ),
      }));
      notify(`Group expense "${expense.title}" added`);
      return expense;
    },
    [persistData, notify]
  );

  const updateGroupExpense = useCallback(
    (groupId, expenseId, patch) => {
      persistData((prev) => ({
        ...prev,
        groups: (prev.groups || []).map((group) =>
          group.id === groupId
            ? {
                ...group,
                expenses: (group.expenses || []).map((expense) =>
                  expense.id === expenseId ? { ...expense, ...patch } : expense
                ),
              }
            : group
        ),
      }));
      notify('Group expense updated');
    },
    [persistData, notify]
  );

  const deleteGroupExpense = useCallback(
    (groupId, expenseId) => {
      persistData((prev) => ({
        ...prev,
        groups: (prev.groups || []).map((group) =>
          group.id === groupId
            ? {
                ...group,
                expenses: (group.expenses || []).filter((expense) => expense.id !== expenseId),
              }
            : group
        ),
      }));
      notify('Group expense removed', 'info');
    },
    [persistData, notify]
  );

  const addGoal = useCallback(
    ({ name, targetAmount, currentAmount = 0, deadline = '' }) => {
      const goal = {
        id: generateUid('goal'),
        name: name.trim(),
        targetAmount: Math.max(0, Number(targetAmount) || 0),
        currentAmount: Math.max(0, Number(currentAmount) || 0),
        deadline,
        createdAt: todayISO(),
      };
      persistData((prev) => ({ ...prev, goals: [goal, ...(prev.goals || [])] }));
      notify(`Savings goal "${goal.name}" created`);
      return goal;
    },
    [persistData, notify]
  );

  const updateGoal = useCallback(
    (goalId, patch) => {
      persistData((prev) => ({
        ...prev,
        goals: (prev.goals || []).map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                ...patch,
                targetAmount: Math.max(0, Number(patch.targetAmount ?? goal.targetAmount) || 0),
                currentAmount: Math.max(
                  0,
                  Number(patch.currentAmount ?? goal.currentAmount) || 0
                ),
              }
            : goal
        ),
      }));
      notify('Savings goal updated');
    },
    [persistData, notify]
  );

  const deleteGoal = useCallback(
    (goalId) => {
      persistData((prev) => ({
        ...prev,
        goals: (prev.goals || []).filter((goal) => goal.id !== goalId),
      }));
      notify('Savings goal deleted', 'info');
    },
    [persistData, notify]
  );

  const loadSampleDataIntoAccount = useCallback(() => {
    const sample = createSampleUserData(activeAccount?.name || 'You');
    persistData(sample);
    notify('Sample trips & expenses loaded');
  }, [activeAccount, persistData, notify]);

  const clearAllAccountData = useCallback(() => {
    persistData(createEmptyUserData());
    notify('All trips & expenses cleared', 'info');
  }, [persistData, notify]);

  const processRecurringEntries = useCallback(() => {
    const currentMonth = todayISO().slice(0, 7);
    const recurringSources = (accountData.expenses || []).filter(
      (entry) => entry.recurring && !entry.sourceRecurringId
    );
    const generatedIds = new Set(
      (accountData.expenses || [])
        .filter((entry) => entry.sourceRecurringId && entry.date?.startsWith(currentMonth))
        .map((entry) => entry.sourceRecurringId)
    );
    const additions = [];

    recurringSources.forEach((source) => {
      if (source.date?.startsWith(currentMonth) || generatedIds.has(source.id)) return;
      const sourceDate = new Date(`${source.date || todayISO()}T00:00:00`);
      const day = Number.isNaN(sourceDate.getTime()) ? 1 : sourceDate.getDate();
      const daysInMonth = new Date(
        Number(currentMonth.slice(0, 4)),
        Number(currentMonth.slice(5, 7)),
        0
      ).getDate();
      const date = `${currentMonth}-${String(Math.min(day, daysInMonth)).padStart(2, '0')}`;
      additions.push({
        ...source,
        id: generateUid('exp'),
        date,
        sourceRecurringId: source.id,
        recurring: true,
      });
      generatedIds.add(source.id);
    });

    persistData({
      ...accountData,
      expenses: [...additions, ...(accountData.expenses || [])],
    });
    notify(
      additions.length > 0
        ? `${additions.length} recurring ${additions.length === 1 ? 'entry' : 'entries'} generated`
        : 'No recurring entries are due'
    );
  }, [accountData, persistData, notify]);

  const value = useMemo(
    () => ({
      accounts,
      activeAccount,
      userData,
      currency: activeAccount?.currency || 'INR',
      toasts,
      transactionsLoading,
      transactionsError,
      refreshTransactions,
      dashboardRefreshKey,
      tripsLoading,
      tripsError,
      refreshTrips,
      budgetsLoading,
      budgetsError,
      refreshBudgets,
      authChecking,
      notify,
      dismissToast,
      registerAccount,
      loginAccount,
      quickLoginSavedAccount,
      loginDemoAccount,
      logout,
      updateProfile,
      changePassword,
      deleteAccount,
      exportBackupJson,
      importBackupJson,
      exportExpensesCsv,
      addTrip,
      updateTrip,
      deleteTrip,
      addExpense,
      updateExpense,
      deleteExpense,
      addSettlement,
      deleteSettlement,
      updateMonthlyBudget,
      updateCategoryBudget,
      deleteBudget,
      updatePreferences,
      addGroup,
      updateGroup,
      deleteGroup,
      addGroupExpense,
      updateGroupExpense,
      deleteGroupExpense,
      addGoal,
      updateGoal,
      deleteGoal,
      loadSampleDataIntoAccount,
      clearAllAccountData,
      processRecurringEntries,
    }),
    [
      accounts,
      activeAccount,
      userData,
      toasts,
      transactionsLoading,
      transactionsError,
      refreshTransactions,
      dashboardRefreshKey,
      tripsLoading,
      tripsError,
      refreshTrips,
      budgetsLoading,
      budgetsError,
      refreshBudgets,
      authChecking,
      notify,
      dismissToast,
      registerAccount,
      loginAccount,
      quickLoginSavedAccount,
      loginDemoAccount,
      logout,
      updateProfile,
      changePassword,
      deleteAccount,
      exportBackupJson,
      importBackupJson,
      exportExpensesCsv,
      addTrip,
      updateTrip,
      deleteTrip,
      addExpense,
      updateExpense,
      deleteExpense,
      addSettlement,
      deleteSettlement,
      updateMonthlyBudget,
      updateCategoryBudget,
      deleteBudget,
      updatePreferences,
      addGroup,
      updateGroup,
      deleteGroup,
      addGroupExpense,
      updateGroupExpense,
      deleteGroupExpense,
      addGoal,
      updateGoal,
      deleteGoal,
      loadSampleDataIntoAccount,
      clearAllAccountData,
      processRecurringEntries,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
