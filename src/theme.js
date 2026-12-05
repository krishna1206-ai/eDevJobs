import { Platform } from 'react-native';

// Colors taken from the eDev website (brand orange #F1592A, dark #2C251F).
// `primary` is a slightly deeper orange so white button text stays readable.
export const colors = {
  brand: '#F1592A',
  primary: '#C9461A',
  primaryPressed: '#A63A14',
  dark: '#2C251F',
  text: '#2C251F',
  text2: '#4F4F4F',
  muted: '#5F5752',
  placeholder: '#8C847E',
  bg: '#F7F5F3',
  card: '#FFFFFF',
  soft: '#F4F1EE',
  border: '#E0DAD5',
  borderLight: '#ECE7E3',
  tint: '#FDEDE6',
  tintText: '#A63A14',
  success: '#1C7A4A',
  successBg: '#E3F5EB',
  danger: '#B42318',
  dangerBg: '#FDECEA',
  info: '#1F5FAD',
  infoBg: '#E6F0FB',
  warn: '#8A5A00',
  warnBg: '#FFF4DB',
};

// The website uses Avenir Next; it ships with iOS. Android falls back to the system font.
export const font = Platform.select({ ios: 'Avenir Next', default: undefined });

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
