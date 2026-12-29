const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function getToken() {
  return localStorage.getItem('qr_auth_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('qr_auth_token', token);
  else localStorage.removeItem('qr_auth_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token && !options.public) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) return null;

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = text ? { message: text } : null;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.fieldErrors = data?.fieldErrors || null;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health', { public: true }),

  // Auth
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload), public: true }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload), public: true }),
  googleStatus: () => request('/api/auth/google/status', { public: true }),
  connectGoogleBusiness: (payload) => request('/api/auth/google/connect', { method: 'POST', body: JSON.stringify(payload), public: true }),
  me: () => request('/api/auth/me'),
  updateProfile: (payload) => request('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  changePassword: (payload) => request('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Businesses
  listBusinesses: () => request('/api/businesses'),
  getBusiness: (id) => request(`/api/businesses/${id}`),
  createBusiness: (payload) => request('/api/businesses', { method: 'POST', body: JSON.stringify(payload) }),
  updateBusiness: (id, payload) => request(`/api/businesses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  completeOnboarding: (payload) => request('/api/businesses/onboarding', { method: 'POST', body: JSON.stringify(payload) }),

  // Services
  listServices: (bizId) => request(`/api/businesses/${bizId}/services`),
  createService: (bizId, payload) => request(`/api/businesses/${bizId}/services`, { method: 'POST', body: JSON.stringify(payload) }),
  updateService: (bizId, serviceId, payload) => request(`/api/businesses/${bizId}/services/${serviceId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleService: (bizId, serviceId, enabled) => request(`/api/businesses/${bizId}/services/${serviceId}/toggle`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  deleteService: (bizId, serviceId) => request(`/api/businesses/${bizId}/services/${serviceId}`, { method: 'DELETE' }),

  // Languages
  listLanguages: (bizId) => request(`/api/businesses/${bizId}/languages`),
  updateLanguage: (bizId, code, payload) => request(`/api/businesses/${bizId}/languages/${code}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // QR Codes
  listQrCodes: (bizId) => request(`/api/qr-codes${bizId ? `?businessId=${bizId}` : ''}`),
  createQrCode: (payload) => request('/api/qr-codes', { method: 'POST', body: JSON.stringify(payload) }),
  updateQrCode: (id, payload) => request(`/api/qr-codes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleQrCode: (id, enabled) => request(`/api/qr-codes/${id}/toggle`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  deleteQrCode: (id) => request(`/api/qr-codes/${id}`, { method: 'DELETE' }),

  // Analytics
  getAnalytics: (bizId, days = 14) => request(`/api/analytics/businesses/${bizId}?days=${days}`),

  // Google Reviews Inbox & AI Auto-Reply
  getReviewsInbox: (bizId) => request(`/api/businesses/${bizId}/reviews`),
  updateAutoReplySettings: (bizId, payload) => request(`/api/businesses/${bizId}/reviews/settings`, { method: 'PUT', body: JSON.stringify(payload) }),
  syncAndAutoReplyReviews: (bizId) => request(`/api/businesses/${bizId}/reviews/sync`, { method: 'POST' }),
  regenerateReviewReply: (bizId, reviewId) => request(`/api/businesses/${bizId}/reviews/${reviewId}/regenerate`, { method: 'POST' }),
  saveOrPublishReply: (bizId, reviewId, payload) => request(`/api/businesses/${bizId}/reviews/${reviewId}/reply`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Public customer QR flow
  getPublicQr: (code) => request(`/api/public/qr/${encodeURIComponent(code)}`, { public: true }),
  recordScan: (code, payload) => request(`/api/public/qr/${encodeURIComponent(code)}/scan`, { method: 'POST', body: JSON.stringify(payload), public: true }),
  generateDrafts: (code, payload) => request(`/api/public/qr/${encodeURIComponent(code)}/drafts`, { method: 'POST', body: JSON.stringify(payload), public: true }),
  saveSelection: (code, payload) => request(`/api/public/qr/${encodeURIComponent(code)}/selection`, { method: 'POST', body: JSON.stringify(payload), public: true }),
  recordCopy: (code, payload) => request(`/api/public/qr/${encodeURIComponent(code)}/copy`, { method: 'POST', body: JSON.stringify(payload), public: true }),
  recordClick: (code, payload) => request(`/api/public/qr/${encodeURIComponent(code)}/click`, { method: 'POST', body: JSON.stringify(payload), public: true }),
};
