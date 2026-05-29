// ParentAssist — Design System
// packages/config/theme.ts
// Version 2.0 — Coastal Market Palette
//
// Palette: Coastal Market — fresh, Australian, calm.
// Primary: Eucalyptus green (#537D72)
// Accent:  Coral (#E97155)
// Gold:    AI highlights (#DDAA55)
//
// NEVER hardcode colours in component files. Always import from here.

// ─────────────────────────────────────────────
// PALETTE
// ─────────────────────────────────────────────

export const palette = {
  eucalyptus: {
    600: '#3F635A',  // pressed, strong text on light bg
    500: '#537D72',  // primary — buttons, mic, active nav
    300: '#9CB8AF',  // selected chip border
    100: '#D4E5DA',  // chip/ribbon/voice bar border
    50:  '#EEF7F1',  // selected chip fill, festival ribbon bg
    25:  '#F5FAF7',  // voice bar bg (lighter than 50, same family)
  },
  coral: {
    600: '#C9573F',  // pressed, active pill text
    500: '#E97155',  // filter count, festival badge, accent
    300: '#F3BEAE',  // active pill border
    100: '#FDEBE5',  // active pill background
  },
  gold: {
    600: '#B9852E',  // pressed
    500: '#DDAA55',  // AI pick badge
  },
  charcoal:  '#2E2925',  // primary text
  cocoa:     '#7A6A5E',  // muted text, nav inactive
  stone:     '#DDD1C3',  // borders, inactive chips
  taupe:     '#BFB3A7',  // disabled, clear all
  shell:     '#FDFCFA',  // app background
  warmWhite: '#FFFCF7',  // surface — cards, sheets, nav bar
  // Card placeholder backgrounds (replaced by Unsplash images)
  cardDosa:  '#DDB16A',
  cardPoha:  '#E6C66E',
  cardUpma:  '#B9C7A2',
  cardPasta: '#E7A08A',
  cardRice:  '#DDE6D2',
  cardTaco:  '#D8A27C',
  white:     '#FFFFFF',
} as const

// ─────────────────────────────────────────────
// SEMANTIC TOKENS
// ─────────────────────────────────────────────

export const colors = {
  // Brand
  primary:          palette.eucalyptus[500],  // #537D72
  primaryDark:      palette.eucalyptus[600],  // #3F635A
  primaryLight:     palette.eucalyptus[50],   // #EEF7F1

  accent:           palette.coral[500],       // #E97155
  accentDark:       palette.coral[600],       // #C9573F
  accentLight:      palette.coral[100],       // #FDEBE5

  gold:             palette.gold[500],        // #DDAA55
  goldDark:         palette.gold[600],        // #B9852E

  // Backgrounds
  bgApp:            palette.shell,            // #FDFCFA — main screen
  bgSurface:        palette.warmWhite,        // #FFFCF7 — cards, sheets
  bgChipSelected:   palette.eucalyptus[50],   // #EEF7F1
  bgVoiceBar:       palette.eucalyptus[25],   // #F5FAF7

  // Text
  textPrimary:      palette.charcoal,         // #2E2925
  textSecondary:    palette.cocoa,            // #7A6A5E
  textMuted:        palette.taupe,            // #BFB3A7
  textOnPrimary:    palette.white,
  textOnAccent:     palette.white,

  // Borders
  borderDefault:    palette.stone,            // #DDD1C3
  borderChip:       palette.eucalyptus[100],  // #D4E5DA
  borderActivePill: palette.coral[300],       // #F3BEAE

  // Navigation — seamless, no border
  navActive:        palette.eucalyptus[500],  // #537D72
  navInactive:      palette.cocoa,            // #7A6A5E (readable, not faded)
  navBackground:    palette.shell,            // #FDFCFA flows into app bg
  navActiveDot:     palette.eucalyptus[500],  // 4px dot above active icon

  // Components
  filterButton:     palette.eucalyptus[500],  // #537D72
  filterCount:      palette.coral[500],       // #E97155
  refreshButton:    palette.eucalyptus[50],   // #EEF7F1
  refreshText:      palette.eucalyptus[600],  // #3F635A

  festivalRibbon:   palette.eucalyptus[50],   // #EEF7F1
  festivalBorder:   palette.eucalyptus[100],  // #D4E5DA
  festivalBadge:    palette.coral[500],       // #E97155

  voiceBar:         palette.eucalyptus[25],   // #F5FAF7
  voiceBarBorder:   palette.eucalyptus[100],  // #D4E5DA
  voiceMic:         palette.eucalyptus[500],  // #537D72

  aiBadge:          palette.gold[500],        // #DDAA55

  // Card placeholders
  cardBgDosa:       palette.cardDosa,
  cardBgPoha:       palette.cardPoha,
  cardBgUpma:       palette.cardUpma,
  cardBgPasta:      palette.cardPasta,
  cardBgRice:       palette.cardRice,
  cardBgTaco:       palette.cardTaco,

  // Status
  vegGreen:         '#5F7A5F',   // earthy olive — veg dot/tag
  vegGreenLight:    '#EFF4EF',
  error:            '#B33E3E',
  errorLight:       '#FAEAEA',
} as const

// ─────────────────────────────────────────────
// TYPOGRAPHY
// ─────────────────────────────────────────────

export const fonts = {
  heading: 'PlayfairDisplay_500Medium',
  body:    'DMSans_400Regular',
  bodyMed: 'DMSans_500Medium',
} as const

