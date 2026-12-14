import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadProfile, saveProfile, uploadAvatar, type Profile } from '@/lib/profile';
import { supabase, useAuth } from '@/lib/supabase';

export default function ProfileScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const emailPrefix = session?.user.email?.split('@')[0];

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nickname, setNickname] = useState('');
  const [country, setCountry] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);

  useEffect(() => {
    if (!userId) return;
    loadProfile(userId)
      .then((loaded) => {
        setProfile(loaded);
        setNickname(loaded.nickname);
        setCountry(loaded.country);
        setBio(loaded.bio);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load profile.'))
      .finally(() => setLoading(false));
  }, [userId]);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled) setAvatar(result.assets[0]);
  };

  const startEditing = () => {
    setNickname(profile?.nickname ?? '');
    setCountry(profile?.country ?? '');
    setBio(profile?.bio ?? '');
    setAvatar(null);
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    if (!userId) return;
    if (!nickname.trim()) {
      setError('Nickname cannot be empty.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const avatarUrl = avatar ? await uploadAvatar(userId, avatar) : (profile?.avatar_url ?? null);
      const saved = await saveProfile(userId, {
        nickname: nickname.trim(),
        country: country.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl,
      });
      setProfile(saved);
      setNickname(saved.nickname);
      setCountry(saved.country);
      setBio(saved.bio);
      setAvatar(null);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  const avatarSource = avatar?.uri ?? profile?.avatar_url;
  const displayName = profile?.nickname || emailPrefix || 'Guest';
  const initial = displayName[0]?.toUpperCase() ?? 'V';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">Profile</ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <Pressable onPress={editing ? pickAvatar : undefined} disabled={!editing || busy}>
              {avatarSource ? (
                <Image source={{ uri: avatarSource }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback, { backgroundColor: theme.accentSoft }]}>
                  <ThemedText type="subtitle" style={{ color: theme.accent }}>
                    {initial}
                  </ThemedText>
                </View>
              )}
            </Pressable>
            {editing ? (
              <ThemedText type="small" themeColor="accent">
                Tap the photo to change it
              </ThemedText>
            ) : null}

            {editing ? (
              <View style={styles.form}>
                <View style={styles.field}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Nickname
                  </ThemedText>
                  <TextInput
                    value={nickname}
                    onChangeText={setNickname}
                    placeholder={emailPrefix}
                    placeholderTextColor={theme.textSecondary}
                    editable={!busy}
                    autoCapitalize="none"
                    style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
                  />
                </View>
                <View style={styles.field}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Country
                  </ThemedText>
                  <TextInput
                    value={country}
                    onChangeText={setCountry}
                    placeholder="Where are you vibing from?"
                    placeholderTextColor={theme.textSecondary}
                    editable={!busy}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
                  />
                </View>
                <View style={styles.field}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Bio
                  </ThemedText>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Say something about yourself"
                    placeholderTextColor={theme.textSecondary}
                    editable={!busy}
                    multiline
                    maxLength={160}
                    style={[
                      styles.input,
                      styles.bioInput,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.identity}>
                <ThemedText type="default">{displayName}</ThemedText>
                {profile?.country ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {profile.country}
                  </ThemedText>
                ) : null}
                {profile?.bio ? <ThemedText type="small">{profile.bio}</ThemedText> : null}
                <ThemedText type="small" themeColor="textSecondary">
                  {session?.user.email}
                </ThemedText>
              </View>
            )}

            {error ? (
              <ThemedText type="small" themeColor="accent">
                {error}
              </ThemedText>
            ) : null}

            {loading ? (
              <ActivityIndicator color={theme.accent} />
            ) : editing ? (
              <View style={styles.actions}>
                <Pressable
                  onPress={save}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: theme.accent, opacity: pressed || busy ? 0.7 : 1 },
                  ]}>
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <ThemedText type="smallBold" style={styles.buttonText}>
                      Save
                    </ThemedText>
                  )}
                </Pressable>
                <Pressable onPress={() => setEditing(false)} disabled={busy} style={styles.cancel}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    Cancel
                  </ThemedText>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={startEditing}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: theme.accent, opacity: pressed ? 0.7 : 1 },
                ]}>
                <ThemedText type="smallBold" style={styles.buttonText}>
                  Edit profile
                </ThemedText>
              </Pressable>
            )}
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
        </ScrollView>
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
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
    borderRadius: Spacing.four,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  form: {
    alignSelf: 'stretch',
    gap: Spacing.three,
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  bioInput: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  button: {
    alignSelf: 'stretch',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonText: {
    color: '#FFFFFF',
  },
  cancel: {
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  signOut: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
});
