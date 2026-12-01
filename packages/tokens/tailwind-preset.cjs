/**
 * Tailwind preset for AI Experience.
 * Usage: presets: [require("@ai-experience/tokens/tailwind-preset")]
 */
const color = (name) => `var(--ax-${name})`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        ax: {
          bg: color("bg"),
          elevated: color("bg-elevated"),
          surface: color("surface"),
          "surface-hover": color("surface-hover"),
          "surface-active": color("surface-active"),
          fg: color("fg"),
          muted: color("fg-muted"),
          subtle: color("fg-subtle"),
          border: color("border"),
          "border-strong": color("border-strong"),
          accent: color("accent"),
          "accent-hover": color("accent-hover"),
          "accent-active": color("accent-active"),
          "accent-fg": color("accent-fg"),
          bubble: color("user-bubble"),
          composer: color("composer-bg"),
          link: color("link"),
          danger: color("danger"),
          "danger-fg": color("danger-fg"),
          "danger-hover": color("danger-hover"),
          "danger-active": color("danger-active"),
          "danger-soft": color("danger-soft"),
          "danger-soft-fg": color("danger-soft-fg"),
          success: color("success"),
          warning: color("warning"),
          focus: color("focus"),
        },
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "18px",
        "2xl": "24px",
        "3xl": "28px",
      },
      fontFamily: {
        sans: ["var(--ax-font-sans)"],
        mono: ["var(--ax-font-mono)"],
      },
      fontSize: {
        "ax-xs": ["11px", "16px"],
        "ax-sm": ["13px", "18px"],
        "ax-base": ["14px", "20px"],
        "ax-md": ["15px", "22px"],
        "ax-lg": ["16px", "28px"],
        "ax-xl": ["18px", "26px"],
        "ax-2xl": ["24px", "32px"],
        "ax-3xl": ["32px", "40px"],
      },
      boxShadow: {
        popover: "var(--ax-shadow-popover)",
        dialog: "var(--ax-shadow-dialog)",
        composer: "var(--ax-shadow-composer)",
      },
      zIndex: {
        sticky: "1100",
        overlay: "1200",
        modal: "1300",
        popover: "1400",
        toast: "1500",
        tooltip: "1600",
      },
      maxWidth: {
        content: "var(--ax-content-width)",
      },
      spacing: {
        sidebar: "var(--ax-sidebar-width)",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.2, 0, 0, 1)",
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "ax-fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "ax-scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "ax-slide-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "ax-shimmer": {
          "100%": { transform: "translateX(100%)" },
        },
        "ax-blink": { "50%": { opacity: "0.35" } },
        "ax-pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.1)", opacity: "0" },
          "100%": { transform: "scale(1.1)", opacity: "0" },
        },
      },
      animation: {
        "ax-fade-in": "ax-fade-in var(--ax-duration-base) var(--ax-ease-standard)",
        "ax-scale-in": "ax-scale-in var(--ax-duration-fast) var(--ax-ease-out)",
        "ax-slide-up": "ax-slide-up var(--ax-duration-base) var(--ax-ease-out)",
        "ax-shimmer": "ax-shimmer 1.6s infinite",
        "ax-blink": "ax-blink 1s steps(2, start) infinite",
        "ax-pulse-ring": "ax-pulse-ring 1.8s var(--ax-ease-out) infinite",
      },
    },
  },
  plugins: [],
};
