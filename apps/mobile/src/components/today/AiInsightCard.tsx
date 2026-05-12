import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, radii, shadows } from '@parentassist/config';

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
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#EAD9CC',
    borderRadius: radii.lg,
    padding: spacing[4],
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    ...shadows.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.saffron[100],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: {
    fontSize: 16,
  },
  nudge: {
    flex: 1,
    fontFamily: typography.fonts.body,
    fontSize: typography.sizes.sm,
    color: '#4A2E1A',
    lineHeight: typography.sizes.sm * typography.lineHeights.relaxed,
  },
});
