import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api.js';

export const useAdminAuth = () => {
  const [admin, setAdmin] = useState(() => {
    try {
      const stored = localStorage.getItem('admin_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('admin_token') || null;
  });

  const [isLoading, setIsLoading] = useState(true);

  // Verify stored session on mount
  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem('admin_token');
      const storedUser = localStorage.getItem('admin_user');

      if (!storedToken || !storedUser) {
        setAdmin(null);
        setToken(null);
        setIsLoading(false);
        return;
      }

      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.role !== 'admin') {
          logout();
          setIsLoading(false);
          return;
        }

        // Verify token with backend /api/auth/profile
        const response = await api.get('/auth/profile');
        if (response.data?.success && response.data?.user) {
          const verifiedUser = response.data.user;
          if (verifiedUser.role === 'admin') {
            setAdmin(verifiedUser);
            localStorage.setItem('admin_user', JSON.stringify(verifiedUser));
          } else {
            logout();
          }
        }
      } catch (err) {
        // If offline or network issue, maintain existing valid admin session if available
        console.warn('Admin token verification note:', err?.message || err);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  // Admin Login Action
  const login = async (email, password, rememberMe = true) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Login failed.');
      }

      const { user, token: authToken } = response.data;

      // Strict security check: Ensure authenticated role is 'admin'
      if (user.role !== 'admin') {
        throw new Error('Access denied. Administrator privileges are required to access this dashboard.');
      }

      setAdmin(user);
      setToken(authToken);

      if (rememberMe) {
        localStorage.setItem('admin_token', authToken);
        localStorage.setItem('admin_user', JSON.stringify(user));
      } else {
        sessionStorage.setItem('admin_token', authToken);
        sessionStorage.setItem('admin_user', JSON.stringify(user));
        localStorage.setItem('admin_token', authToken);
        localStorage.setItem('admin_user', JSON.stringify(user));
      }

      return { success: true, user, token: authToken };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to authenticate with admin credentials.';
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  // Admin Logout Action
  const logout = useCallback(() => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('admin_user');
    setAdmin(null);
    setToken(null);
  }, []);

  const isAuthenticated = Boolean(token && admin && admin.role === 'admin');

  return {
    admin,
    token,
    isAuthenticated,
    isLoading,
    login,
    logout,
  };
};

export default useAdminAuth;
