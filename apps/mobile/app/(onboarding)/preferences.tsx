import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { CUISINES } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';
import { ChipSelector } from '../../src/components/shared/ChipSelector';
import { useOnboarding } from '../../src/hooks/useOnboarding';
import type { DietType } from '@parentassist/types';
import type { SpiceLevel, KidsSpiceLevel } from '../../src/hooks/useOnboarding';

const DIET_OPTIONS = [
  { key: 'vegetarian',     label: 'Vegetarian',    emoji: '🥦' },
  { key: 'non_vegetarian', label: 'Non-vegetarian', emoji: '🍗' },
  { key: 'eggetarian',     label: 'Eggetarian',     emoji: '🥚' },
] as const;

const ADULT_SPICE_OPTIONS = [
  { key: 'mild',      label: 'Mild 🌿' },
  { key: 'medium',    label: 'Medium 🌶️' },
  { key: 'hot',       label: 'Hot 🔥' },
  { key: 'extra_hot', label: 'Extra Hot 🌋' },
];

const KIDS_SPICE_OPTIONS = [
  { key: 'mild',   label: 'Mild 🌿' },
  { key: 'medium', label: 'Medium 🌶️' },
  { key: 'hot',    label: 'Hot 🔥' },
];

export default function PreferencesScreen() {
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>(['indian']);
  const [diet, setDiet] = useState<DietType>('vegetarian');
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('medium');
  const [spiceLevelKids, setSpiceLevelKids] = useState<KidsSpiceLevel>('mild');
  const [isSaving, setIsSaving] = useState(false);
  const { saveCuisines, saveDietAndSpice } = useOnboarding();

  const toggleCuisine = (key: string) => {
    setSelectedCuisines((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleNext = async () => {
    setIsSaving(true);
    try {
      await saveCuisines(selectedCuisines);
      await saveDietAndSpice(diet, spiceLevel, spiceLevelKids);
      router.push('/(onboarding)/kids');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Progress — step 1 of 3 */}
        <View style={styles.progress}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === 0 && styles.dotActive]} />
          ))}
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Text style={styles.stepLabel}>Step 1 of 3</Text>
          <Text style={styles.heading}>Food preferences</Text>
          <Text style={styles.subheading}>
            Tell us what your family loves to eat so we can personalise every suggestion.
          </Text>

          {/* Cuisine section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cuisines your family loves</Text>
            <Text style={styles.sectionHint}>Select as many as you like</Text>
            <ChipSelector
              options={CUISINES.map((c) => ({ key: c.key, label: `${c.emoji} ${c.label}`, emoji: '' }))}
              selected={selectedCuisines}
              onToggle={toggleCuisine}
              multiSelect
            />
          </View>

          {/* Diet section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Diet preference</Text>
            <View style={styles.dietOptions}>
              {DIET_OPTIONS.map((opt) => {
                const isSelected = diet === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setDiet(opt.key as DietType)}
                    activeOpacity={0.7}
                    style={[styles.dietCard, isSelected && styles.dietCardSelected]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={opt.label}
                  >
                    <Text style={styles.dietEmoji}>{opt.emoji}</Text>
                    <Text style={[styles.dietLabel, isSelected && styles.dietLabelSelected]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Spice sections */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your spice level</Text>
            <Text style={styles.sectionHint}>For your meals and recipes</Text>
            <ChipSelector
              options={ADULT_SPICE_OPTIONS}
              selected={[spiceLevel]}
              onToggle={(key) => setSpiceLevel(key as SpiceLevel)}
              multiSelect={false}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kids spice level</Text>
            <Text style={styles.sectionHint}>For kid-friendly recipes</Text>
            <ChipSelector
              options={KIDS_SPICE_OPTIONS}
              selected={[spiceLevelKids]}
              onToggle={(key) => setSpiceLevelKids(key as KidsSpiceLevel)}
              multiSelect={false}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label="Next — About your kids"
            onPress={handleNext}
            loading={isSaving}
          />
          <Button
            label="Skip"
            variant="ghost"
            onPress={() => router.push('/(onboarding)/kids')}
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
  dietOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  dietCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
    gap: 8,
    minHeight: 100,
  },
  dietCardSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  dietEmoji: {
    fontSize: 28,
  },
  dietLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  dietLabelSelected: {
    color: colors.primaryDark,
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
