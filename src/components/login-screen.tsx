import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

type Mode = 'signin' | 'signup';

export function LoginScreen() {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim() || !password) {
      setMessage('Enter your email and password.');
      return;
    }
    setBusy(true);
    setMessage(null);

    try {
      const { data, error } =
        mode === 'signin'
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({ email: email.trim(), password });

      if (error) {
        setMessage(
          error.message.includes('rate limit')
            ? 'Too many confirmation emails. Turn off "Confirm email" in Supabase → Authentication → Email, or wait an hour.'
            : error.message
        );
      } else if (mode === 'signup' && !data.session) {
        setMessage('Account created. Check your email to confirm, then sign in.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Network error. Check your connection.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="subtitle">VibeRoom</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {mode === 'signin' ? 'Sign in to join the rooms.' : 'Create an account to get started.'}
          </ThemedText>
        </View>

        <View style={styles.form}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            editable={!busy}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            editable={!busy}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          {message ? (
            <ThemedText type="small" themeColor="textSecondary">
              {message}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.accent, opacity: busy || pressed ? 0.7 : 1 },
            ]}>
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText type="smallBold" style={styles.buttonText}>
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </ThemedText>
            )}
          </Pressable>

          <Pressable onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')} disabled={busy}>
            <ThemedText type="small" themeColor="accent" style={styles.switch}>
              {mode === 'signin' ? 'No account? Create one' : 'Already have an account? Sign in'}
            </ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.five,
    justifyContent: 'center',
  },
  header: {
    gap: Spacing.one,
  },
  form: {
    gap: Spacing.three,
  },
  input: {
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  button: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonText: {
    color: '#FFFFFF',
  },
  switch: {
    textAlign: 'center',
    paddingVertical: Spacing.one,
  },
});
