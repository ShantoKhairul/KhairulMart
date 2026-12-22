import axios from 'axios';

// One shared Axios instance. Every API call in the app goes through it,
// so the base URL and the token logic live in exactly one place.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

// REQUEST interceptor: runs before every request and adds the JWT if we have one.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// RESPONSE interceptor: if the backend says 401 (token expired or invalid) on a
// normal request, clear the stale session and send the user to the login page.
// We skip /auth/* calls: a wrong password on login is also a 401 and must NOT redirect.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;