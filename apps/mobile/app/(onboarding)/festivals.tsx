import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';
import { ChipSelector } from '../../src/components/shared/ChipSelector';
import { useOnboarding, FESTIVAL_OPTIONS } from '../../src/hooks/useOnboarding';

export default function FestivalsScreen() {
  const [selected, setSelected] = useState<string[]>(['diwali', 'holi']);
  const { saveFestivalsAndComplete, isSaving } = useOnboarding();

  const toggleFestival = (key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleDone = async () => {
    try {
      await saveFestivalsAndComplete(selected);
      router.replace('/(app)');
    } catch {
      Alert.alert('Something went wrong', 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Progress — all 3 dots active on final step */}
        <View style={styles.progress}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, styles.dotActive]} />
          ))}
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Text style={styles.stepLabel}>Step 3 of 3</Text>
          <Text style={styles.heading}>Which festivals do you celebrate?</Text>
          <Text style={styles.subheading}>
            We'll start planning 18 days before each one — food, crafts, decor, and kids' activities.
          </Text>

          <View style={styles.section}>
            <ChipSelector
              options={[...FESTIVAL_OPTIONS]}
              selected={selected}
              onToggle={toggleFestival}
              multiSelect
            />
          </View>

          <View style={styles.callout}>
            <Text style={styles.calloutEmoji}>🗓️</Text>
            <View style={styles.calloutText}>
              <Text style={styles.calloutTitle}>Planning starts 18 days before</Text>
              <Text style={styles.calloutDesc}>
                You'll get shopping lists, recipes and activity ideas right when you need them.
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label="Start using ParentAssist ✨"
            onPress={handleDone}
            loading={isSaving}
          />
          <Button
            label="Skip festivals for now"
            variant="ghost"
            onPress={async () => {
              try {
                await saveFestivalsAndComplete([]);
                router.replace('/(app)');
              } catch {
                Alert.alert('Something went wrong', 'Please try again.');
              }
            }}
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
  callout: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.xl,
    padding: 16,
    gap: 12,
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  calloutEmoji: {
    fontSize: 24,
    marginTop: 2,
  },
  calloutText: { flex: 1 },
  calloutTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xl,
    color: colors.primaryDark,
    marginBottom: 4,
  },
  calloutDesc: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.primaryDark,
    lineHeight: 18,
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
