import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, components } from '@parentassist/config';

export function VoiceBar() {
  return (
    <TouchableOpacity
      onPress={() => router.push('/(app)/voice?mode=general')}
      activeOpacity={0.85}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel="Ask me anything. Tap to speak."
    >
      <View style={styles.micButton}>
        <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.textOnPrimary} />
      </View>
      <View style={styles.textGroup}>
        <Text style={styles.label}>Chat with your family AI</Text>
        <Text style={styles.hint}>Meals · Kids activities · Festivals</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    ...components.voiceBar,
  },
  micButton: {
    ...components.voiceMic,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
});
