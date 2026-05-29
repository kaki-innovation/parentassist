import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Modal, Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { colors, palette, fonts, fontSizes, radius, space, shadows } from '@parentassist/config';
import { usePlanStore, type PlanItem } from '../../src/store/plan-store';
import { useShoppingStore } from '../../src/store/shopping-store';
import { useRecipeImage } from '../../src/hooks/useRecipeImage';

// ── Constants ─────────────────────────────────────────────────────────────────

const BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';
const THUMB_SIZE = 56;

const BADGE_CONFIG: Record<string, { bg: string; color: string }> = {
  Breakfast: { bg: '#FFF8E6', color: '#9B6A00' },
  Lunch:     { bg: colors.primaryLight, color: colors.primaryDark },
  Dinner:    { bg: '#EEEEF6', color: '#4B4B80' },
  Snack:     { bg: '#FFF0E6', color: '#B85C00' },
  Activity:  { bg: '#E6F4FF', color: '#1A5FA8' },
};

// ── PlanCard ─────────────────────────────────────────────────────────────────

function PlanCard({
  item,
  onMenuPress,
}: {
  item: PlanItem;
  onMenuPress: (item: PlanItem) => void;
}) {
  const { data: image } = useRecipeImage(
    item.imageQuery ?? item.name,
    item.type === 'meal' ? 'meal' : 'activity',
    THUMB_SIZE * 3,
  );

  const badge = BADGE_CONFIG[item.typeBadge] ?? BADGE_CONFIG['Lunch']!;

  const metaLine =
    item.type === 'activity' && item.ageRange
      ? `${item.durationMinutes} min · ${item.ageRange}`
      : item.servings
      ? `${item.durationMinutes} min · Serves ${item.servings}`
      : `${item.durationMinutes} min`;

  return (
    <View style={styles.card}>
      <Image
        source={image ? { uri: image.uri } : undefined}
        placeholder={BLURHASH}
        contentFit="cover"
        style={styles.thumbnail}
        transition={200}
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.cardMeta}>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{item.typeBadge}</Text>
          </View>
          <Text style={styles.metaText}>{metaLine}</Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => onMenuPress(item)}
        hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        style={styles.dotBtn}
        activeOpacity={0.6}
      >
        <Ionicons name="ellipsis-vertical" size={17} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

// ── TimeSlot ─────────────────────────────────────────────────────────────────

