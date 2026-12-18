import { useColorScheme } from 'react-native';

const light = {
  bg: '#F4F2EE',
  card: '#FFFFFF',
  sunk: '#EAE7E1',
  ink: '#1B1F1E',
  muted: '#65706C',
  line: '#DDD8D0',
  accent: '#0F6B5C',
  accentInk: '#FFFFFF',
  accentSoft: '#DDEFEA',
  plus: '#1F7A45',
  minus: '#B4372C',
  danger: '#B4372C',
};

const dark: typeof light = {
  bg: '#101413',
  card: '#1A201F',
  sunk: '#242B29',
  ink: '#ECEFEE',
  muted: '#9AA6A2',
  line: '#2E3734',
  accent: '#4FC2A9',
  accentInk: '#06201B',
  accentSoft: '#173A33',
  plus: '#5DCB8A',
  minus: '#F08174',
  danger: '#F08174',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = 14;
