/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#E6ECFF',
    background: '#020D21',
    backgroundElement: '#0B1934',
    backgroundSelected: '#0F224C',
    textSecondary: '#8A9CC8',
  },
  dark: {
    text: '#E6ECFF',
    background: '#020D21',
    backgroundElement: '#0B1934',
    backgroundSelected: '#0F224C',
    textSecondary: '#8A9CC8',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Native/Skia palette — mirrors the tokens in src/global.css (dark "Night Shift" look). */
export const Palette = {
  ink: '#020D21',
  panel: '#0B1934',
  inset: '#0F224C',
  border: '#1C2B52',
  grid: '#16264A',
  text: '#E6ECFF',
  muted: '#8A9CC8',
  dim: '#5B6C98',
  indigo: '#4A5BDD',
  violet: '#7B6CFF',
  mint: '#55D2BA',
  sky: '#4C8DF6',
  amber: '#F0D17E',
  rose: '#F0577A',
  white: '#FFFFFF',
  lavender: '#8EA2FF',
} as const;

/** Light print palette for the PDF report (paper, not screen). */
export const PrintPalette = {
  text: '#1c1d33',
  heading: '#2b2d6e',
  accent: '#4b4fd6',
  rule: '#e3e4fb',
  head: '#f1f1fd',
  headText: '#3b3d7a',
  line: '#ececf6',
  muted: '#7a7c99',
  okBg: '#dcf7ee',
  ok: '#0b7a58',
  badBg: '#fde3e8',
  bad: '#b3203f',
  tile: '#f6f6fe',
  noteBg: '#fff7e6',
  note: '#6b5414',
} as const;
