import axios from 'axios';

// 1. Device ID Helper (Masyarakat Umum)
export function getOrCreateDeviceId() {
  let deviceId = localStorage.getItem('bondo_device_id');
  if (!deviceId) {
    deviceId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : 'device-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now();
    localStorage.setItem('bondo_device_id', deviceId);
  }
  return deviceId;
}

// 2. Axios Instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: {
    'Accept': 'application/json',
  },
  timeout: 15000,
});

// 3. Request Interceptor: Sisipkan Device ID & Admin Token
api.interceptors.request.use(
  (config) => {
    // Sisipkan Device ID otomatis pada request pelaporan jalan & riwayat laporan saya
    const deviceId = getOrCreateDeviceId();
    if (
      config.url &&
      config.url.includes('/road-reports') &&
      (config.method === 'post' || config.url.includes('/road-reports/my'))
    ) {
      config.headers['X-Device-ID'] = deviceId;
    }

    // Sisipkan Bearer Token pada endpoint admin
    const token = localStorage.getItem('admin_token');
    if (token && config.url && config.url.includes('/admin')) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// 4. Response Interceptor (Auto 401 Logout)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isTryingLogin = error.config && error.config.url && error.config.url.includes('/admin/login');
      // Jika bukan kegagalan form login itu sendiri, buang token dan redirect
      if (!isTryingLogin && localStorage.getItem('admin_token')) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
          window.location.href = '/admin/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Helper helper untuk menormalisasi response array
function normalizeArrayResponse(res) {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.data)) return raw.data;
  return [];
}

// ==========================================
// A. ENDPOINT PUBLIK
// ==========================================

export async function fetchCategories() {
  const res = await api.get('/categories');
  return normalizeArrayResponse(res);
}

export async function fetchPublicFaskes(params = {}, options = {}) {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.category_id) query.append('category_id', params.category_id);

  const queryString = query.toString();
  const url = queryString ? `/faskes?${queryString}` : '/faskes';
  const res = await api.get(url, { signal: options.signal });
  return normalizeArrayResponse(res);
}

export async function fetchPublicFaskesDetail(id) {
  const res = await api.get(`/faskes/${id}`);
  return res.data?.data || res.data;
}

export async function fetchPublicRoadReports() {
  const res = await api.get('/road-reports');
  return normalizeArrayResponse(res);
}

export async function fetchMyRoadReports() {
  const res = await api.get('/road-reports/my');
  return normalizeArrayResponse(res);
}

export async function submitRoadReport(formData) {
  const res = await api.post('/road-reports', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

// ==========================================
// B. ENDPOINT ADMIN AUTH
// ==========================================

export async function adminLogin(email, password) {
  const res = await api.post('/admin/login', { email, password });
  if (res.data.token) {
    localStorage.setItem('admin_token', res.data.token);
    if (res.data.user) {
      localStorage.setItem('admin_user', JSON.stringify(res.data.user));
    }
  }
  return res.data;
}

export async function adminLogout() {
  try {
    await api.post('/admin/logout');
  } catch (err) {
    console.warn('Logout API warning:', err);
  } finally {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
  }
}

// ==========================================
// C. ENDPOINT ADMIN PROTECTED
// ==========================================

export async function fetchAdminFaskes() {
  const res = await api.get('/admin/faskes');
  return normalizeArrayResponse(res);
}

export async function fetchAdminCategories() {
  const res = await api.get('/admin/categories');
  return normalizeArrayResponse(res);
}

export async function createAdminCategory(payload) {
  const res = await api.post('/admin/categories', payload);
  return res.data?.data || res.data;
}

export async function updateAdminCategory(id, payload) {
  const res = await api.put(`/admin/categories/${id}`, payload);
  return res.data?.data || res.data;
}

export async function deleteAdminCategory(id) {
  const res = await api.delete(`/admin/categories/${id}`);
  return res.data;
}

export async function createAdminFaskes(formData) {
  const res = await api.post('/admin/faskes', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data || res.data;
}

export async function updateAdminFaskes(id, formData) {
  if (formData instanceof FormData && !formData.has('_method')) {
    formData.append('_method', 'PUT');
  }
  const res = await api.post(`/admin/faskes/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data || res.data;
}

export async function deleteAdminFaskes(id) {
  const res = await api.delete(`/admin/faskes/${id}`);
  return res.data;
}

export async function changeAdminPassword({
  current_password,
  new_password,
  new_password_confirmation,
}) {
  const res = await api.patch('/admin/password', {
    current_password,
    new_password,
    new_password_confirmation,
  });
  return res.data;
}

export async function fetchAdminStats() {
  const res = await api.get('/admin/stats');
  return res.data?.data || res.data;
}

export async function fetchAdminRoadReports(status = '', page = 1) {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (page && page > 1) params.append('page', String(page));
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await api.get(`/admin/road-reports${query}`);
  return {
    items: normalizeArrayResponse(res),
    meta: res.data?.meta || null,
  };
}

export async function updateAdminRoadReportStatus(id, { status, admin_note }) {
  const res = await api.patch(`/admin/road-reports/${id}/status`, {
    status,
    admin_note,
  });
  return res.data?.data || res.data;
}

export async function deleteAdminRoadReport(id) {
  const res = await api.delete(`/admin/road-reports/${id}`);
  return res.data;
}

export async function fetchBlockedDevices() {
  const res = await api.get('/admin/blocked-devices');
  return normalizeArrayResponse(res);
}

export async function blockDevice(deviceId, reason = '') {
  const res = await api.post('/admin/blocked-devices', {
    device_id: deviceId,
    reason,
  });
  return res.data;
}

export async function unblockDevice(deviceId) {
  const res = await api.delete(`/admin/blocked-devices/${encodeURIComponent(deviceId)}`);
  return res.data;
}

export default api;
