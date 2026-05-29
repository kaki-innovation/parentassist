import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';
import { ChipSelector } from '../../src/components/shared/ChipSelector';
import { useOnboarding } from '../../src/hooks/useOnboarding';
import type { KidsAgeGroup, CookingTime } from '../../src/hooks/useOnboarding';

const AGE_OPTIONS = [
  { key: '2-4',   label: '2–4 years',   emoji: '🧸' },
  { key: '5-7',   label: '5–7 years',   emoji: '🎒' },
  { key: '8-10',  label: '8–10 years',  emoji: '⚽' },
  { key: 'mixed', label: 'Mixed ages',  emoji: '👨‍👩‍👧‍👦' },
];

const COOKING_OPTIONS = [
  { key: 'under_30', label: 'Under 30 min', emoji: '⚡' },
  { key: 'more_time', label: 'More time on weekends', emoji: '🍳' },
];

export default function KidsScreen() {
  const [ageGroups, setAgeGroups] = useState<KidsAgeGroup[]>([]);
  const [cookingTime, setCookingTime] = useState<CookingTime>('under_30');
  const [isSaving, setIsSaving] = useState(false);
  const { saveKidsAndCooking } = useOnboarding();

  const toggleAge = (key: string) => {
    const k = key as KidsAgeGroup;
    setAgeGroups((prev) =>
      prev.includes(k) ? prev.filter((a) => a !== k) : [...prev, k],
    );
  };

  const handleNext = async () => {
    setIsSaving(true);
    try {
      await saveKidsAndCooking(ageGroups, cookingTime);
      router.push('/(onboarding)/festivals');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Progress — step 2 of 3 */}
        <View style={styles.progress}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i <= 1 && styles.dotActive]} />
          ))}
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Text style={styles.stepLabel}>Step 2 of 3</Text>
          <Text style={styles.heading}>Tell us about your kids</Text>
          <Text style={styles.subheading}>
            We'll suggest age-safe activities and recipes they can help with.
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kids' age groups</Text>
            <Text style={styles.sectionHint}>Select all that apply — or skip if no kids yet</Text>
            <ChipSelector
              options={AGE_OPTIONS}
              selected={ageGroups}
              onToggle={toggleAge}
              multiSelect
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How much time do you usually have to cook?</Text>
            <ChipSelector
              options={COOKING_OPTIONS}
              selected={[cookingTime]}
              onToggle={(key) => setCookingTime(key as CookingTime)}
              multiSelect={false}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label="Next — Festivals"
            onPress={handleNext}
            loading={isSaving}
          />
          <Button
            label="Skip for now"
            variant="ghost"
            onPress={() => router.push('/(onboarding)/festivals')}
            style={styles.skipBtn}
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
    paddingTop: 24,
    paddingBottom: 32,
  },
  progress: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
    paddingHorizontal: 24,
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
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  stepLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.primary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heading: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['6xl'],
    color: colors.textPrimary,
    marginBottom: 8,
    lineHeight: 32,
  },
  subheading: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.textSecondary,
    marginBottom: 24,
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sectionHint: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textMuted,
    marginBottom: 12,
  },
  footer: {
    paddingHorizontal: 24,
    gap: 8,
    marginTop: 16,
  },
  skipBtn: {
    marginTop: 4,
  },
});
