import { Platform } from 'react-native';

const DEV_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL = `http://${DEV_HOST}:5000/api`;
export const SOCKET_URL = `http://${DEV_HOST}:5000`;

export const COLORS = {
  primary: '#01377D',
  primaryDark: '#012A61',
  primaryLight: 'rgba(1, 55, 125, 0.08)',
  secondary: '#009DD1',
  cyan: '#97E7F5',
  accentGreen: '#7ED348',
  success: '#26B170',
  successLight: 'rgba(38, 177, 112, 0.12)',
  background: '#F7FAFC',
  backgroundAlt: '#F5F8FB',
  white: '#FFFFFF',
  card: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E6EEF5',
  borderLight: '#EEF4F8',
  error: '#DC4C4C',
  errorLight: '#FEF2F2',
  shadow: 'rgba(1, 55, 125, 0.08)',
  headerBg: '#01377D',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F8FB',
  tabActive: '#01377D',
  tabInactive: '#9CA3AF',
  groupBadge: '#01377D',
  groupBadgeBg: 'rgba(1, 55, 125, 0.08)',
  authorName: '#1F2937',
  searchBg: '#FFFFFF',
  statBlueBg: 'rgba(0, 157, 209, 0.1)',
  statGreenBg: 'rgba(38, 177, 112, 0.12)',
  statPurpleBg: 'rgba(151, 231, 245, 0.35)',
  purple: '#009DD1',
  emerald: '#26B170',
  focusRing: 'rgba(0, 157, 209, 0.25)',
};

export const FONT_FAMILY = Platform.select({
  web: 'Inter, Poppins, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  default: undefined,
});

export const TYPOGRAPHY = {
  h1: { fontSize: 30, fontWeight: '700', color: COLORS.text, fontFamily: FONT_FAMILY },
  h2: { fontSize: 22, fontWeight: '600', color: COLORS.text, fontFamily: FONT_FAMILY },
  h3: { fontSize: 18, fontWeight: '600', color: COLORS.text, fontFamily: FONT_FAMILY },
  body: { fontSize: 16, fontWeight: '400', color: COLORS.text, fontFamily: FONT_FAMILY },
  bodySm: { fontSize: 15, fontWeight: '400', color: COLORS.text, fontFamily: FONT_FAMILY },
  caption: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },
};

export const POST_TYPES = [
  { value: 'question', label: 'שאלה' },
  { value: 'summary', label: 'סיכום' },
  { value: 'exam_prep', label: 'הכנה למבחן' },
];

export const GROUP_STATUS = [
  { value: '', label: 'הכל' },
  { value: 'public', label: 'ציבורית' },
  { value: 'private', label: 'פרטית' },
];

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 20,
  card: 20,
  pill: 999,
  full: 999,
};

export const SHADOW = {
  card: {
    shadowColor: '#01377D',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 30,
    elevation: 4,
  },
  cardHover: {
    shadowColor: '#01377D',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 36,
    elevation: 8,
  },
  search: {
    shadowColor: '#01377D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  button: {
    shadowColor: '#01377D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 3,
  },
  focus: {
    shadowColor: '#009DD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
  },
};

export const CARD = {
  backgroundColor: COLORS.card,
  borderRadius: RADIUS.card,
  borderWidth: 1,
  borderColor: COLORS.border,
  padding: SPACING.lg,
  ...SHADOW.card,
};

export const webTransition = (extra = {}) =>
  Platform.OS === 'web'
    ? { transitionProperty: 'all', transitionDuration: '200ms', transitionTimingFunction: 'ease-in-out', ...extra }
    : {};
