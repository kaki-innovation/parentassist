import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, palette, fonts, fontSizes, radius, space, shadows } from '@parentassist/config';
import {
  useShoppingStore,
  GROUP_LABELS,
  type ShoppingItem,
} from '../../src/store/shopping-store';

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORY_EMOJI: Record<string, string> = {
  vegetable: '🥦',
  dairy:     '🥛',
  pantry:    '🫙',
  snack:     '🍿',
  other:     '🛍',
  activities:'🎨',
  staples:   '🧂',
};

// Display order for sections (staples always last)
const SECTION_ORDER = ['vegetable', 'dairy', 'pantry', 'snack', 'other', 'activities', 'staples'];

// ── Checkbox ──────────────────────────────────────────────────────────────────

function Checkbox({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.checkbox, checked && styles.checkboxChecked]}
      hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
      activeOpacity={0.65}
    >
      {checked && <Ionicons name="checkmark" size={11} color={palette.white} />}
    </TouchableOpacity>
  );
}

// ── Shopping row ──────────────────────────────────────────────────────────────

function ShoppingRow({
  item,
  categoryKey,
  onToggle,
  onRemove,
  dimmed = false,
}: {
  item: ShoppingItem;
  categoryKey: string;
  onToggle: () => void;
  onRemove: () => void;
  dimmed?: boolean;
}) {
  const emoji = CATEGORY_EMOJI[categoryKey] ?? '🛒';
  const isDone = item.checked;

  return (
    <View style={styles.row}>
      <Text style={styles.rowEmoji}>{emoji}</Text>

      {/* Name + badges */}
      <View style={styles.rowBody}>
        <View style={styles.rowNameRow}>
          <Text
            style={[
              styles.rowName,
              isDone && styles.rowNameChecked,
              dimmed && styles.rowNameDim,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          {item.mergedCount > 1 && (
            <View style={styles.mergeBadge}>
              <Text style={styles.mergeBadgeText}>×{item.mergedCount}</Text>
            </View>
          )}
          {item.mayAlreadyHave && !dimmed && (
            <View style={styles.maybeBadge}>
              <Text style={styles.maybeBadgeText}>maybe ✓</Text>
            </View>
          )}
        </View>
        {item.mergedCount > 1 && (
          <Text style={styles.mergedFrom}>Merged from {item.mergedCount} recipes</Text>
        )}
        {dimmed && (
          <Text style={styles.stapleLabel}>— pantry staple</Text>
        )}
      </View>

      {/* Quantity */}
      <Text style={[styles.rowQty, (isDone || dimmed) && styles.rowQtyDim]}>
        {item.quantity}
      </Text>

      {/* Checkbox */}
      <Checkbox checked={isDone} onPress={onToggle} />
    </View>
  );
}

// ── Section header ────────────────────────────────────────────────────────────

function SectionHeader({ label, isActivity }: { label: string; isActivity?: boolean }) {
  return (
    <View style={[styles.sectionHeader, isActivity && styles.sectionHeaderAmber]}>
      <Text style={[styles.sectionLabel, isActivity && styles.sectionLabelAmber]}>
        {label}
      </Text>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function ShoppingListScreen() {
  const router = useRouter();
  const items         = useShoppingStore((s) => s.items);
  const getGrouped    = useShoppingStore((s) => s.getGrouped);
  const toggleChecked = useShoppingStore((s) => s.toggleChecked);
  const clearChecked  = useShoppingStore((s) => s.clearChecked);
  const clearAll      = useShoppingStore((s) => s.clearAll);
  const removeItem    = useShoppingStore((s) => s.removeItem);

  const grouped = getGrouped();

  // Stats
  const totalItems    = items.length;
  const checkedCount  = items.filter((i) => i.checked).length;
  const missingCount  = items.filter((i) => !i.checked && !i.isStaple).length;
  const progressPct   = totalItems > 0 ? checkedCount / totalItems : 0;

  // Source summary
  const recipeNames = [...new Set(
    items.filter((i) => !i.isActivityMaterial).flatMap((i) => i.fromRecipes),
  )];
  const activityNames = [...new Set(
    items.filter((i) => i.isActivityMaterial).flatMap((i) => i.fromRecipes),
  )];

  // Staples for amber "you probably have these" card
  const stapleItems = grouped['staples'] ?? [];

  // Sections to show (everything except staples; staples rendered separately)
  const mainSections = SECTION_ORDER
    .filter((k) => k !== 'staples' && grouped[k] && (grouped[k]?.length ?? 0) > 0)
    .map((k) => ({ key: k, label: GROUP_LABELS[k] ?? k, items: grouped[k]! }));

  function handleMenu() {
    Alert.alert(
      'Shopping list',
      undefined,
      [
        {
          text: 'Clear checked items',
          onPress: clearChecked,
        },
        {
          text: 'Clear entire list',
          style: 'destructive',
          onPress: () =>
            Alert.alert(
              'Clear all?',
              'This will remove all items from your shopping list.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear all', style: 'destructive', onPress: clearAll },
              ],
            ),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  }

  // ── Empty state ──
  if (totalItems === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Shopping List</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Your list is empty</Text>
          <Text style={styles.emptySub}>
            Add ingredients from recipes or materials from kids activities.
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => router.push('/')}
            activeOpacity={0.85}
          >
            <Text style={styles.emptyBtnText}>Browse recipes and activities →</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shopping List</Text>
        <TouchableOpacity onPress={handleMenu} hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >

        {/* ── Summary card ── */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryLeft}>
              <Text style={styles.summaryCount}>
                {missingCount} item{missingCount !== 1 ? 's' : ''}
                <Text style={styles.summaryCountSub}> to get</Text>
              </Text>
              <Text style={styles.summarySource}>
                {recipeNames.length > 0 && `${recipeNames.length} recipe${recipeNames.length > 1 ? 's' : ''}`}
                {recipeNames.length > 0 && activityNames.length > 0 && ' · '}
                {activityNames.length > 0 && `${activityNames.length} activit${activityNames.length > 1 ? 'ies' : 'y'}`}
              </Text>
            </View>
            <View style={styles.summaryIconWrap}>
              <Text style={styles.summaryIcon}>🧺</Text>
            </View>
          </View>

          {/* Progress bar — only when something is checked */}
          {checkedCount > 0 && (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct * 100}%` }]} />
              </View>
              <Text style={styles.progressLabel}>
                {checkedCount} of {totalItems} ticked off
              </Text>
            </View>
          )}
        </View>

        {/* ── Staples "you probably have these" amber card ── */}
        {stapleItems.length > 0 && (
          <View style={styles.stapleCard}>
            <Text style={styles.stapleCardTitle}>✨ You probably already have</Text>
            <Text style={styles.stapleCardItems}>
              {stapleItems.map((i) => i.name).join(' · ')}
            </Text>
          </View>
        )}

        {/* ── "Need from store" label ── */}
        {mainSections.length > 0 && (
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>Need from store</Text>
            <View style={styles.dividerLine} />
          </View>
        )}

        {/* ── Main sections ── */}
        {mainSections.map(({ key, label, items: sectionItems }) => (
          <View key={key} style={styles.section}>
            <SectionHeader label={label} isActivity={key === 'activities'} />
            {sectionItems.map((item) => (
              <ShoppingRow
                key={item.id}
                item={item}
                categoryKey={key}
                onToggle={() => toggleChecked(item.id)}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </View>
        ))}

        {/* ── Staples section (dimmed checkboxes) ── */}
        {stapleItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.staplesDividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.staplesDividerLabel}>Probably in your kitchen</Text>
              <View style={styles.dividerLine} />
            </View>
            {stapleItems.map((item) => (
              <ShoppingRow
                key={item.id}
                item={item}
                categoryKey="staples"
                onToggle={() => toggleChecked(item.id)}
                onRemove={() => removeItem(item.id)}
                dimmed
              />
            ))}
          </View>
        )}

        {/* ── Bottom CTA ── */}
        {checkedCount > 0 && (
          <TouchableOpacity
            style={styles.clearCheckedBtn}
            onPress={clearChecked}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-done-outline" size={16} color={colors.primary} />
            <Text style={styles.clearCheckedText}>
              Clear {checkedCount} checked item{checkedCount > 1 ? 's' : ''}
            </Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  headerTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['3xl'],
    color: colors.textPrimary,
  },

  // Scroll
  scroll: {
    paddingHorizontal: space.pagePad,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },

  // Summary card
  summaryCard: {
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  summaryLeft: { gap: 3 },
  summaryCount: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.textPrimary,
  },
  summaryCountSub: {
    fontFamily: fonts.body,
    fontSize: fontSizes['2xl'],
    color: colors.textSecondary,
  },
  summarySource: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  summaryIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryIcon: { fontSize: 22 },

  // Progress bar
  progressWrap: {
    gap: 5,
  },
  progressTrack: {
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.borderChip,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  progressLabel: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },

  // Staple info card
  stapleCard: {
    backgroundColor: colors.accentLight,
    borderRadius: radius['2xl'],
    padding: 13,
    gap: 5,
  },
  stapleCardTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.accentDark,
  },
  stapleCardItems: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.accentDark,
    lineHeight: 20,
    opacity: 0.85,
  },

  // Dividers
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderDefault,
  },
  dividerLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  staplesDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
  staplesDividerLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  // Section
  section: {
    gap: 0,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    overflow: 'hidden',
    ...shadows.card,
  },
  sectionHeader: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.primaryLight,
  },
  sectionHeaderAmber: {
    backgroundColor: colors.accentLight,
  },
  sectionLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionLabelAmber: {
    color: colors.accentDark,
  },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
  },
  rowEmoji: {
    fontSize: 18,
    width: 26,
    textAlign: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  rowName: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  rowNameChecked: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  rowNameDim: {
    color: colors.textSecondary,
  },
  rowQty: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    minWidth: 48,
    textAlign: 'right',
  },
  rowQtyDim: {
    color: colors.textMuted,
  },
  mergedFrom: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  stapleLabel: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },

  // Badges
  mergeBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  mergeBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.primaryDark,
  },
  maybeBadge: {
    backgroundColor: colors.accentLight,
    borderRadius: radius.md,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  maybeBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.accentDark,
  },

  // Checkbox
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.white,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  // Bottom CTA
  clearCheckedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: colors.borderChip,
    marginTop: 4,
  },
  clearCheckedText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primary,
  },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.pagePad,
    gap: 10,
    paddingBottom: 60,
  },
  emptyEmoji: { fontSize: 52, marginBottom: 8 },
  emptyTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.textPrimary,
  },
  emptySub: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBtn: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderWidth: 1.5,
    borderColor: colors.borderChip,
    marginTop: 8,
  },
  emptyBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primary,
  },
});
