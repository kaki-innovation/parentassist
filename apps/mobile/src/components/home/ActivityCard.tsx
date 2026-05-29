import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, palette, fonts, fontSizes, radius } from '@parentassist/config';
import { useRecipeImage } from '../../hooks/useRecipeImage';
import type { KidsActivitySuggestion } from '@parentassist/types';
import { CARD_WIDTH, CARD_IMAGE_HEIGHT } from './MealCard';

const ACTIVITY_BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';

interface ActivityCardProps {
  activity: KidsActivitySuggestion;
  onPress?: () => void;
  onSave?: () => void;
  isSaved?: boolean;
}

export function ActivityCard({ activity, onPress, onSave, isSaved = false }: ActivityCardProps) {
  const { data: image } = useRecipeImage(activity.name, 'activity', CARD_WIDTH * 3);
  const ageLabel = `Ages ${activity.ageMin}–${activity.ageMax}`;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${activity.name}, ${ageLabel}, ${activity.timeMinutes} minutes`}
    >
      {/* ── Image with overlays ── */}
      <View style={styles.imageWrap}>
        <Image
          source={image ? { uri: image.uri } : undefined}
          placeholder={ACTIVITY_BLURHASH}
          contentFit="cover"
          style={styles.image}
          transition={300}
        />

        {/* Heart — top right */}
        <TouchableOpacity
          onPress={onSave}
          style={styles.heartBtn}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remove from saved' : 'Save activity'}
        >
          <Ionicons
            name={isSaved ? 'heart' : 'heart-outline'}
            size={18}
            color={isSaved ? colors.accent : 'rgba(255,255,255,0.9)'}
          />
        </TouchableOpacity>

        {/* Photo credit */}
        {image?.credit ? (
          <Text style={styles.credit} numberOfLines={1}>{image.credit}</Text>
        ) : null}
      </View>

      {/* ── White body ── */}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{activity.name}</Text>
        <View style={styles.metaRow}>
          <View style={styles.ageTag}>
            <Text style={styles.ageTagText}>{ageLabel}</Text>
          </View>
          <Text style={styles.timeText}>{activity.timeMinutes} min</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: palette.white,
    borderRadius: radius['3xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    overflow: 'hidden',
  },
  imageWrap: {
    width: '100%',
    height: CARD_IMAGE_HEIGHT,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  credit: {
    position: 'absolute',
    bottom: 4,
    left: 6,
    fontSize: 7,
    color: 'rgba(255,255,255,0.45)',
    fontFamily: fonts.body,
    maxWidth: CARD_WIDTH * 0.75,
  },
  body: {
    padding: 10,
    paddingBottom: 10,
    backgroundColor: palette.white,
    justifyContent: 'space-between',
    flex: 1,
  },
  name: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    lineHeight: 18,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  ageTag: {
    backgroundColor: colors.accentLight,
    borderRadius: radius.md,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  ageTagText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.accentDark,
  },
  timeText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
});
