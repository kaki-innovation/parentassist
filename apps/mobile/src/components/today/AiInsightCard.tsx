import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, fontSizes, radius, shadows } from '@parentassist/config';

interface AiInsightCardProps {
  nudge: string;
}

export function AiInsightCard({ nudge }: AiInsightCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <Text style={styles.iconText}>✨</Text>
      </View>
      <Text style={styles.nudge}>{nudge}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.borderChip,
    borderRadius: radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    ...shadows.card,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: {
    fontSize: 16,
  },
  nudge: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.primaryDark,
    lineHeight: fontSizes.lg * 1.6,
  },
});
