import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createRoom, ROOM_CATEGORIES, type RoomCategory } from '@/lib/rooms';

type Props = {
  visible: boolean;
  ownerId: string;
  onClose: () => void;
  onCreated: () => void;
};

export function CreateRoomSheet({ visible, ownerId, onClose, onCreated }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoomCategory>('Music');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setTitle('');
    setCategory('Music');
    setDescription('');
    setBusy(false);
    setError(null);
  }, [visible]);

  const submit = async () => {
    if (!title.trim()) {
      setError('Give your room a name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createRoom(ownerId, { title, category, description });
      onCreated();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the room.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onClose} />
        <ThemedView
          type="backgroundElement"
          style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.three }]}>
          <View style={styles.heading}>
            <ThemedText type="subtitle">Create room</ThemedText>
            <Pressable onPress={onClose} disabled={busy} hitSlop={12}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Close
              </ThemedText>
            </Pressable>
          </View>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Room name"
            placeholderTextColor={theme.textSecondary}
            maxLength={60}
            editable={!busy}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
          />

          <View style={styles.categories}>
            {ROOM_CATEGORIES.map((option) => {
              const selected = option === category;
              return (
                <Pressable
                  key={option}
                  onPress={() => setCategory(option)}
                  disabled={busy}
                  style={[
                    styles.chip,
                    { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                  ]}>
                  <ThemedText type="small" style={selected ? styles.chipTextSelected : undefined}>
                    {option}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="What's the vibe? (optional)"
            placeholderTextColor={theme.textSecondary}
            maxLength={160}
            editable={!busy}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
          />

          {error ? (
            <ThemedText type="small" themeColor="accent">
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.accent, opacity: pressed || busy ? 0.7 : 1 },
            ]}>
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText type="smallBold" style={styles.buttonText}>
                Start room
              </ThemedText>
            )}
          </Pressable>
        </ThemedView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    gap: Spacing.three,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  button: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: Spacing.one,
  },
  buttonText: {
    color: '#FFFFFF',
  },
});
