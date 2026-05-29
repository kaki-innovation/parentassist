import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { useFilterStore } from '../../store/filter-store';

const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack',
};
const TIME_LABELS: Record<string, string> = {
  '15min': '15 min', '30min': '30 min', more: 'More time',
};

interface RefreshBlockProps {
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

export function RefreshBlock({ isRefreshing = false, onRefresh }: RefreshBlockProps) {
  const mealType = useFilterStore((s) => s.mealType);
  const timeFilter = useFilterStore((s) => s.timeFilter);
  const selectedCuisine = useFilterStore((s) => s.selectedCuisine);

  const handlePress = () => {
    if (isRefreshing) return;
    onRefresh?.();
  };

  const parts: string[] = [];
  if (selectedCuisine) parts.push(selectedCuisine.charAt(0).toUpperCase() + selectedCuisine.slice(1).replace('_', ' '));
  parts.push(MEAL_LABELS[mealType] ?? mealType);
  if (timeFilter !== '30min') parts.push(TIME_LABELS[timeFilter] ?? timeFilter);
  const filterSummary = parts.join(' · ');

  return (
    <View style={styles.container}>
      {/* Left: icon + text */}
      <View style={styles.left}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={14} color="#FFFFFF" />
        </View>
        <View style={styles.textGroup}>
          <Text style={styles.title}>Not feeling these?</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            Showing {filterSummary}
          </Text>
        </View>
      </View>

      {/* Right: refresh button */}
      <TouchableOpacity
        onPress={handlePress}
        disabled={isRefreshing}
        activeOpacity={0.8}
        style={[styles.button, isRefreshing && styles.buttonDisabled]}
        accessibilityRole="button"
        accessibilityLabel={isRefreshing ? 'Asking AI' : 'Refresh with AI'}
        accessibilityState={{ disabled: isRefreshing }}
      >
        {isRefreshing ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Ionicons name="refresh" size={12} color="#FFFFFF" />
        )}
        <Text style={styles.buttonText}>{isRefreshing ? 'Asking AI…' : 'Refresh'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 15,
    marginBottom: 10,
    backgroundColor: colors.primaryLight,
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    borderRadius: radius['2xl'],
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primaryDark,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: fontSizes.base,
    color: colors.textSecondary,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexShrink: 0,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: '#FFFFFF',
  },
});