export const fontSizes = {
  xs:    8,   // nav labels, micro badges — UNCHANGED from v1
  sm:   10,   // card meta, timestamps
  base: 11,   // hints, subtitles
  md:   12,   // body, card names
  lg:   13,   // section titles
  xl:   14,   // action labels
  '2xl': 16,
  '3xl': 17,  // greeting (DM Sans)
  '4xl': 20,
  '5xl': 22,
  '6xl': 26,
  '7xl': 28,
} as const

// ─────────────────────────────────────────────
// SPACING
// ─────────────────────────────────────────────

export const space = {
  pagePad: 15,   // horizontal screen padding
  cardPad: 13,   // card internal padding
  gap:      8,   // between cards
  gapSm:    5,   // between chips/pills
  minTap:  44,   // iOS minimum tap target
} as const

// ─────────────────────────────────────────────
// BORDER RADIUS
// ─────────────────────────────────────────────

export const radius = {
  sm:    4,
  md:    7,
  lg:   10,   // buttons, badges
  xl:   12,   // voice bar
  '2xl': 14,  // ribbon, sheets
  '3xl': 16,  // recipe cards
  '4xl': 20,  // flow cards
  full: 9999, // pills, dots
} as const

// ─────────────────────────────────────────────
// SHADOWS
// ─────────────────────────────────────────────

export const shadows = {
  card: {
    shadowColor: palette.charcoal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 4,
  },
  button: {
    shadowColor: palette.eucalyptus[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.20,
    shadowRadius: 8,
    elevation: 3,
  },
  badge: {
    shadowColor: palette.coral[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 2,
  },
} as const

// ─────────────────────────────────────────────
// COMPONENT STYLE OBJECTS
// ─────────────────────────────────────────────

export const components = {

  filterButton: {
    backgroundColor: colors.filterButton,
    borderRadius: radius.lg,
    paddingVertical: 7,
    paddingHorizontal: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    ...shadows.button,
  },

  activePill: {
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.borderActivePill,
    borderRadius: radius.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },

  clearAllPill: {
    backgroundColor: palette.white + '00',  // transparent
    borderWidth: 1,
    borderColor: colors.borderDefault,
    borderRadius: radius.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 3,
  },

  chipSelected: {
    backgroundColor: colors.bgChipSelected,
    borderWidth: 1.5,
    borderColor: colors.borderChip,
    borderRadius: radius.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },

  chipInactive: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    borderRadius: radius.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },

  refreshButton: {
    backgroundColor: colors.refreshButton,
    borderWidth: 1,
    borderColor: colors.borderChip,
    borderRadius: radius.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },

  recipeCard: {
    width: 118,
    height: 168,
    borderRadius: radius['3xl'],
    overflow: 'hidden' as const,
    ...shadows.card,
  },

  aiBadge: {
    position: 'absolute' as const,
    top: 8, right: 8,
    backgroundColor: 'rgba(221,170,85,0.93)',
    borderRadius: radius.md,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },

  cuisineBadge: {
    position: 'absolute' as const,
    top: 8, left: 8,
    backgroundColor: 'rgba(255,255,255,0.93)',
    borderRadius: radius.md,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },

  vegPill: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: radius.full,
    paddingVertical: 2,
    paddingHorizontal: 7,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 3,
  },

  festivalRibbon: {
    backgroundColor: colors.festivalRibbon,
    borderWidth: 0.5,
    borderColor: colors.festivalBorder,
    borderRadius: radius['2xl'],
    paddingVertical: 10,
    paddingHorizontal: 13,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },

  festivalBadge: {
    backgroundColor: colors.festivalBadge,
    borderRadius: radius.lg,
    paddingVertical: 6,
    paddingHorizontal: 12,
    minWidth: 54,
    ...shadows.badge,
  },

  voiceBar: {
    backgroundColor: colors.voiceBar,        // #F5FAF7
    borderWidth: 0.5,
    borderColor: colors.voiceBarBorder,      // #D4E5DA
    borderRadius: radius.xl,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 9,
  },

  voiceMic: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.voiceMic,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },

  bottomNav: {
    backgroundColor: colors.navBackground,   // #FDFCFA — seamless
    borderTopWidth: 0,                        // no border line
    paddingTop: 7,
    paddingBottom: 5,
  },

  navActiveDot: {
    width: 4,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.navActiveDot,
    marginBottom: 1,
  },

  ctaButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 11,
    alignItems: 'center' as const,
    ...shadows.button,
  },

  filterSheet: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: radius['4xl'],
    borderTopRightRadius: radius['4xl'],
    padding: 15,
  },

  emptyState: {
    backgroundColor: colors.bgSurface,
    borderWidth: 0.5,
    borderColor: colors.borderDefault,
    borderStyle: 'dashed' as const,
    borderRadius: radius['3xl'],
    padding: 20,
    alignItems: 'center' as const,
  },

  emptyStateIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 10,
  },

  skeleton: {
    backgroundColor: palette.eucalyptus[100],
    borderRadius: radius['3xl'],
  },

} as const

// ─────────────────────────────────────────────
// LAYOUT + ANIMATION + Z-INDEX
// ─────────────────────────────────────────────

export const layout = {
  recipeCardWidth:  118,
  recipeCardHeight: 168,
  bottomNavHeight:   60,
  minTapTarget:      44,
} as const

export const animation = {
  fast:    150,
  normal:  250,
  slow:    400,
  shimmer: 1200,
} as const

export const zIndex = {
  base: 0, card: 10, header: 20,
  nav: 30, overlay: 40, modal: 50, toast: 60,
} as const

// ─────────────────────────────────────────────
// FULL EXPORT
// ─────────────────────────────────────────────

export const theme = {
  palette, colors, fonts, fontSizes,
  space, radius, shadows, components,
  layout, animation, zIndex,
} as const

export default theme
