import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { forceLogout } from "./session";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Endpoints whose 401 means "wrong credentials / OTP", not "session expired".
// They must never trigger a token refresh or a forced logout.
const AUTH_ENDPOINTS = [
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/auth/logout",
];
const isAuthEndpoint = (url = "") => AUTH_ENDPOINTS.some((p) => url.includes(p));

// One refresh at a time; requests that 401 meanwhile wait for its outcome.
let refreshPromise: Promise<void> | null = null;

const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;

    if (!config || status !== 401 || isAuthEndpoint(config.url)) {
      return Promise.reject(error);
    }

    // Already refreshed once for this request and it is still rejected —
    // the session is not valid any more.
    if (config._retry) {
      forceLogout("expired");
      return Promise.reject(error);
    }

    config._retry = true;
    try {
      await refreshSession();
    } catch (refreshError) {
      // Refresh token expired / revoked → log out everywhere.
      forceLogout("expired");
      return Promise.reject(refreshError);
    }
    return axiosInstance(config);
  },
);

export default axiosInstance;
