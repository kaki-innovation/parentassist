# ParentAssist — Colour Reference

> Coastal Market palette. Never hardcode hex in component files.
> Always import from `@parentassist/config`.

```ts
import { palette, colors, fonts, fontSizes, radius, space, shadows, components } from '@parentassist/config'
```

---

## Core palette values (for reference only)

| Token | Hex | Name |
|---|---|---|
| `palette.eucalyptus[500]` | `#537D72` | Primary green |
| `palette.eucalyptus[600]` | `#3F635A` | Dark green |
| `palette.eucalyptus[50]` | `#EEF7F1` | Light green bg |
| `palette.eucalyptus[100]` | `#D4E5DA` | Chip border green |
| `palette.coral[500]` | `#E97155` | Accent coral |
| `palette.coral[600]` | `#C9573F` | Dark coral |
| `palette.coral[100]` | `#FDEBE5` | Light coral bg |
| `palette.gold[500]` | `#DDAA55` | AI badge gold |
| `palette.charcoal` | `#2E2925` | Primary text |
| `palette.cocoa` | `#7A6A5E` | Secondary text |
| `palette.stone` | `#DDD1C3` | Default borders |
| `palette.shell` | `#FDFCFA` | App background |
| `palette.warmWhite` | `#FFFCF7` | Surfaces / sheets |
| `palette.white` | `#FFFFFF` | **Card body white** |

---

## Semantic tokens — use these in components

### Backgrounds
| Use | Token | Value |
|---|---|---|
| Screen background | `colors.bgApp` | `#FDFCFA` |
| Sheets, modals, nav | `colors.bgSurface` | `#FFFCF7` |
| **Card body (NEW)** | `palette.white` | `#FFFFFF` |
| Selected chip fill | `colors.bgChipSelected` | `#EEF7F1` |
| Voice bar | `colors.bgVoiceBar` | `#F5FAF7` |
| Primary light sections | `colors.primaryLight` | `#EEF7F1` |
| Accent light sections | `colors.accentLight` | `#FDEBE5` |

### Text
| Use | Token | Value |
|---|---|---|
| Body text | `colors.textPrimary` | `#2E2925` |
| Muted / secondary | `colors.textSecondary` | `#7A6A5E` |
| Disabled / hints | `colors.textMuted` | `#BFB3A7` |
| On green buttons | `colors.textOnPrimary` | `#FFFFFF` |
| On coral buttons | `colors.textOnAccent` | `#FFFFFF` |
| Primary dark text | `colors.primaryDark` | `#3F635A` |
| Accent dark text | `colors.accentDark` | `#C9573F` |

### Borders
| Use | Token | Value |
|---|---|---|
| Default borders | `colors.borderDefault` | `#DDD1C3` |
| Card / chip border | `colors.borderChip` | `#D4E5DA` |
| Active filter pill | `colors.borderActivePill` | `#F3BEAE` |

### Brand
| Use | Token | Value |
|---|---|---|
| Buttons, active nav | `colors.primary` | `#537D72` |
| Filter count badge | `colors.accent` | `#E97155` |
| AI pick badge | `colors.gold` | `#DDAA55` |
| Veg indicator | `colors.vegGreen` | `#5F7A5F` |

---

## White card pattern — exact implementation

```ts
// ✅ CORRECT — white card body
const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.white,       // '#FFFFFF'
    borderRadius: radius['3xl'],           // 16px
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: colors.borderChip,       // '#D4E5DA'
  },
  cardImage: {
    width: '100%',
    aspectRatio: 4/3,
    // No time badge on image — removed
  },
  cardBody: {
    padding: 10,
    backgroundColor: palette.white,       // keep white, not bgSurface
  },
  cardName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textPrimary,            // '#2E2925'
  },
  cardDesc: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,          // '#7A6A5E'
    marginTop: 2,
  },
  // Veg dot + time meta row
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  vegDot: {
    width: 8, height: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.vegGreen,         // '#5F7A5F'
  },
  vegDotInner: {
    width: 4, height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.vegGreen,
  },
  metaText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,               // 12px
    color: colors.textSecondary,
  },
  // Age tag (activity cards)
  ageTag: {
    backgroundColor: colors.accentLight,  // '#FDEBE5'
    borderRadius: radius.md,              // 7px
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginTop: 5,
  },
  ageTagText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,               // 10px
    color: colors.accentDark,             // '#C9573F'
  },
})

// ❌ WRONG — do not use these for card bodies
// backgroundColor: colors.bgSurface     → '#FFFCF7' warmWhite, not white
// backgroundColor: '#ffffff'            → hardcoded, use palette.white
// backgroundColor: colors.primaryLight  → '#EEF7F1' tinted green
```

