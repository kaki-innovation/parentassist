import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, fontSizes, radius } from '@parentassist/config';
import { Button } from '../../src/components/shared/Button';
import { useAuth } from '../../src/hooks/useAuth';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, signInWithGoogle, isLoading, error, clearError } = useAuth();

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) return;
    const result = await signIn(email.trim(), password);
    if (result.success) {
      router.replace('/');
    }
  };

  const handleGoogle = async () => {
    const result = await signInWithGoogle();
    if (result.success) {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.heading}>Welcome back</Text>
          <Text style={styles.subheading}>Sign in to continue</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(v) => { clearError(); setEmail(v); }}
                placeholder="you@email.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={(v) => { clearError(); setPassword(v); }}
                placeholder="Your password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
              />
            </View>

            <Button
              label="Sign in"
              onPress={handleSignIn}
              loading={isLoading}
              disabled={!email.trim() || !password.trim()}
              style={styles.submitBtn}
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <Button
              label="Continue with Google"
              onPress={handleGoogle}
              variant="secondary"
              loading={isLoading}
            />
          </View>

          <TouchableOpacity
            onPress={() => router.replace('/(auth)/sign-up')}
            style={styles.signUpLink}
          >
            <Text style={styles.signUpText}>
              New here?{' '}
              <Text style={styles.signUpTextBold}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },
  kav: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingTop: 8,
    paddingBottom: 16,
  },
  back: {
    marginBottom: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.primary,
  },
  heading: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['4xl'],
    color: colors.textPrimary,
    marginBottom: 2,
  },
  subheading: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: colors.errorLight,
    borderRadius: radius.lg,
    padding: 6,
    marginBottom: 8,
  },
  errorText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.error,
  },
  form: {
    gap: 8,
  },
  field: {
    gap: 2,
  },
  label: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  input: {
    height: 52,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
    paddingHorizontal: 8,
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.textPrimary,
  },
  submitBtn: {
    marginTop: 4,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderDefault,
  },
  dividerText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textMuted,
  },
  signUpLink: {
    alignItems: 'center',
    marginTop: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  signUpText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xl,
    color: colors.textSecondary,
  },
  signUpTextBold: {
    fontFamily: fonts.bodyMed,
    color: colors.primary,
  },
});
