import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('manager_hr_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const method = (config.method || 'get').toLowerCase();
  const isMutation = ['post', 'put', 'patch', 'delete'].includes(method);
  const skipNotice = String(config.url || '').includes('/notifications');
  if (isMutation && !skipNotice && typeof window !== 'undefined') {
    config.metadata = { ...(config.metadata || {}), actionNoticeId: `${Date.now()}-${Math.random()}` };
    window.dispatchEvent(new CustomEvent('managerhr:action', {
      detail: { id: config.metadata.actionNoticeId, status: 'loading' }
    }));
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.config?.metadata?.actionNoticeId && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('managerhr:action', {
        detail: { id: response.config.metadata.actionNoticeId, status: 'success' }
      }));
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('manager_hr_token');
      localStorage.removeItem('manager_hr_user');
    }
    if (error.config?.metadata?.actionNoticeId && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('managerhr:action', {
        detail: {
          id: error.config.metadata.actionNoticeId,
          status: 'error',
          message: error.response?.data?.message || error.message
        }
      }));
    }
    return Promise.reject(error);
  }
);
