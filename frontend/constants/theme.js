import { Platform } from 'react-native';

const DEV_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL = `http://${DEV_HOST}:5000/api`;
export const SOCKET_URL = `http://${DEV_HOST}:5000`;

export const COLORS = {
  primary: '#1877F2',
  primaryDark: '#0D47A1',
  royalBlue: '#1A237E',
  purple: '#7C3AED',
  emerald: '#059669',
  accentOrange: '#F97316',
  background: '#EEF2FF',
  backgroundAlt: '#F8FAFC',
  white: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  error: '#E11D48',
  success: '#10B981',
  shadow: 'rgba(15, 23, 42, 0.12)',
  card: '#FFFFFF',
  headerBg: '#FFFFFF',
  tabActive: '#1877F2',
  tabInactive: '#94A3B8',
  groupBadge: '#7C3AED',
  groupBadgeBg: '#EDE9FE',
  authorName: '#1A237E',
  searchBg: '#F1F5F9',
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
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 24,
  full: 999,
};

export const SHADOW = {
  card: {
    shadowColor: '#1A237E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  cardHover: {
    shadowColor: '#1877F2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  search: {
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  button: {
    shadowColor: '#1877F2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
};
