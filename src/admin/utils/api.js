import axios from 'axios';

// Base API configuration
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Attach JWT bearer token from localStorage
api.interceptors.request.use(
  (config) => {
    const adminToken = localStorage.getItem('admin_token') || localStorage.getItem('token');
    if (adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle errors gracefully without abrupt forced logout
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      // Only redirect if explicitly instructed with hard invalidation, preserving session during operations
      if (status === 401 && data?.code === 'TOKEN_REVOKED') {
        const isAuthRoute = window.location.pathname.includes('/admin/login');
        if (!isAuthRoute && window.location.pathname.startsWith('/admin')) {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
          window.location.href = '/admin/login?session=expired';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
