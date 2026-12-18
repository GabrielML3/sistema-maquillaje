import axios from 'axios';

const RAW_API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/').trim();
const API_BASE_URL = RAW_API_URL.endsWith('/') ? RAW_API_URL : `${RAW_API_URL}/`;

const ACCESS_TOKEN_KEY = 'puntochic_access_token';
const REFRESH_TOKEN_KEY = 'puntochic_refresh_token';
const USER_STORAGE_KEY = 'puntochic_user';

export const AUTH_LOGOUT_EVENT = 'puntochic:auth-logout';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession({ access, refresh, user }) {
  if (access) localStorage.setItem(ACCESS_TOKEN_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

function notifyAuthLogout(reason = 'expired') {
  window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT, { detail: { reason } }));
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const isAuthPublicEndpoint = (url = '') =>
  url.includes('auth/login/') || url.includes('auth/refresh/');

api.interceptors.request.use((config) => {
  if (!isAuthPublicEndpoint(config.url)) {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const statusCode = error?.response?.status;

    if (
      statusCode === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthPublicEndpoint(originalRequest.url)
    ) {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearAuthSession();
        notifyAuthLogout('expired');
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}auth/refresh/`, { refresh: refreshToken })
            .then((res) => {
              setAuthSession(res.data);
              return res.data.access;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newAccessToken = await refreshPromise;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearAuthSession();
        notifyAuthLogout('expired');
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function extraerMensajeError(err, fallback = 'Ocurrió un error inesperado.') {
  const data = err?.response?.data;
  if (!data) {
    if (err?.code === 'ERR_NETWORK') {
      return 'No se pudo conectar con el servidor backend. Verifica que Django esté ejecutándose.';
    }
    return fallback;
  }
  if (typeof data === 'string') return data;
  if (data.error) return data.error;
  if (data.detail) return data.detail;

  const mensajes = [];
  for (const [campo, valor] of Object.entries(data)) {
    const texto = Array.isArray(valor) ? valor.join(' ') : String(valor);
    mensajes.push(campo === 'non_field_errors' ? texto : `${campo}: ${texto}`);
  }
  return mensajes.length > 0 ? mensajes.join(' | ') : fallback;
}

export default api;
