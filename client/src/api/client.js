const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('sb_token') || sessionStorage.getItem('sb_token') || null;
}

export function setStoredToken(token, remember = true) {
  localStorage.removeItem('sb_token');
  sessionStorage.removeItem('sb_token');
  if (!token) return;
  if (remember) localStorage.setItem('sb_token', token);
  else sessionStorage.setItem('sb_token', token);
}

export async function apiRequest(path, { method = 'GET', body, isFormData = false, headers = {} } = {}) {
  const token = getStoredToken();
  const finalHeaders = { ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  if (!isFormData && body !== undefined) finalHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const errMsg = typeof data === 'object' && data?.error ? data.error : `Request failed (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  patch: (path, body) => apiRequest(path, { method: 'PATCH', body }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
  uploadImage: async (file) => {
    const form = new FormData();
    form.append('image', file);
    return apiRequest('/uploads', { method: 'POST', body: form, isFormData: true });
  },
};
