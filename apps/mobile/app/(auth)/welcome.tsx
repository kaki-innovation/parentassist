import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';

const FEATURE_HIGHLIGHTS = [
  { emoji: '🍛', title: 'Meals', desc: 'Recipes the whole family loves' },
  { emoji: '🎨', title: 'Kids', desc: 'Age-safe activities to keep them busy' },
  { emoji: '🪔', title: 'Festivals', desc: 'Diwali, Holi & more — fully planned' },
];

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.logoMark}>
            <Text style={styles.logoEmoji}>🌸</Text>
          </View>
          <Text style={styles.appName}>ParentAssist</Text>
          <Text style={styles.tagline}>Less thinking, more doing ✨</Text>
          <Text style={styles.subtitle}>
            AI-powered help for families — meals, kids, festivals.
          </Text>
        </View>

        {/* Feature highlights */}
        <View style={styles.features}>
          {FEATURE_HIGHLIGHTS.map((f) => (
            <View key={f.title} style={styles.featureCard}>
              <Text style={styles.featureEmoji}>{f.emoji}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* CTAs */}
        <View style={styles.actions}>
          <Button
            label="Let's get started"
            onPress={() => router.push('/(auth)/sign-up')}
          />
          <Button
            label="I already have an account"
            variant="ghost"
            onPress={() => router.push('/(auth)/sign-in')}
            style={styles.signInBtn}
          />
        </View>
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
    paddingHorizontal: 15,
    paddingTop: 16,
    paddingBottom: 12,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    paddingTop: 8,
  },
  logoMark: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoEmoji: {
    fontSize: 40,
  },
  appName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['5xl'],
    color: colors.primary,
    marginBottom: 2,
  },
  tagline: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: fontSizes.xl * 1.5,
  },
  features: {
    gap: 6,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgSurface,
    borderRadius: radius.xl,
    padding: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.borderDefault,
  },
  featureEmoji: {
    fontSize: 32,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xl,
    color: colors.textPrimary,
    marginBottom: 1,
  },
  featureDesc: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  actions: {
    gap: 4,
  },
  signInBtn: {
    marginTop: 2,
  },
});
