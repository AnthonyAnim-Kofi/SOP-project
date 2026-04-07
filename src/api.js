/* ── QuickPOS API Client ── */

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('pos_token');
}

async function request(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts = { method, headers };
  if (body !== null) opts.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${path}`, opts);

  // Handle auth errors globally
  if (res.status === 401) {
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');
    // Only redirect if we're not already on the login page
    if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/scan')) {
      window.location.href = '/login';
    }
    throw new Error('Session expired');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),

  // Auth shortcuts
  login: (username, password) => request('POST', '/auth/login', { username, password }),
  me: () => request('GET', '/auth/me'),
};

export default api;
