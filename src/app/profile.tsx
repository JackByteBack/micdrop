import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase, useAuth } from '@/lib/supabase';

export default function ProfileScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const initial = session?.user.email?.[0]?.toUpperCase() ?? 'V';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <ThemedText type="subtitle">Profile</ThemedText>
        </View>

        <ThemedView type="backgroundElement" style={styles.profileCard}>
          <View style={[styles.avatar, { backgroundColor: theme.accentSoft }]}>
            <ThemedText type="subtitle" style={{ color: theme.accent }}>
              {initial}
            </ThemedText>
          </View>
          <ThemedText type="default">{session?.user.email ?? 'Guest'}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
            Nickname, avatar and bio arrive in the next step.
          </ThemedText>
        </ThemedView>

        <Pressable
          onPress={() => void supabase.auth.signOut()}
          style={({ pressed }) => [
            styles.signOut,
            { borderColor: theme.backgroundSelected, opacity: pressed ? 0.7 : 1 },
          ]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Sign out
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  header: {
    paddingTop: Spacing.four,
  },
  profileCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    borderRadius: Spacing.four,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    textAlign: 'center',
  },
  signOut: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
});
