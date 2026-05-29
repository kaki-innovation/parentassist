import { TouchableOpacity, View, Text, StyleSheet, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, palette, fonts, fontSizes, radius, space } from '@parentassist/config';
import { useRecipeImage } from '../../hooks/useRecipeImage';

const FOOD_BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const CARD_WIDTH = Math.floor((SCREEN_WIDTH - space.pagePad * 2 - space.gap) / 2);
export const CARD_IMAGE_HEIGHT = Math.round(CARD_WIDTH * 0.75); // 4:3 aspect ratio
export const CARD_BODY_HEIGHT = 72;                             // name (2 lines) + meta row + padding
export const CARD_HEIGHT = CARD_IMAGE_HEIGHT + CARD_BODY_HEIGHT; // for SkeletonCard + FlatList height

export interface DishData {
  name: string;
  time: string;           // "20 min"
  isVeg: boolean;
  description?: string;
  isAIPick?: boolean;
  timeMinutes?: number;
  moodTags?: string[];
  kidsRating?: 'loved' | 'liked' | 'neutral';
  allergyNote?: string;
  cuisine?: string;
}

interface MealCardProps {
  dish: DishData;
  onPress?: () => void;
  onSave?: () => void;
  isSaved?: boolean;
}

export function MealCard({ dish, onPress, onSave, isSaved = false }: MealCardProps) {
  const { data: image } = useRecipeImage(dish.name, 'meal', CARD_WIDTH * 3);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${dish.name}, ${dish.time}, ${dish.isVeg ? 'Vegetarian' : 'Non-vegetarian'}`}
    >
      {/* ── Image with overlays ── */}
      <View style={styles.imageWrap}>
        <Image
          source={image ? { uri: image.uri } : undefined}
          placeholder={FOOD_BLURHASH}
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
          accessibilityLabel={isSaved ? 'Remove from saved' : 'Save recipe'}
        >
          <Ionicons
            name={isSaved ? 'heart' : 'heart-outline'}
            size={18}
            color={isSaved ? colors.accent : 'rgba(255,255,255,0.9)'}
          />
        </TouchableOpacity>

        {/* AI pick badge — top left */}
        {dish.isAIPick ? (
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>✨ AI pick</Text>
          </View>
        ) : null}

        {/* Photo credit */}
        {image?.credit ? (
          <Text style={styles.credit} numberOfLines={1}>{image.credit}</Text>
        ) : null}
      </View>

      {/* ── White body ── */}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{dish.name}</Text>
        <View style={styles.metaRow}>
          <View style={styles.vegWrap}>
            <View style={styles.vegDotOuter}>
              <View style={[styles.vegDotInner, { backgroundColor: dish.isVeg ? colors.vegGreen : colors.accent }]} />
            </View>
            <Text style={styles.metaText}>{dish.isVeg ? 'Veg' : 'Non-veg'}</Text>
          </View>
          <Text style={styles.metaText}>{dish.time}</Text>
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
  aiBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(221,170,85,0.93)',
    borderRadius: radius.md,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  aiBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textPrimary,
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
  vegWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vegDotOuter: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.vegGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegDotInner: {
    width: 4,
    height: 4,
    borderRadius: radius.full,
  },
  metaText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
});
