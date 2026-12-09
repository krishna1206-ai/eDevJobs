import { Platform } from 'react-native';

// Royal blue theme. `brand` is the bright accent (logo, highlights on dark backgrounds);
// `primary` is a deeper blue for buttons and links so white text on it stays readable.
export const colors = {
  brand: '#3B82F6',
  primary: '#2563EB',
  primaryPressed: '#1D4ED8',
  dark: '#0F172A',
  text: '#0F172A',
  text2: '#334155',
  muted: '#64748B',
  placeholder: '#94A3B8',
  bg: '#F5F7FB',
  card: '#FFFFFF',
  soft: '#F1F5F9',
  border: '#CBD5E1',
  borderLight: '#E2E8F0',
  tint: '#DBEAFE',
  tintText: '#1E40AF',
  tintStrong: '#BFDBFE',
  onDarkMuted: '#CBD5E1',
  success: '#15803D',
  successBg: '#DCFCE7',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  info: '#0369A1',
  infoBg: '#E0F2FE',
  warn: '#A16207',
  warnBg: '#FEF9C3',
  purple: '#6D28D9',
  purpleBg: '#EDE9FE',
};

// The website uses Avenir Next; it ships with iOS. Android falls back to the system font.
export const font = Platform.select({ ios: 'Avenir Next', default: undefined });

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
