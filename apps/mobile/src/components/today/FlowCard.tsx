import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts, fontSizes, radius } from '@parentassist/config';
import { useRecipeImage } from '../../hooks/useRecipeImage';

export type SlotType = 'morning' | 'afternoon' | 'evening';

const SLOT_LABELS: Record<SlotType, string> = {
  morning: 'MORNING',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
};

// Softer Coastal Market gradient colours per slot (spec: #E8D4A8, #B0CAD8, #A8C4A8)
const SLOT_GRADIENTS: Record<SlotType, [string, string]> = {
  morning:   ['#EAD8A8', '#D4B870'],
  afternoon: ['#B0CAD8', '#7AAAC4'],
  evening:   ['#A8C4A8', '#78A878'],
};

interface FlowCardProps {
  slot: SlotType;
  emoji: string;
  title: string;
  hint: string;
  imageName: string | null;
  imageCategory: 'meal' | 'activity';
  onPress: () => void;
}

const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';

export function FlowCard({ slot, emoji, title, hint, imageName, imageCategory, onPress }: FlowCardProps) {
  const gradientColors = SLOT_GRADIENTS[slot];
  const { data: imageData } = useRecipeImage(imageName ?? '__none__', imageCategory);
  const hasImage = !!imageName && !!imageData?.uri;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={styles.card}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {hasImage && (
        <Image
          source={{ uri: imageData!.uri }}
          placeholder={BLURHASH}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.52)']}
        start={{ x: 0, y: 0.3 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        <Text style={styles.slotLabel}>{SLOT_LABELS[slot]}</Text>
        <Text style={styles.title} numberOfLines={1}>{emoji} {title}</Text>
        <Text style={styles.hint} numberOfLines={1}>{hint}</Text>
      </View>

      {hasImage && imageData?.credit && (
        <Text style={styles.credit}>Photo by {imageData.credit}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 130,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 4,
  },
  slotLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.72)',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: '#FFFFFF',
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: fontSizes.base,
    color: 'rgba(255,255,255,0.8)',
  },
  credit: {
    position: 'absolute',
    bottom: 4,
    right: 12,
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: 'rgba(255,255,255,0.45)',
  },
});
