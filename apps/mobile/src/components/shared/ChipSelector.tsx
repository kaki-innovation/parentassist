import { View, TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, fonts, fontSizes, radius, space } from '@parentassist/config';

interface ChipOption {
  key: string;
  label: string;
  emoji?: string;
}

interface ChipSelectorProps {
  options: ChipOption[];
  selected: string[];
  onToggle: (key: string) => void;
  multiSelect?: boolean;
  style?: ViewStyle;
}

export function ChipSelector({
  options,
  selected,
  onToggle,
  multiSelect = true,
  style,
}: ChipSelectorProps) {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => {
        const isSelected = selected.includes(option.key);
        return (
          <TouchableOpacity
            key={option.key}
            onPress={() => onToggle(option.key)}
            activeOpacity={0.7}
            style={[styles.chip, isSelected && styles.chipSelected]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={option.label}
          >
            {option.emoji ? (
              <Text style={styles.emoji}>{option.emoji}</Text>
            ) : null}
            <Text style={[styles.label, isSelected && styles.labelSelected]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.gapSm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
    minHeight: 44,
    gap: 4,
  },
  chipSelected: {
    backgroundColor: colors.bgChipSelected,
    borderColor: colors.borderChip,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    fontSize: fontSizes.xl,
    fontFamily: fonts.bodyMed,
    color: colors.textSecondary,
  },
  labelSelected: {
    color: colors.primaryDark,
  },
});
