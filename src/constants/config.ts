
/**
 * HireMate Android - Application Configuration
 *
 * Backend configuration for Android emulator,
 * physical Android devices and production.
 */

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE_URL = (
  configuredApiUrl || 'http://10.0.2.2:5000'
).replace(/\/+$/, '');

export const API_PREFIX = '/api';

export const API_TIMEOUT_MS = 45_000;

export const API_CONFIG = {
  baseURL: API_BASE_URL,
  prefix: API_PREFIX,
  timeout: API_TIMEOUT_MS,
} as const;

export const APP_CONFIG = {
  name: 'HireMate',
  version: '1.0.0',
  scheme: 'hiremate',
} as const;

export const IS_DEVELOPMENT = __DEV__;

export const API_ENDPOINTS = {
  auth: {
    me: '/auth/me',
  },
} as const;