---

## Button patterns

### Primary (green fill)
```ts
{
  backgroundColor: colors.primary,        // '#537D72'
  borderRadius: radius.lg,                // 10px
  paddingVertical: 12,
  ...shadows.button,
  // Text: colors.textOnPrimary '#FFFFFF'
}
```

### Secondary (green outline)
```ts
{
  backgroundColor: 'transparent',
  borderWidth: 1.5,
  borderColor: colors.primary,            // '#537D72'
  borderRadius: radius.lg,
  paddingVertical: 11,
  // Text: colors.primary '#537D72'
}
```

### Tertiary (text link)
```ts
{
  // No background, no border
  // Text: colors.gold '#DDAA55' for AI actions
  // Text: colors.primary '#537D72' for navigation
}
```

### Filter button (header)
```ts
// Use: components.filterButton from config
// Already includes: bg, radius, padding, shadow, flexDirection, gap
```

### Refresh / Try different button (section header)
```ts
{
  backgroundColor: colors.primaryLight,   // '#EEF7F1'
  borderRadius: radius.lg,
  paddingVertical: 5,
  paddingHorizontal: 10,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 4,
  // Text: colors.primaryDark '#3F635A'
  // Icon: colors.gold '#DDAA55' (sparkles)
}
```

---

## Section headers

```ts
// Section title
{
  fontFamily: fonts.bodyMed,
  fontSize: fontSizes.lg,                 // 15px
  color: colors.textPrimary,
}

// Context note / subtitle
{
  fontFamily: fonts.body,
  fontSize: fontSizes.sm,                 // 12px
  color: colors.textSecondary,
}
```

---

## Greeting header

```ts
// Name line
{
  fontFamily: fonts.heading,              // DMSans_500Medium
  fontSize: fontSizes['6xl'],             // 26px
  color: colors.textPrimary,             // '#2E2925'
}

// Sub line
{
  fontFamily: fonts.body,
  fontSize: fontSizes.md,                 // 14px
  color: colors.textSecondary,           // '#7A6A5E'
}
```

---

## Festival strip

```ts
// Use: components.festivalRibbon from config
// Already includes: bg, border, borderRadius, padding, flexDirection
// Title text: colors.primaryDark '#3F635A'
// Sub text: colors.textSecondary '#7A6A5E'
// Link text: colors.primary '#537D72'
```

---

## Shopping list colours

```ts
// "You may already have" banner
{
  backgroundColor: '#FFFBEB',            // warm amber tint (one-off, not in theme)
  borderColor: palette.gold[500],         // '#DDAA55'
  // Title: colors.goldDark '#B9852E'
}

// Merged badge (×2)
{
  backgroundColor: colors.primaryLight,  // '#EEF7F1'
  color: colors.primaryDark,             // '#3F635A'
}

// "maybe ✓" badge
{
  backgroundColor: '#FFFBEB',
  color: colors.goldDark,                // '#B9852E'
}

// Activity items source label
{
  color: colors.accent,                  // '#E97155' coral
}

// Dimmed staples
{
  opacity: 0.45,
  fontStyle: 'italic',
}

// Checked item
{
  opacity: 0.5,
  textDecorationLine: 'line-through',
  color: colors.textMuted,
}

// Check box (checked)
{
  backgroundColor: colors.primary,       // '#537D72'
  borderColor: colors.primary,
}
```

---

## Activity detail — smart materials

```ts
// "Probably at home" row
{
  opacity: 0.65,
  // Icon circle: colors.primaryLight bg, colors.primary checkmark
}

// "Optional extras" row
{
  opacity: 1.0,
  // Icon circle: colors.accentLight bg, '+' in colors.accentDark
}

// "Add missing items" card
{
  backgroundColor: '#FFFBEB',            // amber tint
  borderColor: palette.gold[500],        // '#DDAA55'
  // Icon circle: palette.gold[500] bg
  // Title: colors.goldDark '#B9852E'
  // Sub: colors.textSecondary
}
```

---

## Tab bar

```ts
// Use: components.bottomNav from config
// Active icon: colors.navActive '#537D72'
// Inactive icon: colors.navInactive '#7A6A5E'
// Background: colors.navBackground '#FDFCFA' (same as app bg — seamless)
// Active dot: 4px circle, colors.navActiveDot '#537D72', above icon
// No top border (borderTopWidth: 0)
```
