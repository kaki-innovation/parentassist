import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import type { FestivalId } from '@parentassist/config';
import { FESTIVALS } from '@parentassist/config';

interface FestivalMomentCardProps {
  festivalKey: string | null;
  festivalName: string;
  festivalMoment: string;
  onPress: () => void;
}

export function FestivalMomentCard({ festivalKey, festivalName, festivalMoment, onPress }: FestivalMomentCardProps) {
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
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.borderChip,
    borderRadius: radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  emoji: {
    fontSize: 24,
    flexShrink: 0,
  },
  body: {
    flex: 1,
    gap: 8,
  },
  moment: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.primaryDark,
    lineHeight: fontSizes.lg * 1.5,
  },
  link: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.primary,
  },
});
