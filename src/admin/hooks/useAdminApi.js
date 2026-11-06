import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api.js';

export const useAdminApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(async (method, url, data = null, options = {}) => {
    setLoading(true);
    setError(null);

    const {
      showSuccessToast = false,
      successMessage = 'Operation completed successfully.',
      showErrorToast = true,
      customHeaders = {},
    } = options;

    try {
      const response = await api({
        method,
        url,
        data,
        headers: customHeaders,
      });

      if (showSuccessToast) {
        toast.success(response.data?.message || successMessage);
      }

      return {
        success: true,
        data: response.data?.data || response.data,
        meta: response.data?.meta || null,
        fullResponse: response.data,
      };
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        'An unexpected server error occurred.';

      setError(errorMessage);

      if (showErrorToast) {
        toast.error(errorMessage);
      }

      return {
        success: false,
        error: errorMessage,
        status: err.response?.status,
        errors: err.response?.data?.errors || null,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const get = useCallback((url, options) => request('get', url, null, options), [request]);
  const post = useCallback((url, data, options) => request('post', url, data, options), [request]);
  const put = useCallback((url, data, options) => request('put', url, data, options), [request]);
  const del = useCallback((url, options) => request('delete', url, null, options), [request]);

  return {
    loading,
    error,
    request,
    get,
    post,
    put,
    delete: del,
  };
};

export default useAdminApi;
