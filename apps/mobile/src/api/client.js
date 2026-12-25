import { Platform } from 'react-native';
import Constants from 'expo-constants';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

function resolveApiBase() {
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api/v1';
  }
  // Automatically uses the Metro bundler's LAN IP when running on a physical device
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (metroHost) {
    return `http://${metroHost}:5000/api/v1`;
  }
  return process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
}

const API_BASE = resolveApiBase();
const ACCESS_KEY = 'sm_access_token';
const REFRESH_KEY = 'sm_refresh_token';

const storage = {
  async getItem(key) {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    }
    return SecureStore.getItemAsync(key);
  },
  async setItem(key, value) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
      return;
    }
    return SecureStore.setItemAsync(key, value);
  },
  async deleteItem(key) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.removeItem(key);
      return;
    }
    return SecureStore.deleteItemAsync(key);
  },
};

export async function saveTokens(accessToken, refreshToken) {
  if (accessToken) await storage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) await storage.setItem(REFRESH_KEY, refreshToken);
}

export async function clearTokens() {
  await storage.deleteItem(ACCESS_KEY);
  await storage.deleteItem(REFRESH_KEY);
}

export async function getStoredTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    storage.getItem(ACCESS_KEY),
    storage.getItem(REFRESH_KEY),
  ]);
  return { accessToken, refreshToken };
}

export const mobileApi = axios.create({
  baseURL: API_BASE,
  headers: {
    'x-client-type': 'mobile',
  },
});

mobileApi.interceptors.request.use(async (config) => {
  const token = await storage.getItem(ACCESS_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

mobileApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh')
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = await storage.getItem(REFRESH_KEY);
            if (!refreshToken) throw new Error('No refresh token');

            const res = await axios.post(
              `${API_BASE}/auth/refresh`,
              { refreshToken },
              { headers: { 'x-client-type': 'mobile' } }
            );
            await saveTokens(res.data.accessToken, res.data.refreshToken);
            return res.data.accessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const newAccess = await refreshPromise;
        original.headers.Authorization = `Bearer ${newAccess}`;
        return mobileApi(original);
      } catch (err) {
        await clearTokens();
        return Promise.reject(err);
      }
    }
    return Promise.reject(error);
  }
);