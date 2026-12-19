
import { Platform } from 'react-native';

export const Colors = {
  light: {
    primary: '#006491',
    primaryDark: '#004F73',
    primaryLight: '#E8F4F8',

    background: '#F9FAFB',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E8F4F8',

    surface: '#FFFFFF',
    surfaceSecondary: '#F3F4F6',

    text: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',

    border: '#E5E7EB',

    success: '#10B981',
    successLight: '#ECFDF5',

    warning: '#F59E0B',
    warningLight: '#FFFBEB',

    danger: '#E8002A',
    dangerLight: '#FEF2F2',

    navy: '#0B1426',
    white: '#FFFFFF',
    black: '#000000',
  },

  dark: {
    primary: '#38A5D0',
    primaryDark: '#006491',
    primaryLight: '#142F3D',

    background: '#070D1A',
    backgroundElement: '#14213B',
    backgroundSelected: '#142F3D',

    surface: '#0B1426',
    surfaceSecondary: '#14213B',

    text: '#F9FAFB',
    textSecondary: '#B0B4BA',
    textMuted: '#9CA3AF',

    border: '#263449',

    success: '#10B981',
    successLight: '#064E3B',

    warning: '#F59E0B',
    warningLight: '#78350F',

    danger: '#EF4444',
    dangerLight: '#450A0A',

    navy: '#070D1A',
    white: '#FFFFFF',
    black: '#000000',
  },
} as const;

export type ThemeMode = keyof typeof Colors;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    rounded: 'System',
    mono: 'Courier',
  },
  android: {
    sans: 'sans-serif',
    serif: 'serif',
    rounded: 'sans-serif-rounded',
    mono: 'monospace',
  },
  default: {
    sans: 'sans-serif',
    serif: 'serif',
    rounded: 'sans-serif',
    mono: 'monospace',
  },
});

export const Typography = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const FontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 40,
  nine: 48,
  ten: 64,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 24,
  full: 999,
} as const;

export const Shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  lift: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;
