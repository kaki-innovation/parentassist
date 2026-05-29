import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, fonts, fontSizes, radius, space } from '@parentassist/config';
import { useFilterStore, type MealType, type TimeFilter } from '../../store/filter-store';
import { useUserStore } from '../../store/user-store';

const MEAL_OPTIONS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch',     label: 'Lunch' },
  { key: 'dinner',    label: 'Dinner' },
  { key: 'snack',     label: 'Snack' },
];

const TIME_OPTIONS: { key: TimeFilter; label: string }[] = [
  { key: '15min', label: '15 min' },
  { key: '30min', label: '30 min' },
  { key: 'more',  label: 'More time' },
];

const MOOD_OPTIONS = [
  { key: 'lazy',    label: 'Lazy evening' },
  { key: 'comfort', label: 'Comfort food' },
  { key: 'healthy', label: 'Healthy' },
  { key: 'special', label: 'Special' },
];

interface ChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
  locked?: boolean;
}

function Chip({ label, isActive, onPress, locked = false }: ChipProps) {
  return (
    <TouchableOpacity
      onPress={locked ? undefined : onPress}
      activeOpacity={locked ? 1 : 0.75}
      style={[styles.chip, isActive && styles.chipActive]}
      accessibilityRole={locked ? 'text' : 'button'}
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={label + (locked ? ', locked by your preferences' : '')}
    >
      <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function SmartFilters() {
  const mealType  = useFilterStore((s) => s.mealType);
  const diet      = useFilterStore((s) => s.diet);
  const timeFilter = useFilterStore((s) => s.timeFilter);
  const mood      = useFilterStore((s) => s.mood);
  const setMealType  = useFilterStore((s) => s.setMealType);
  const setDiet      = useFilterStore((s) => s.setDiet);
  const setTimeFilter = useFilterStore((s) => s.setTimeFilter);
  const setMood      = useFilterStore((s) => s.setMood);

  const dietPreference = useUserStore((s) => s.dietPreference);
  const isProfileLoading = dietPreference === null;
  const isVegetarian = isProfileLoading
    ? true
    : dietPreference === 'vegetarian' || dietPreference === 'vegan' || dietPreference === 'jain';

  const dietChips = (() => {
    if (!isProfileLoading && dietPreference === 'eggetarian') {
      return [{ key: 'veg', label: 'Veg' }, { key: 'eggs', label: 'Eggs ok' }];
    }
    if (!isProfileLoading && dietPreference === 'non_vegetarian') {
      return [{ key: 'veg', label: 'Veg' }, { key: 'non-veg', label: 'Non-veg' }];
    }
    return [{ key: 'veg', label: '🥦 Veg' }];
  })();

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Meal</Text>
        <View style={styles.chips}>
          {MEAL_OPTIONS.map((opt) => (
            <Chip key={opt.key} label={opt.label} isActive={mealType === opt.key} onPress={() => setMealType(opt.key)} />
          ))}
        </View>
      </View>

      <View style={styles.row}>
        <Text style={styles.rowLabel}>Diet &amp; time</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dietTimeRow}>
          {dietChips.map((opt) => (
            <Chip key={opt.key} label={opt.label} isActive={isVegetarian ? true : diet === opt.key} onPress={() => setDiet(opt.key)} locked={isVegetarian} />
          ))}
          {TIME_OPTIONS.map((opt) => (
            <Chip key={opt.key} label={opt.label} isActive={timeFilter === opt.key} onPress={() => setTimeFilter(opt.key)} />
          ))}
        </ScrollView>
        {isVegetarian ? (
          <View style={styles.memoryPill}>
            <Text style={styles.memoryText}>Showing veg only · set in your preferences</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.row}>
        <Text style={styles.rowLabel}>Mood</Text>
        <View style={styles.chips}>
          {MOOD_OPTIONS.map((opt) => (
            <Chip key={opt.key} label={opt.label} isActive={mood === opt.key} onPress={() => setMood(opt.key)} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  row: { gap: 8 },
  rowLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gapSm },
  dietTimeRow: { flexDirection: 'row', alignItems: 'center', gap: space.gapSm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.bgChipSelected,
    borderColor: colors.borderChip,
  },
  chipText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primaryDark,
  },
  memoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  memoryText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.primaryDark,
  },
});
