import { useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, radius, space, shadows } from '@parentassist/config';
import { CUISINES } from '@parentassist/config';
import { useFilterStore, type MealType, type TimeFilter } from '../../store/filter-store';

const MEAL_OPTIONS: { key: MealType; label: string; emoji: string }[] = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { key: 'lunch',     label: 'Lunch',     emoji: '☀️' },
  { key: 'dinner',    label: 'Dinner',    emoji: '🌙' },
  { key: 'snack',     label: 'Snack',     emoji: '🍎' },
];

const TIME_OPTIONS: { key: TimeFilter; label: string; emoji: string }[] = [
  { key: '15min', label: '15 min',    emoji: '⚡' },
  { key: '30min', label: '30 min',    emoji: '⏱' },
  { key: 'more',  label: 'More time', emoji: '🍳' },
];

const MOOD_OPTIONS = [
  { key: 'comfort', label: 'Comfort food', emoji: '🫕' },
  { key: 'lazy',    label: 'Lazy evening',  emoji: '🛋️' },
  { key: 'healthy', label: 'Healthy',        emoji: '🥗' },
  { key: 'special', label: 'Special',        emoji: '✨' },
];

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
}

interface ChipRowProps {
  label: string;
  options: { key: string; label: string; emoji: string }[];
  activeKey: string | null;
  onSelect: (key: string) => void;
}

function ChipRow({ label, options, activeKey, onSelect }: ChipRowProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
        {options.map((opt) => {
          const active = activeKey === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => onSelect(opt.key)}
              activeOpacity={0.75}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={styles.chipEmoji}>{opt.emoji}</Text>
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{opt.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function FilterSheet({ visible, onClose }: FilterSheetProps) {
  const slideAnim = useRef(new Animated.Value(400)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const mealType       = useFilterStore((s) => s.mealType);
  const timeFilter     = useFilterStore((s) => s.timeFilter);
  const mood           = useFilterStore((s) => s.mood);
  const selectedCuisine = useFilterStore((s) => s.selectedCuisine);
  const setMealType       = useFilterStore((s) => s.setMealType);
  const setTimeFilter     = useFilterStore((s) => s.setTimeFilter);
  const setMood           = useFilterStore((s) => s.setMood);
  const setSelectedCuisine = useFilterStore((s) => s.setSelectedCuisine);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 260 }),
        Animated.timing(overlayAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 400, duration: 220, useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, slideAnim, overlayAnim]);

  function handleClearAll() {
    setMealType('breakfast');
    setTimeFilter('30min');
    setMood('comfort');
    setSelectedCuisine(null);
  }

  const hasActiveFilters =
    mealType !== 'breakfast' || timeFilter !== '30min' || mood !== 'comfort' || selectedCuisine !== null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View style={[styles.overlay, { opacity: overlayAnim }]}>
        <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} />
      </Animated.View>

      <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Filter meals</Text>
          <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close filters">
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <ChipRow
            label="Cuisine"
            options={CUISINES.map((c) => ({ key: c.key, label: c.label, emoji: c.emoji }))}
            activeKey={selectedCuisine}
            onSelect={(key) => setSelectedCuisine(selectedCuisine === key ? null : key)}
          />
          <ChipRow
            label="Meal type"
            options={MEAL_OPTIONS}
            activeKey={mealType}
            onSelect={(key) => setMealType(key as MealType)}
          />
          <ChipRow
            label="Time available"
            options={TIME_OPTIONS}
            activeKey={timeFilter}
            onSelect={(key) => setTimeFilter(key as TimeFilter)}
          />
          <ChipRow
            label="Mood"
            options={MOOD_OPTIONS}
            activeKey={mood}
            onSelect={(key) => setMood(key)}
          />
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          {hasActiveFilters ? (
            <TouchableOpacity onPress={handleClearAll} style={styles.clearAll} accessibilityRole="button">
              <Text style={styles.clearAllText}>Clear all</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={onClose} style={styles.applyBtn} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.applyText}>Apply filters</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(46,41,37,0.45)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    maxHeight: '85%',
    ...shadows.card,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.borderDefault,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  title: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  content: {
    paddingVertical: 8,
    gap: 4,
  },
  section: {
    paddingHorizontal: space.pagePad,
    paddingVertical: 10,
    gap: 8,
  },
  sectionLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  chipScroll: {
    flexDirection: 'row',
    gap: space.gapSm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgApp,
    minHeight: 36,
  },
  chipActive: {
    backgroundColor: colors.bgChipSelected,
    borderColor: colors.borderChip,
  },
  chipEmoji: {
    fontSize: 13,
  },
  chipLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  chipLabelActive: {
    color: colors.primaryDark,
  },
  footer: {
    paddingHorizontal: space.pagePad,
    paddingTop: 12,
    gap: 8,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    ...shadows.button,
  },
  applyText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textOnPrimary,
  },
  clearAll: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  clearAllText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textMuted,
  },
});
