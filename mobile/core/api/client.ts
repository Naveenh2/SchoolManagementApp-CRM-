import axios, { AxiosError } from 'axios';
import Constants from 'expo-constants';
import { ENV } from '@core/config/env';
import { getToken } from '@core/services/storage.service';

// Enable debug logs only in development
const __DEV__ = process.env.NODE_ENV !== 'production';

const resolveBaseUrl = (): string => {
  const configuredBaseUrl = ENV.BASE_URL;

  // In Expo Go / dev, use Metro host IP so physical devices can reach backend.
  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const host = hostUri.split(':')[0];
  if (host) {
    return `http://${host}:3000/api`;
  }

  return configuredBaseUrl;
};

const client = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: ENV.REQUEST_TIMEOUT || 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// Request Interceptor (handles auth globally)
client.interceptors.request.use(
  async (config) => {
    try {
      const token = await getToken();
      console.log('[API DEBUG] Token fetched:', !!token ? 'YES' : 'NO');
            console.log("🌐 FULL URL:", config.baseURL + config.url); // ✅ CORRECT PLACE

      if (token) {
        console.log('[API DEBUG] URL:', config.url);
        console.log('[API DEBUG] Token preview:', token.substring(0, 20) + '...');
      }

      // Always attach client key
      config.headers['x-client-key'] = ENV.CLIENT_KEY;

      // Attach JWT token if available
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }

    } catch (_err) {
      console.error('[Auth] Failed to attach token:', _err);
      
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Error response interceptor for debugging
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (__DEV__ && error.response) {
      console.error('[API Error]', error.response.status, error.response.data);
      
    }
    return Promise.reject(error);
  }
);

export default client;
