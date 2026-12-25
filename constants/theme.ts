import { Platform } from 'react-native';

/**
 * Rich botanical wedding palette derived from design.md (Forest Sage, Champagne Ivory,
 * Crisp White, Terracotta Dusty Rose). Every text/surface pair meets WCAG AA (>= 4.5:1).
 */
export const Colors = {
  // Rich Forest & Botanical Sage ramp
  heroBg: '#2C4C3B', // Deep Forest Sage focal cards (white text: 9.53:1)
  heroSubBg: '#395F4B', // Subtle inner surface on hero cards
  heroText: '#FFFFFF',
  heroTextMuted: '#E0EBE4', // >= 7.8:1 on #2C4C3B
  heroAccent: '#F4CFC7', // Warm blush highlight on dark forest (6.62:1)
  heroTrack: 'rgba(255, 255, 255, 0.24)',

  primary: '#3B644D', // Vibrant botanical sage for fills, bars, highlights
  primaryButton: '#3B644D', // Primary CTA with #FFFFFF text (6.74:1)
  primaryButtonPressed: '#2C4C3B',
  primaryDark: '#2C4C3B', // Active tab icon/label (9.53:1 on white, 7.88:1 on soft mint)
  primaryLight: '#E2ECE5', // Crisp soft sage pill/highlight
  primaryLightText: '#2C4C3B', // 7.88:1 on #E2ECE5

  // Warmer Terracotta Dusty Rose accent
  accent: '#C46E64', // Rich dusty rose for icons, hearts, key milestones
  accentSoft: '#FBECE9', // Warm blush surface tint
  accentText: '#94433A', // 5.85:1 on #FBECE9, 6.72:1 on #FFFFFF

  // Layered warm canvas & crisp surfaces
  background: '#F7F2EA', // Warm champagne ivory canvas
  surface: '#FFFFFF', // Pure white cards pop clearly against canvas
  surfaceMuted: '#EFEAE1', // Secondary neutral container
  textPrimary: '#1E2823', // Deep botanical charcoal (13.63:1 on ivory, 15.18:1 on white)
  textSecondary: '#4E5B54', // Rich muted sage-slate (6.39:1 on ivory, 7.12:1 on white)
  border: '#DDD7CC', // Visible soft divider
  borderStrong: '#B4BDB6', // Crisp input/chip/button boundary
  progressTrack: '#DCE2DC', // Distinct track on white/ivory surfaces
  disabledBg: '#E3E6E2',
  disabledText: '#58615C', // 5.1:1 on disabledBg

  // Richer semantic status pairs
  success: '#2E7D55',
  successBg: '#E1F2E8',
  successText: '#1A5B3D', // 6.93:1

  warning: '#C9821E',
  warningBg: '#FEF3D6',
  warningText: '#854D0E', // 6.20:1

  error: '#B53838',
  errorBg: '#FDE8E8',
  errorText: '#992626', // 6.72:1

  info: '#2F6F9E',
  infoBg: '#E3EFF8',
  infoText: '#1D4E72', // 7.53:1

  // Chart category palette (cohesive botanical tones)
  chartPalette: ['#2C4C3B', '#C46E64', '#3B644D', '#C9821E', '#2F6F9E', '#7A6855'],
} as const;

export const Fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const Typography = {
  display: { fontFamily: Fonts.bold, fontSize: 32, lineHeight: 38, color: Colors.textPrimary },
  h1: { fontFamily: Fonts.bold, fontSize: 28, lineHeight: 34, color: Colors.textPrimary },
  h2: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 30, color: Colors.textPrimary },
  h3: { fontFamily: Fonts.semibold, fontSize: 20, lineHeight: 26, color: Colors.textPrimary },
  h4: { fontFamily: Fonts.semibold, fontSize: 17, lineHeight: 23, color: Colors.textPrimary },
  bodyLarge: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 23, color: Colors.textPrimary },
  body: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  bodyMedium: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  caption: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17, color: Colors.textSecondary },
  label: { fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 16, color: Colors.textSecondary },
  button: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20 },
} as const;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
    },
  }),
  hero: Platform.select({
    ios: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
    },
    android: {
      elevation: 5,
    },
    default: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#1E2823',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
    },
  }),
};

export const MAX_CONTENT_WIDTH = 560;
export const MIN_TOUCH_TARGET = 44;
