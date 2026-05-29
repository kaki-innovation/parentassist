import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@parentassist/config';
import { useUserStore } from '../src/store/user-store';
import { supabase } from '../src/lib/supabase';

/**
 * Entry point — checks session + onboarding status and redirects appropriately.
 *
 * Routes:
 *   No session         → /(auth)/welcome
 *   Session, no onboarding → /(onboarding)/welcome
 *   Session, onboarded  → /(app)
 */
export default function IndexScreen() {
  const session = useUserStore((s) => s.session);
  const isLoading = useUserStore((s) => s.isLoading);
  const setOnboardingDone = useUserStore((s) => s.setOnboardingDone);

  useEffect(() => {
    if (isLoading) return;

    if (!session) {
      router.replace('/(auth)/welcome');
      return;
    }

    // Session exists — check onboarding status from DB
    supabase
      .from('users')
      .select('onboarding_done')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          // User row not yet written (race on first sign-up) — go to onboarding
          router.replace('/(onboarding)/welcome');
          return;
        }
        if (data.onboarding_done) {
          setOnboardingDone(true);
          router.replace('/(app)');
        } else {
          router.replace('/(onboarding)/welcome');
        }
      });
  }, [session, isLoading, setOnboardingDone]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgApp,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