function TimeSlot({
  emoji,
  label,
  items,
  onMenuPress,
  onAddPress,
}: {
  emoji: string;
  label: string;
  items: PlanItem[];
  onMenuPress: (item: PlanItem) => void;
  onAddPress: () => void;
}) {
  return (
    <View style={styles.slot}>
      {/* Slot header row */}
      <View style={styles.slotHeader}>
        <Text style={styles.slotEmoji}>{emoji}</Text>
        <Text style={styles.slotLabel}>{label}</Text>
        <View style={styles.slotLine} />
      </View>

      {items.length === 0 ? (
        <TouchableOpacity
          style={styles.emptySlot}
          onPress={onAddPress}
          activeOpacity={0.65}
        >
          <Ionicons name="add-circle-outline" size={16} color={colors.textMuted} />
          <Text style={styles.emptySlotText}>Add meal or activity</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.cardList}>
          {items.map((item) => (
            <PlanCard key={item.id} item={item} onMenuPress={onMenuPress} />
          ))}
        </View>
      )}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function TodayScreen() {
  const router = useRouter();
  const items      = usePlanStore((s) => s.items);
  const removeItem = usePlanStore((s) => s.removeItem);
  const shoppingItems = useShoppingStore((s) => s.items);
  const [menuItem, setMenuItem] = useState<PlanItem | null>(null);

  // Group by slot
  const morning   = items.filter((i) => i.timeSlot === 'morning');
  const afternoon = items.filter((i) => i.timeSlot === 'afternoon');
  const evening   = items.filter((i) => i.timeSlot === 'evening');

  // Shopping bar
  const missingCount = shoppingItems.filter((i) => !i.checked).length;
  const fromRecipeNames = [
    ...new Set(
      shoppingItems.filter((i) => !i.checked).flatMap((i) => i.fromRecipes),
    ),
  ];
  const sourceCount = fromRecipeNames.length;

  // Hero summary
  const mealCount     = items.filter((i) => i.type === 'meal').length;
  const activityCount = items.filter((i) => i.type === 'activity').length;

  function heroSub(): string {
    if (items.length === 0) return 'No plans yet — browse meals and activities on Home.';
    const parts: string[] = [];
    if (mealCount > 0) parts.push(`${mealCount} meal${mealCount > 1 ? 's' : ''}`);
    if (activityCount > 0) parts.push(`${activityCount} activit${activityCount > 1 ? 'ies' : 'y'}`);
    return parts.join(' and ') + ' planned for today.';
  }

  // Date label
  const today = new Date();
  const dateLabel = today.toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Text style={styles.topTitle}>Today</Text>
          <Text style={styles.topDate}>{dateLabel}</Text>
        </View>
        <TouchableOpacity hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="notifications-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Scrollable content ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          missingCount > 0 && { paddingBottom: 96 },
        ]}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Your plan for today 🌿</Text>
            <Text style={styles.heroSub}>{heroSub()}</Text>
          </View>
          <Text style={styles.heroIllus}>🌱</Text>
        </View>

        {/* Timeline */}
        <TimeSlot
          emoji="☀️"
          label="Morning"
          items={morning}
          onMenuPress={setMenuItem}
          onAddPress={() => router.push('/')}
        />
        <TimeSlot
          emoji="🌤"
          label="Afternoon"
          items={afternoon}
          onMenuPress={setMenuItem}
          onAddPress={() => router.push('/')}
        />
        <TimeSlot
          emoji="🌙"
          label="Evening"
          items={evening}
          onMenuPress={setMenuItem}
          onAddPress={() => router.push('/')}
        />

        {/* Empty state CTA */}
        {items.length === 0 && (
          <TouchableOpacity
            style={styles.goHomeBtn}
            onPress={() => router.push('/')}
            activeOpacity={0.85}
          >
            <Ionicons name="home-outline" size={16} color={colors.primary} />
            <Text style={styles.goHomeBtnText}>Browse meals and activities →</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* ── Shopping bar (fixed above tab bar) ── */}
      {missingCount > 0 && (
        <TouchableOpacity
          style={styles.storeBar}
          onPress={() => router.push('/shopping-list')}
          activeOpacity={0.85}
        >
          <Ionicons name="cart-outline" size={18} color={colors.primary} />
          <Text style={styles.storeBarText}>
            🛒 {missingCount} item{missingCount > 1 ? 's' : ''}
            {sourceCount > 0 ? ` across ${sourceCount} recipe${sourceCount > 1 ? 's' : ''}` : ''}
          </Text>
          <Text style={styles.storeBarLink}>View list →</Text>
        </TouchableOpacity>
      )}

      {/* ── Three-dot menu sheet ── */}
      <Modal
        visible={!!menuItem}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuItem(null)}
      >
        <View style={styles.menuContainer}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setMenuItem(null)} />
          <View style={styles.menuSheet}>
            <View style={styles.menuHandle} />
            {menuItem && (
              <Text style={styles.menuItemName} numberOfLines={1}>{menuItem.name}</Text>
            )}
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                if (menuItem) removeItem(menuItem.id);
                setMenuItem(null);
              }}
              activeOpacity={0.75}
            >
              <Ionicons name="trash-outline" size={17} color={colors.accent} />
              <Text style={[styles.menuRowText, { color: colors.accent }]}>Remove from plan</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuRow, { borderBottomWidth: 0 }]}
              onPress={() => setMenuItem(null)}
              activeOpacity={0.75}
            >
              <Ionicons name="close-outline" size={17} color={colors.textSecondary} />
              <Text style={styles.menuRowText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  topLeft: { gap: 2 },
  topTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['3xl'],
    color: colors.textPrimary,
  },
  topDate: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },

  // Scroll
  scroll: {
    paddingTop: 20,
    paddingHorizontal: space.pagePad,
    paddingBottom: 40,
    gap: 24,
  },

  // Hero
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroText: { flex: 1, gap: 4 },
  heroTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.textPrimary,
    lineHeight: 26,
  },
  heroSub: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  heroIllus: {
    fontSize: 36,
    marginTop: -2,
    marginLeft: 8,
  },

  // Time slot
  slot: { gap: 10 },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  slotEmoji: { fontSize: 16 },
  slotLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  slotLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderDefault,
  },
  cardList: { gap: 8 },

  // Empty slot
  emptySlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderDefault,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  emptySlotText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textMuted,
  },

  // Plan card
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    padding: 10,
    ...shadows.card,
  },
  thumbnail: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.lg,
    backgroundColor: colors.borderChip,
  },
  cardContent: { flex: 1, gap: 5 },
  cardName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    borderRadius: radius.md,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
  },
  metaText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  dotBtn: { padding: 4 },

  // Empty state CTA
  goHomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: colors.borderChip,
    marginTop: 4,
  },
  goHomeBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primary,
  },

  // Shopping bar
  storeBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgSurface,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
    paddingHorizontal: space.pagePad,
    paddingTop: 12,
    paddingBottom: 28,
    ...shadows.card,
  },
  storeBarText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  storeBarLink: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primary,
  },

  // Three-dot menu
  menuContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  menuSheet: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: radius['3xl'],
    borderTopRightRadius: radius['3xl'],
    paddingHorizontal: space.pagePad,
    paddingBottom: 36,
    paddingTop: 12,
  },
  menuHandle: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.borderDefault,
    alignSelf: 'center',
    marginBottom: 14,
  },
  menuItemName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 15,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
  },
  menuRowText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
});
