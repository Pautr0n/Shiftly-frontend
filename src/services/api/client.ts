import axios, { type AxiosError } from 'axios';
import toast from 'react-hot-toast';
import type { TokenResponse } from '@/types/api.types';
import {
  getAccessToken,
  getRefreshToken,
  isSessionValid,
  clearTokens,
  saveTokens,
  getStoragePreference,
} from './authStorage';
import { createApiError } from './errors';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const isAuthEndpoint =
      config.url?.includes('/auth/login') || config.url?.includes('/auth/refresh');
    if (!isAuthEndpoint) {
      if (!isSessionValid()) {
        clearTokens();
        if (window.location.pathname !== '/auth/login') {
          toast.error('Your session has expired. Please log in again.');
          setTimeout(() => { window.location.href = '/auth/login'; }, 500);
        }
        return Promise.reject(new Error('Session expired or invalid'));
      }
    }
    const token = getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
const failedQueue: Array<(token: string) => void> = [];

function processQueue(token: string): void {
  failedQueue.forEach((prom) => prom(token));
  failedQueue.length = 0;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as { _retry?: boolean; headers: { Authorization?: string } };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            api(originalRequest).then(resolve).catch(reject);
          });
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
          clearTokens();
          toast.error('Your session has expired. Please log in again.');
          setTimeout(() => { window.location.href = '/auth/login'; }, 500);
          return Promise.reject(createApiError(error));
        }
        const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
        const response = await axios.post<TokenResponse>(
          `${baseURL}/auth/refresh`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );
        const { accessToken } = response.data;
        const rememberMe = getStoragePreference();
        saveTokens(response.data, rememberMe);
        api.defaults.headers.Authorization = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        processQueue(accessToken);
        isRefreshing = false;
        return api(originalRequest);
      } catch (refreshError) {
        clearTokens();
        toast.error('Your session has expired. Please log in again.');
        setTimeout(() => { window.location.href = '/auth/login'; }, 500);
        isRefreshing = false;
        failedQueue.length = 0;
        return Promise.reject(createApiError(refreshError as AxiosError));
      }
    }

    if (error.response?.status === 403) {
      const apiErr = createApiError(error);
      apiErr.message = 'Access denied. You do not have permission to perform this action.';
      return Promise.reject(apiErr);
    }
    if (error.response?.status === 409) {
      const apiErr = createApiError(error);
      const data = error.response?.data as { message?: string } | undefined;
      apiErr.message = data?.message ?? 'Operation conflicts with existing data.';
      return Promise.reject(apiErr);
    }
    return Promise.reject(createApiError(error));
  }
);
