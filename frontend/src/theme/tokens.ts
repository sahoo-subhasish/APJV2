export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceMuted: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryText: string;
  accent: string;
  accentBg: string;
  heroLeft: string;
  heroRight: string;
  skeletonBase: string;
  skeletonHighlight: string;
  overlay: string;
  tabBarBackground: string;
  tabBarActive: string;
  tabBarInactive: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  statusBarStyle: 'dark-content' | 'light-content';
}

export const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  background: '#FFFFFF',
  surface: '#F7F7F8',
  surfaceMuted: '#EFEFF1',
  card: '#FFFFFF',
  text: '#000000',
  textSecondary: '#404040',
  textMuted: '#6B6B70',
  border: '#E2E6EC',
  borderStrong: '#255F94',
  primary: '#255F94',
  primaryText: '#FFFFFF',
  accent: '#D9822B',
  accentBg: '#FEF3E6',
  heroLeft: '#F6B95E',
  heroRight: '#255F94',
  skeletonBase: '#ECEFF4',
  skeletonHighlight: '#F6F8FB',
  overlay: 'rgba(10, 22, 36, 0.58)',
  tabBarBackground: '#FFFFFF',
  tabBarActive: '#255F94',
  tabBarInactive: '#6E7784',
  success: '#0E7A43',
  successBg: '#E7F6EE',
  warning: '#9A5B00',
  warningBg: '#FFF4E0',
  error: '#C62828',
  errorBg: '#FDECEC',
  info: '#1D4ED8',
  infoBg: '#EAF1FE',
  statusBarStyle: 'dark-content',
};

export const ADMIN_LIGHT_PALETTE: ThemePalette = {
  ...LIGHT_PALETTE,
  border: '#ECE4DE',
  borderStrong: '#A9562A',
  primary: '#A9562A',
  primaryText: '#FFFFFF',
  accent: '#255F94',
  accentBg: '#EBF2F8',
  tabBarActive: '#A9562A',
};

export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  background: '#000000',
  surface: '#0D0D0F',
  surfaceMuted: '#161619',
  card: '#0A0A0A',
  text: '#FFFFFF',
  textSecondary: '#D4D4D8',
  textMuted: '#9A9AA2',
  border: '#262C36',
  borderStrong: '#3B82C4',
  primary: '#3B82C4',
  primaryText: '#FFFFFF',
  accent: '#F6B95E',
  accentBg: '#332211',
  heroLeft: '#4B301E',
  heroRight: '#163557',
  skeletonBase: '#161B22',
  skeletonHighlight: '#222A35',
  overlay: 'rgba(0, 0, 0, 0.80)',
  tabBarBackground: '#0A0D12',
  tabBarActive: '#60A5FA',
  tabBarInactive: '#8A94A3',
  success: '#4ADE80',
  successBg: '#0B2B1A',
  warning: '#FBBF24',
  warningBg: '#2B2006',
  error: '#F87171',
  errorBg: '#2D1010',
  info: '#60A5FA',
  infoBg: '#0D1E38',
  statusBarStyle: 'light-content',
};

export const ADMIN_DARK_PALETTE: ThemePalette = {
  ...DARK_PALETTE,
  border: '#302824',
  borderStrong: '#C87243',
  primary: '#C87243',
  primaryText: '#FFFFFF',
  accent: '#60A5FA',
  accentBg: '#0E1F33',
  tabBarActive: '#E39A70',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  subtitle: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 21, fontWeight: '500' as const },
  bodySemiBold: { fontSize: 15, lineHeight: 21, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  captionMedium: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  small: { fontSize: 11, lineHeight: 15, fontWeight: '500' as const },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 0.7 },
} as const;
