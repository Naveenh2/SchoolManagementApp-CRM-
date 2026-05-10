import Constants from 'expo-constants';
import { ENV } from '@core/config/env';

/**
* Resolve the API base URL.
* In Expo Go / dev, uses Metro host IP so physical devices can reach the backend.
* Falls back to the configured ENV.BASE_URL otherwise.
*/
export function resolveBaseUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const host = hostUri.split(':')[0];
  if (host) {
    return `http://${host}:3000/api`;
  }
  return ENV.BASE_URL;
}
 