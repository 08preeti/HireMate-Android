
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'hiremate_auth_token';

export async function saveAuthToken(
  token: string,
): Promise<void> {
  if (!token || !token.trim()) {
    throw new Error('Cannot save an empty authentication token.');
  }

  const cleanToken = token.trim();

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      throw new Error('Browser storage is unavailable.');
    }

    window.localStorage.setItem(
      AUTH_TOKEN_KEY,
      cleanToken,
    );
    return;
  }

  await SecureStore.setItemAsync(
    AUTH_TOKEN_KEY,
    cleanToken,
  );
}

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  }

  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function removeAuthToken(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return;
  }

  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

export async function hasAuthToken(): Promise<boolean> {
  const token = await getAuthToken();
  return Boolean(token);
}
