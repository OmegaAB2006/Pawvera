import { Platform } from 'react-native';

export const pawveraTheme = {
  brandName: 'PAWVERA',
  tagline: 'Care, rescue, and nourishment for beings who cannot speak.',
  colors: {
    primary: '#E86A24',
    primarySoft: '#FFF0E6',
    primaryDark: '#2A1810',
    cream: '#FAF6F2',
    surface: '#FFFFFF',
    surfaceSubtle: '#F4ECE4',
    text: '#1C1410',
    textSecondary: '#6A5B52',
    textMuted: '#96867C',
    border: '#EADDD2',
    success: '#1E7E5A',
    successSoft: '#E7F5EF',
    warning: '#C96A00',
    warningSoft: '#FFF3E0',
    danger: '#C62828',
    dangerSoft: '#FDECEC',
  },
  radius: {
    sm: 10,
    md: 16,
    lg: 22,
    xl: 28,
    pill: 999,
  },
  spacing: {
    xs: 6,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 28,
  },
  shadow: Platform.select({
    ios: {
      shadowColor: '#2A1810',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.07,
      shadowRadius: 18,
    },
    android: {
      elevation: 3,
    },
    default: {
      boxShadow: '0 8px 24px rgba(42, 24, 16, 0.07)',
    },
  }),
  media: {
    heroCat:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1400&q=85',
    rescueDog:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1200&q=80',
    foodBowl:
      'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=1200&q=80',
    shelterCare:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80',
  },
} as const;
