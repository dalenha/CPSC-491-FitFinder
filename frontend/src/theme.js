// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: theme.js

// App-wide color palette
export const colors = {
  bg: '#FAFAF9',
  surface: '#FFFFFF',
  surfaceAlt: '#F5F5F4',
  border: '#E7E5E4',
  text: '#1C1917',
  textMuted: '#78716C',
  textLight: '#A8A29E',
  primary: '#1C1917',
  accent: '#D97757',
  accentSoft: '#FEF3C7',
  success: '#10B981',
  danger: '#EF4444',
  like: '#10B981',
  dislike: '#EF4444',
};

// Spacing scale in pixels
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// Border radius scale
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

// Base font style presets
export const fonts = {
  heading: { fontWeight: '700', color: colors.text },
  body: { fontWeight: '400', color: colors.text },
  muted: { color: colors.textMuted },
};
