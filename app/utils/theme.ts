/**
 * Aesthetic:
 * — Design system tokens Sacred Manuscript — dark forest + aged gold + luminous Arabic
 */

export const C = {
  // Backgrounds
  bg:          "#050C05",   // near-black green
  bgCard:      "#0A140A",
  bgElevated:  "#0F1E0F",
  bgHighlight: "#132013",

  // Gold spectrum
  gold:        "#C9A84C",
  goldBright:  "#E8C96A",
  goldDim:     "#8A6E2A",
  goldGhost:   "#C9A84C18",
  goldFaint:   "#C9A84C08",

  // Greens
  green:       "#4A8A4A",
  greenBright: "#6BBF6B",
  greenMid:    "#2E5A2E",
  greenDim:    "#1E3A1E",
  greenFaint:  "#0F1E0F",

  // Text
  textPrimary:   "#EDE8DC",
  textSecondary: "#A0B89A",
  textMuted:     "#506050",
  textGhost:     "#2A3E2A",

  // Accents
  success: "#4CAF7A",
  error:   "#E07070",
} as const;

export const FONTS = {
  // Used for Arabic text — beautiful Nastaliq-adjacent feel
  arabic: "Amiri_400Regular",
  arabicBold: "Amiri_700Bold",
  scheherazade: "ScheherazadeNew_400Regular",
  scheherazadeBold: "ScheherazadeNew_700Bold",
  notoSans: "NotoSansArabic_400Regular",
  notoSansBold: "NotoSansArabic_700Bold",
  // System serif for Latin
  serif: "Amiri_400Regular",
  // Monospaced labels
  mono: "Courier New",
} as const;

export const R = {
  card:   18,
  cardLg: 24,
  pill:   100,
  sm:     10,
} as const;

export const SHADOW = {
  gold: {
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 24,
    shadowOpacity: 0.35,
    elevation: 16,
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    shadowOpacity: 0.5,
    elevation: 10,
  },
} as const;
