/**
 * FlowCard — one of the three Today screen flow cards (morning/afternoon/evening).
 * Requires: npx expo install expo-linear-gradient
 */

import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { typography, spacing, radii } from '@parentassist/config';
import { useRecipeImage } from '../../hooks/useRecipeImage';

export type SlotType = 'morning' | 'afternoon' | 'evening';

const SLOT_LABELS: Record<SlotType, string> = {
  morning: 'MORNING',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
};

// Gradient start/end colours per slot
const SLOT_GRADIENTS: Record<SlotType, [string, string]> = {
  morning: ['#F4C888', '#E8A848'],
  afternoon: ['#88B8E8', '#5890C8'],
  evening: ['#88C890', '#48A858'],
};

interface FlowCardProps {
  slot: SlotType;
  emoji: string;
  title: string;
  hint: string;
  imageName: string | null;    // passed to useRecipeImage — null = no image attempt
  imageCategory: 'meal' | 'activity';
  onPress: () => void;
}

const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';

export function FlowCard({
  slot,
  emoji,
  title,
  hint,
  imageName,
  imageCategory,
  onPress,
}: FlowCardProps) {
  const gradientColors = SLOT_GRADIENTS[slot];
  const { data: imageData } = useRecipeImage(imageName ?? '__none__', imageCategory);
  const hasImage = !!imageName && !!imageData?.uri;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={styles.card}>
      {/* Base gradient — always visible */}
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Photo overlay if available */}
      {hasImage && (
        <Image
          source={{ uri: imageData!.uri }}
          placeholder={BLURHASH}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Dark gradient over image/background for legible text */}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']}
        start={{ x: 0, y: 0.3 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Card content */}
      <View style={styles.content}>
        <Text style={styles.slotLabel}>{SLOT_LABELS[slot]}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {emoji} {title}
        </Text>
        <Text style={styles.hint} numberOfLines={1}>{hint}</Text>
      </View>

      {/* Unsplash attribution — shown only when image loaded */}
      {hasImage && imageData?.credit && (
        <Text style={styles.credit}>Photo by {imageData.credit}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 130,
    borderRadius: radii['2xl'],
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[1],
  },
  slotLabel: {
    fontFamily: typography.fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    fontFamily: typography.fonts.bodyMedium,
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  hint: {
    fontFamily: typography.fonts.body,
    fontSize: 11,
    color: 'rgba(255,255,255,0.78)',
  },
  credit: {
    position: 'absolute',
    bottom: 4,
    right: spacing[3],
    fontFamily: typography.fonts.body,
    fontSize: 8,
    color: 'rgba(255,255,255,0.45)',
  },
});
