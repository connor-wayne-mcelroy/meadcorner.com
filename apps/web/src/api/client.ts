import { getAuth } from 'firebase/auth';
import axios from 'axios';
export { queryClient } from './queryClient';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const auth = getAuth();
  const currentUser = auth.currentUser;

  if (currentUser) {
    const token = await currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';

    if (status === 401 || status === 403) {
      if (!window.location.pathname.startsWith('/signin')) {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.assign(`/signin?redirect=${redirect}`);
      }
    } else if (!error.response || status >= 500) {
      console.error('API Error:', error);
    }

    return Promise.reject(new Error(message));
  }
);
