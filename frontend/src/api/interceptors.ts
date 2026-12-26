import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { authStore } from '../store/authStore';
import type { ApiErrorShape, ApiResponse } from '../types/api';
import type { RefreshTokenResponse } from '../types/models';
import { apiClient, refreshClient } from './axiosInstance';
import { API_ENDPOINTS } from './endpoints';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_EXEMPT_PATHS = [
  API_ENDPOINTS.student.login,
  API_ENDPOINTS.admin.login,
  API_ENDPOINTS.student.refreshToken,
  API_ENDPOINTS.admin.refreshToken,
];

let refreshPromise: Promise<string> | null = null;
let interceptorsInstalled = false;

function isAuthExempt(url?: string): boolean {
  if (!url) return false;
  return AUTH_EXEMPT_PATHS.some((path) => url.includes(path));
}

function normalizeAxiosError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<Partial<ApiResponse<null>> & { errors?: unknown[] }>;
    const isNetworkError = !axiosErr.response;
    const statusCode = axiosErr.response?.status ?? 0;
    const message = isNetworkError
      ? 'Network unavailable. Please check your connection.'
      : axiosErr.response?.data?.message || axiosErr.message || 'Request failed';
    return {
      statusCode,
      message,
      errors: Array.isArray(axiosErr.response?.data?.errors)
        ? axiosErr.response!.data!.errors
        : [],
      isNetworkError,
      isUnauthorized: statusCode === 401,
    };
  }

  return {
    statusCode: 0,
    message: error instanceof Error ? error.message : 'Unexpected error occurred',
    errors: [],
    isNetworkError: false,
    isUnauthorized: false,
  };
}

async function performTokenRefresh(): Promise<string> {
  const role = authStore.getRole();
  const refreshToken = authStore.getRefreshToken();

  if (!role || !refreshToken) {
    await authStore.clearSession({ triggerRedirect: true });
    throw new Error('Session expired. Please sign in again.');
  }

  const refreshEndpoint =
    role === 'admin' ? API_ENDPOINTS.admin.refreshToken : API_ENDPOINTS.student.refreshToken;

  const response: AxiosResponse<ApiResponse<RefreshTokenResponse>> = await refreshClient.post(
    refreshEndpoint,
    { refreshToken }
  );

  const tokens = response.data?.data;
  if (!tokens?.accessToken || !tokens?.refreshToken) {
    await authStore.clearSession({ triggerRedirect: true });
    throw new Error('Unable to refresh session. Please sign in again.');
  }

  await authStore.updateTokens(tokens.accessToken, tokens.refreshToken);
  return tokens.accessToken;
}

export function installApiInterceptors(): void {
  if (interceptorsInstalled) return;
  interceptorsInstalled = true;

  apiClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if (!isAuthExempt(config.url)) {
        const token = authStore.getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
      return config;
    },
    (error) => Promise.reject(normalizeAxiosError(error))
  );

  apiClient.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (!axios.isAxiosError(error)) {
        return Promise.reject(normalizeAxiosError(error));
      }

      const originalRequest = error.config as RetryableRequestConfig | undefined;
      const status = error.response?.status;

      if (
        status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !isAuthExempt(originalRequest.url) &&
        authStore.getRefreshToken()
      ) {
        originalRequest._retry = true;

        try {
          if (!refreshPromise) {
            refreshPromise = performTokenRefresh().finally(() => {
              refreshPromise = null;
            });
          }

          const newAccessToken = await refreshPromise;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          await authStore.clearSession({ triggerRedirect: true });
          return Promise.reject(normalizeAxiosError(refreshError));
        }
      }

      return Promise.reject(normalizeAxiosError(error));
    }
  );
}
