/* ==========================================================================
   REST API Client (Phase 5: Live FastAPI Integration)
   Resolves API base URL automatically:
   - Local standalone frontend (:5500 / :3000) -> http://localhost:8000/api/v1
   - Same-origin reverse proxy (Nginx, future) -> /api/v1
   ========================================================================== */

function resolveApiBaseUrl() {
  if (typeof window !== 'undefined' && window.__API_BASE_URL__) {
    return window.__API_BASE_URL__.replace(/\/+$/, '');
  }
  const { protocol, hostname, port } = window.location;
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && port && port !== '80' && port !== '443' && port !== '8080') {
    return `${protocol}//${hostname}:8000/api/v1`;
  }
  return '/api/v1';
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = [], requestId = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

function buildQueryString(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Unable to reach the server. Please verify the API is running and try again.', {
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errPayload = data?.error;
    throw new ApiError(
      errPayload?.message || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: errPayload?.code || 'HTTP_ERROR',
        details: Array.isArray(errPayload?.details) ? errPayload.details : [],
        requestId: errPayload?.request_id || response.headers.get('X-Request-ID'),
      },
    );
  }

  return data;
}

export function fetchCategories() {
  return request('/categories');
}

export function fetchDashboardSummary() {
  return request('/dashboard/summary');
}

export function fetchCategoryBreakdown({ period = 'current_month', startDate = '', endDate = '' } = {}) {
  return request(`/dashboard/category-breakdown${buildQueryString({
    period,
    start_date: startDate,
    end_date: endDate,
  })}`);
}

export function fetchMonthlyTrends({ months = 6 } = {}) {
  return request(`/dashboard/monthly-trends${buildQueryString({ months })}`);
}

export function fetchExpenses({
  category = '',
  startDate = '',
  endDate = '',
  search = '',
  sortBy = 'expense_date',
  sortOrder = 'desc',
  page = 1,
  pageSize = 20,
  signal,
} = {}) {
  return request(`/expenses${buildQueryString({
    category,
    start_date: startDate,
    end_date: endDate,
    search: search.trim(),
    sort_by: sortBy,
    sort_order: sortOrder,
    page,
    page_size: pageSize,
  })}`, { signal });
}

export function createExpense(payload) {
  return request('/expenses', { method: 'POST', body: payload });
}

export function updateExpense(id, payload) {
  return request(`/expenses/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
}

export function deleteExpense(id) {
  return request(`/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
