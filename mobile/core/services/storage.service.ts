import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@core/constants/storageKeys';
import { User } from '@features/auth/types/auth.types';

export async function setToken(token: string) {
  await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
}

export async function setUser(user: User) {
  await AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
}

export async function getUser(): Promise<User | null> {
  const userData = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_USER);
  return userData ? JSON.parse(userData) : null;
}

export async function clearAuth() {
  await AsyncStorage.multiRemove([STORAGE_KEYS.AUTH_TOKEN, STORAGE_KEYS.AUTH_USER]);
}
