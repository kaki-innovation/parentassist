import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import type { KidsActivitySuggestion, KidsActivitySupervisionLevel } from '@parentassist/types';
import { useRecipeImage } from '../../hooks/useRecipeImage';
import { fonts } from '@parentassist/config';

const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';

interface Props {
  activity: KidsActivitySuggestion;
  onPress: (activity: KidsActivitySuggestion) => void;
}

function supervisionBadgeStyle(level: KidsActivitySupervisionLevel): {
  bg: string;
  label: string;
} {
  switch (level) {
    case 'independent':
      return { bg: 'rgba(39,114,10,0.85)', label: '✅ Solo' };
    case 'light':
      return { bg: 'rgba(36,104,160,0.85)', label: '👁 Light' };
    case 'close':
      return { bg: 'rgba(200,90,32,0.85)', label: '👐 Close' };
    case 'adult_only':
      return { bg: 'rgba(162,45,45,0.85)', label: '⚠️ Adult' };
  }
}

export function ActivityCard({ activity, onPress }: Props) {
  const imageQuery = `${activity.name} children ${activity.setting === 'either' ? 'activity' : activity.setting}`;
  const { data: imageData } = useRecipeImage(imageQuery, 'activity');
  const badge = supervisionBadgeStyle(activity.supervisionLevel);
  const isAdultOnly = activity.supervisionLevel === 'adult_only';

  return (
    <TouchableOpacity
      style={[styles.card, isAdultOnly && styles.adultOnlyCard]}
      onPress={() => onPress(activity)}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: imageData?.uri }}
        placeholder={BLURHASH}
        contentFit="cover"
        style={StyleSheet.absoluteFillObject}
        transition={200}
      />
      {imageData?.credit ? (
        <Text style={styles.imageCredit}>Photo: {imageData.credit}</Text>
      ) : null}

      {/* Gradient overlay at bottom */}
      <View style={styles.gradient} />

      {/* Supervision badge — always visible, top-left */}
      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
        <Text style={styles.badgeText}>{badge.label}</Text>
      </View>

      {/* Age badge — top-right */}
      <View style={styles.ageBadge}>
        <Text style={styles.badgeText}>
          Ages {activity.ageMin}-{activity.ageMax}
        </Text>
      </View>

      {/* Activity name and meta — bottom */}
      <View style={styles.cardContent}>
        <Text style={styles.activityName} numberOfLines={2}>
          {activity.name}
        </Text>
        <Text style={styles.activityMeta}>
          {activity.timeMinutes} min ·{' '}
          {activity.setting.charAt(0).toUpperCase() + activity.setting.slice(1)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 148,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#EAE0D8',
  },
  adultOnlyCard: {
    backgroundColor: 'rgba(200,90,32,0.1)',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    // Simulated gradient via layered opacity
    backgroundColor: 'rgba(0,0,0,0.65)',
    // Use a linear gradient if expo-linear-gradient is available
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ageBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  badgeText: {
    fontFamily: fonts.body,
    fontSize: 9,
    color: 'white',
    fontWeight: '600',
  },
  cardContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  activityName: {
    fontFamily: fonts.bodyMed,
    fontSize: 12,
    fontWeight: '500',
    color: 'white',
    marginBottom: 2,
  },
  activityMeta: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: 'rgba(255,255,255,0.78)',
  },
  imageCredit: {
    position: 'absolute',
    bottom: 2,
    right: 6,
    fontFamily: fonts.body,
    fontSize: 7,
    color: 'rgba(255,255,255,0.45)',
  },
});
