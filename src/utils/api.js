const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const AUTH_TOKEN_KEY = 'roamledger_auth_token';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function getStoredToken() {
  return (
    localStorage.getItem(AUTH_TOKEN_KEY) ||
    sessionStorage.getItem(AUTH_TOKEN_KEY)
  );
}

export function setAuthToken(token, remember = true) {
  clearAuthToken();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
}

export function hasAuthToken() {
  return Boolean(getStoredToken());
}

async function apiRequest(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Unable to reach the RoamLedger server.', 0);
  }

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearAuthToken();
      window.dispatchEvent(new CustomEvent('roamledger-auth-expired'));
    }
    throw new ApiError(
      payload?.error?.message || 'The request could not be completed.',
      response.status,
      payload?.error?.details,
    );
  }

  return payload;
}

export const authApi = {
  register({ name, email, password }) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
  },
  login({ email, password }) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },
  profile() {
    return apiRequest('/auth/me', { auth: true });
  },
  logout() {
    return apiRequest('/auth/logout', { method: 'POST', auth: true });
  },
};

export const adminApi = {
  users() {
    return apiRequest('/admin/users', { auth: true });
  },
  setUserStatus(id, isActive) {
    return apiRequest(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: { isActive },
      auth: true,
    });
  },
  stats() {
    return apiRequest('/admin/stats', { auth: true });
  },
};

function transactionQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const transactionApi = {
  list(filters = {}) {
    return apiRequest(`/transactions${transactionQuery(filters)}`, { auth: true });
  },
  get(id) {
    return apiRequest(`/transactions/${id}`, { auth: true });
  },
  create(transaction) {
    return apiRequest('/transactions', {
      method: 'POST',
      body: transaction,
      auth: true,
    });
  },
  update(id, transaction) {
    return apiRequest(`/transactions/${id}`, {
      method: 'PUT',
      body: transaction,
      auth: true,
    });
  },
  delete(id) {
    return apiRequest(`/transactions/${id}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

function dashboardQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const dashboardApi = {
  summary(filters = {}) {
    return apiRequest(`/dashboard/summary${dashboardQuery(filters)}`, {
      auth: true,
    });
  },
  monthly(months = 12) {
    return apiRequest(`/dashboard/monthly?months=${months}`, { auth: true });
  },
  categories(filters = {}) {
    return apiRequest(`/dashboard/categories${dashboardQuery(filters)}`, {
      auth: true,
    });
  },
  recentTransactions(limit = 6) {
    return apiRequest(`/dashboard/recent-transactions?limit=${limit}`, {
      auth: true,
    });
  },
};

export const tripApi = {
  list() {
    return apiRequest('/trips', { auth: true });
  },
  get(id) {
    return apiRequest(`/trips/${id}`, { auth: true });
  },
  create(trip) {
    return apiRequest('/trips', {
      method: 'POST',
      body: trip,
      auth: true,
    });
  },
  update(id, trip) {
    return apiRequest(`/trips/${id}`, {
      method: 'PUT',
      body: trip,
      auth: true,
    });
  },
  delete(id) {
    return apiRequest(`/trips/${id}`, {
      method: 'DELETE',
      auth: true,
    });
  },
  addMember(id, userId) {
    return apiRequest(`/trips/${id}/members`, {
      method: 'POST',
      body: { userId },
      auth: true,
    });
  },
  removeMember(id, userId) {
    return apiRequest(`/trips/${id}/members/${userId}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const budgetApi = {
  list() {
    return apiRequest('/budgets', { auth: true });
  },
  get(id) {
    return apiRequest(`/budgets/${id}`, { auth: true });
  },
  create(budget) {
    return apiRequest('/budgets', {
      method: 'POST',
      body: budget,
      auth: true,
    });
  },
  update(id, budget) {
    return apiRequest(`/budgets/${id}`, {
      method: 'PUT',
      body: budget,
      auth: true,
    });
  },
  delete(id) {
    return apiRequest(`/budgets/${id}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
