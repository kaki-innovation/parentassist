import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, space, radius } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';

const STEPS = [
  { emoji: '🍳', text: 'Food preferences — cuisines, diet & spice' },
  { emoji: '👶', text: "About your kids" },
  { emoji: '🪔', text: 'Pick your favourite festivals' },
];

export default function OnboardingWelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Progress indicator */}
        <View style={styles.progress}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === 0 && styles.dotActive]} />
          ))}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.heroIcon}>
            <Text style={styles.heroEmoji}>🌸</Text>
          </View>

          <Text style={styles.heading}>Let's set up your{'\n'}ParentAssist</Text>
          <Text style={styles.subheading}>
            3 quick questions so we can personalise everything for your family.
          </Text>

          <View style={styles.stepList}>
            {STEPS.map((step, idx) => (
              <View key={idx} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepEmoji}>{step.emoji}</Text>
                </View>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </View>
        </View>

        <Button
          label="Let's get started"
          onPress={() => router.push('/(onboarding)/preferences')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },
  container: {
    flex: 1,
    paddingHorizontal: space.pagePad,
    paddingTop: space[6],
    paddingBottom: space[8],
  },
  progress: {
    flexDirection: 'row',
    gap: space[2],
    marginBottom: space[8],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.borderDefault,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  heroIcon: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[6],
  },
  heroEmoji: {
    fontSize: 44,
  },
  heading: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    marginBottom: space[3],
    lineHeight: fontSizes['2xl'] * 1.25,
  },
  subheading: {
    fontFamily: fonts.body,
    fontSize: fontSizes.base,
    color: colors.textSecondary,
    marginBottom: space[8],
    lineHeight: fontSizes.base * 1.5,
  },
  stepList: {
    gap: space[4],
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  stepNumber: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepEmoji: {
    fontSize: 24,
  },
  stepText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.base,
    color: colors.textPrimary,
    flex: 1,
  },
});
