/** Grocery-inspired palette (cream bag, leaf green, wheat accents). */
const primary = "#2d6a4f";
const primaryDark = "#95d5b2";
const cream = "#faf7f0";
const creamDark = "#1b3022";
const text = "#1e3a2f";
const textDark = "#f0f5f1";
const muted = "#5c6f64";
const mutedDark = "#a8bdb0";
const border = "#d4e4d9";
const borderDark = "#3d5246";
const card = "#fffdf8";
const cardDark = "#243528";
const accent = "#e9a319";

export default {
  light: {
    text,
    background: cream,
    card,
    tint: primary,
    tabIconDefault: muted,
    tabIconSelected: primary,
    border,
    muted,
    accent,
    destructive: "#c44536",
  },
  dark: {
    text: textDark,
    background: creamDark,
    card: cardDark,
    tint: primaryDark,
    tabIconDefault: mutedDark,
    tabIconSelected: primaryDark,
    border: borderDark,
    muted: mutedDark,
    accent,
    destructive: "#ff6b6b",
  },
};