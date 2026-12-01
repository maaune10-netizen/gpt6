/**
 * Design tokens for AI Experience.
 *
 * Values were derived from measurement of the reference application
 * (see docs/REFERENCE_MAP.md) and normalised into a themeable scale.
 * Every token is also exposed as a CSS custom property so that consumers
 * can override any layer without rebuilding.
 */

export const colorTokens = {
  bg: "var(--ax-bg)",
  bgElevated: "var(--ax-bg-elevated)",
  surface: "var(--ax-surface)",
  surfaceHover: "var(--ax-surface-hover)",
  surfaceActive: "var(--ax-surface-active)",
  fg: "var(--ax-fg)",
  fgMuted: "var(--ax-fg-muted)",
  fgSubtle: "var(--ax-fg-subtle)",
  border: "var(--ax-border)",
  borderStrong: "var(--ax-border-strong)",
  accent: "var(--ax-accent)",
  accentFg: "var(--ax-accent-fg)",
  accentHover: "var(--ax-accent-hover)",
  accentActive: "var(--ax-accent-active)",
  userBubble: "var(--ax-user-bubble)",
  composer: "var(--ax-composer-bg)",
  link: "var(--ax-link)",
  danger: "var(--ax-danger)",
  dangerFg: "var(--ax-danger-fg)",
  dangerHover: "var(--ax-danger-hover)",
  dangerActive: "var(--ax-danger-active)",
  dangerSoft: "var(--ax-danger-soft)",
  dangerSoftFg: "var(--ax-danger-soft-fg)",
  success: "var(--ax-success)",
  warning: "var(--ax-warning)",
  focus: "var(--ax-focus)",
} as const;

export const spacingTokens = {
  0: "0px",
  0.5: "2px",
  1: "4px",
  1.5: "6px",
  2: "8px",
  2.5: "10px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  7: "28px",
  8: "32px",
  10: "40px",
  12: "48px",
  16: "64px",
} as const;

export const radiusTokens = {
  xs: "4px",
  sm: "6px",
  md: "10px",
  lg: "14px",
  xl: "18px",
  "2xl": "24px",
  "3xl": "28px",
  full: "9999px",
} as const;

export const shadowTokens = {
  xs: "0 1px 2px rgb(0 0 0 / 0.06)",
  sm: "0 1px 3px rgb(0 0 0 / 0.08), 0 1px 2px rgb(0 0 0 / 0.04)",
  popover: "0 4px 16px rgb(0 0 0 / 0.10), 0 0 0 1px rgb(0 0 0 / 0.04)",
  dialog: "0 16px 48px rgb(0 0 0 / 0.18), 0 0 0 1px rgb(0 0 0 / 0.05)",
  composer: "0 2px 12px rgb(0 0 0 / 0.06)",
} as const;

export const typographyTokens = {
  fontSans:
    'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji"',
  fontMono:
    'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
  size: {
    xs: "11px",
    sm: "13px",
    base: "14px",
    md: "15px",
    lg: "16px",
    xl: "18px",
    "2xl": "24px",
    "3xl": "32px",
    "4xl": "36px",
  },
  lineHeight: {
    tight: "1.25",
    snug: "1.4",
    normal: "1.5",
    relaxed: "1.625",
    prose: "1.75",
  },
  weight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
} as const;

export const motionTokens = {
  duration: { instant: "80ms", fast: "120ms", base: "180ms", slow: "260ms", slower: "400ms" },
  easing: {
    standard: "cubic-bezier(0.2, 0, 0, 1)",
    out: "cubic-bezier(0.16, 1, 0.3, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
} as const;

export const zIndexTokens = {
  base: 0,
  raised: 10,
  sticky: 1100,
  overlay: 1200,
  modal: 1300,
  popover: 1400,
  toast: 1500,
  tooltip: 1600,
} as const;

export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export const sidebarWidth = {
  expanded: "260px",
  collapsed: "0px",
  mobile: "min(85vw, 320px)",
} as const;

export const contentWidth = {
  chat: "768px",
  wide: "896px",
  full: "100%",
} as const;

export interface ThemeDefinition {
  name: string;
  /** Class or selector that activates this theme when set on an ancestor. */
  selector: string;
  colorScheme: "light" | "dark";
  tokens: Record<string, string>;
}

export const lightTheme: ThemeDefinition = {
  name: "light",
  selector: ":root, .light",
  colorScheme: "light",
  tokens: {
    "--ax-bg": "#ffffff",
    "--ax-bg-elevated": "#ffffff",
    "--ax-surface": "#f9f9f9",
    "--ax-surface-hover": "#ececec",
    "--ax-surface-active": "#e3e3e3",
    "--ax-fg": "#0d0d0d",
    "--ax-fg-muted": "#5d5d5d",
    "--ax-fg-subtle": "#8f8f8f",
    "--ax-border": "#e5e5e5",
    "--ax-border-strong": "#cdcdcd",
    "--ax-accent": "#0d0d0d",
    "--ax-accent-hover": "#2f2f2f",
    "--ax-accent-active": "#000000",
    "--ax-accent-fg": "#ffffff",
    "--ax-button-shadow": "0 1px 2px rgb(0 0 0 / 0.12)",
    "--ax-user-bubble": "#f4f4f4",
    "--ax-composer-bg": "#ffffff",
    "--ax-link": "#0b57d0",
    "--ax-danger": "#c9352c",
    "--ax-danger-fg": "#ffffff",
    "--ax-danger-hover": "#b02a24",
    "--ax-danger-active": "#98241f",
    "--ax-danger-soft": "#fef1f0",
    "--ax-danger-soft-fg": "#a3241e",
    "--ax-success": "#12805c",
    "--ax-warning": "#b45309",
    "--ax-focus": "#0d6efd",
  },
};

export const darkTheme: ThemeDefinition = {
  name: "dark",
  selector: ".dark",
  colorScheme: "dark",
  tokens: {
    "--ax-bg": "#212121",
    "--ax-bg-elevated": "#2f2f2f",
    "--ax-surface": "#171717",
    "--ax-surface-hover": "#2f2f2f",
    "--ax-surface-active": "#3a3a3a",
    "--ax-fg": "#ececec",
    "--ax-fg-muted": "#afafaf",
    "--ax-fg-subtle": "#8f8f8f",
    "--ax-border": "rgba(255,255,255,0.15)",
    "--ax-border-strong": "rgba(255,255,255,0.28)",
    "--ax-accent": "#ffffff",
    "--ax-accent-hover": "#e6e6e6",
    "--ax-accent-active": "#d4d4d4",
    "--ax-accent-fg": "#0d0d0d",
    "--ax-button-shadow": "0 1px 2px rgb(0 0 0 / 0.4)",
    "--ax-user-bubble": "#303030",
    "--ax-composer-bg": "#303030",
    "--ax-link": "#7ab8ff",
    "--ax-danger": "#cf3f3a",
    "--ax-danger-fg": "#ffffff",
    "--ax-danger-hover": "#dd4b45",
    "--ax-danger-active": "#b93631",
    "--ax-danger-soft": "rgb(211 69 63 / 0.16)",
    "--ax-danger-soft-fg": "#ff9b96",
    "--ax-success": "#4ade80",
    "--ax-warning": "#fbbf24",
    "--ax-focus": "#7ab8ff",
  },
};

export const themes = { light: lightTheme, dark: darkTheme } as const;
