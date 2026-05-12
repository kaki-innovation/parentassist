import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { typography, spacing, radii } from '@parentassist/config';
import type { FestivalId } from '@parentassist/config';
import { FESTIVALS } from '@parentassist/config';

interface FestivalMomentCardProps {
  festivalKey: string | null;
  festivalName: string;
  festivalMoment: string;
  onPress: () => void;
}

export function FestivalMomentCard({
  festivalKey,
  festivalName,
  festivalMoment,
  onPress,
}: FestivalMomentCardProps) {
  const meta = festivalKey ? FESTIVALS[festivalKey as FestivalId] : null;
  const emoji = meta?.emoji ?? '🪔';

  return (
    <View style={styles.card}>
      <Text style={styles.emoji}>{emoji}</Text>
      <View style={styles.body}>
        <Text style={styles.moment}>{festivalMoment}</Text>
        <TouchableOpacity onPress={onPress} hitSlop={8}>
          <Text style={styles.link}>Plan for {festivalName} →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#3D1F0D',
    borderRadius: radii.lg,
    padding: spacing[4],
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  emoji: {
    fontSize: 24,
    flexShrink: 0,
  },
  body: {
    flex: 1,
    gap: spacing[2],
  },
  moment: {
    fontFamily: typography.fonts.body,
    fontSize: typography.sizes.sm,
    color: '#FFFFFF',
    lineHeight: typography.sizes.sm * 1.5,
  },
  link: {
    fontFamily: typography.fonts.bodyMedium,
    fontSize: typography.sizes.sm,
    color: '#F0B060',
  },
});
