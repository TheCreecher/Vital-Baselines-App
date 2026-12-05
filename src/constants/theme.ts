/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1F1117',
    background: '#FFF9FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#FFF0F3',
    textSecondary: '#6B4C57',
  },
  dark: {
    text: '#F1F5F9',
    background: '#080D1A',
    backgroundElement: '#111A2E',
    backgroundSelected: '#17223B',
    textSecondary: '#94A3B8',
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

export type Scheme = 'light' | 'dark';

/** Native/Skia palettes — mirror the tokens in src/global.css. */
export const Palettes = {
  dark: {
    ink: '#080D1A',
    panel: '#111A2E',
    inset: '#17223B',
    border: '#263659',
    grid: '#1B2742',
    text: '#F1F5F9',
    muted: '#94A3B8',
    dim: '#64748B',
    indigo: '#818CF8',
    violet: '#A855F7',
    mint: '#34D399',
    sky: '#22D3EE',
    amber: '#FBBF24',
    rose: '#FB7185',
    white: '#FFFFFF',
    lavender: '#22D3EE',
    onAccent: '#04131A',
  },
  light: {
    ink: '#FFF9FA',
    panel: '#FFFFFF',
    inset: '#FFF0F3',
    border: '#F4DCE2',
    grid: '#F8E6EB',
    text: '#1F1117',
    muted: '#6B4C57',
    dim: '#8E6E79',
    indigo: '#E11D48',
    violet: '#DB2777',
    mint: '#047857',
    sky: '#BE123C',
    amber: '#B45309',
    rose: '#B91C1C',
    white: '#FFFFFF',
    lavender: '#BE123C',
    onAccent: '#FFFFFF',
  },
} as const;

type PaletteShape = { -readonly [K in keyof (typeof Palettes)['dark']]: string };

/**
 * The live palette for native props and Skia. The root layout swaps its values when the
 * theme changes and remounts the tree, so reads at render time always see the current theme.
 */
export const Palette: PaletteShape = { ...Palettes.dark };

export function applyPalette(scheme: Scheme) {
  Object.assign(Palette, Palettes[scheme]);
}

/** Light print palette for the PDF report (paper, not screen). */
export const PrintPalette = {
  text: '#1c1d33',
  heading: '#0E3A4A',
  accent: '#0891B2',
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
