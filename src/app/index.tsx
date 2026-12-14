import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CreateRoomSheet } from '@/components/create-room-sheet';
import { RoomModal } from '@/components/room-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { listRooms, ROOM_CATEGORIES, type Room, type RoomCategory } from '@/lib/rooms';
import { useAuth } from '@/lib/supabase';

export default function HomeScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<RoomCategory | 'All'>('All');
  const [creating, setCreating] = useState(false);
  const [openRoom, setOpenRoom] = useState<Room | null>(null);

  const load = useCallback(() => {
    return listRooms()
      .then((rows) => {
        setError(null);
        setRooms(rows);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load rooms.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleRooms = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rooms.filter((room) => {
      if (category !== 'All' && room.category !== category) return false;
      if (!needle) return true;
      return (
        room.title.toLowerCase().includes(needle) ||
        room.description.toLowerCase().includes(needle) ||
        (room.owner?.nickname ?? '').toLowerCase().includes(needle)
      );
    });
  }, [rooms, category, query]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ThemedText type="subtitle">VibeRoom</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Drop in, grab a mic, hang out.
              </ThemedText>
            </View>
            <Pressable
              onPress={() => setCreating(true)}
              style={({ pressed }) => [
                styles.createButton,
                { backgroundColor: theme.accent, opacity: pressed ? 0.7 : 1 },
              ]}>
              <ThemedText type="smallBold" style={styles.createButtonText}>
                + Create
              </ThemedText>
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search rooms"
            placeholderTextColor={theme.textSecondary}
            style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categories}>
              {(['All', ...ROOM_CATEGORIES] as const).map((option) => {
                const selected = option === category;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setCategory(option)}
                    style={[
                      styles.chip,
                      { backgroundColor: selected ? theme.accent : theme.backgroundElement },
                    ]}>
                    <ThemedText type="small" style={selected ? styles.chipTextSelected : undefined}>
                      {option}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {loading ? (
            <ActivityIndicator color={theme.accent} style={styles.loading} />
          ) : error ? (
            <ThemedText type="small" themeColor="accent">
              {error}
            </ThemedText>
          ) : visibleRooms.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.emptyCard}>
              <ThemedText type="default">
                {rooms.length === 0 ? 'No rooms are live yet' : 'No rooms match your filters'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyHint}>
                {rooms.length === 0
                  ? 'Start the first one and give this place some life.'
                  : 'Try another category or clear the search.'}
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.list}>
              {visibleRooms.map((room) => (
                <Pressable
                  key={room.id}
                  onPress={() => setOpenRoom(room)}
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.card}>
                    <View style={styles.cardTop}>
                      <ThemedText type="default" style={styles.cardTitle} numberOfLines={1}>
                        {room.title}
                      </ThemedText>
                      <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
                        <ThemedText type="small" style={{ color: theme.accent }}>
                          {room.category}
                        </ThemedText>
                      </View>
                    </View>
                    {room.description ? (
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                        {room.description}
                      </ThemedText>
                    ) : null}
                    <ThemedText type="small" themeColor="textSecondary">
                      Hosted by {room.owner?.nickname ?? 'someone'}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      {session ? (
        <CreateRoomSheet
          visible={creating}
          ownerId={session.user.id}
          onClose={() => setCreating(false)}
          onCreated={() => void load()}
        />
      ) : null}

      <RoomModal room={openRoom} onClose={() => setOpenRoom(null)} />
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
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerText: {
    gap: Spacing.one,
    flexShrink: 1,
  },
  createButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
  },
  createButtonText: {
    color: '#FFFFFF',
  },
  search: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  categories: {
    flexDirection: 'row',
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
  loading: {
    paddingVertical: Spacing.six,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    borderRadius: Spacing.four,
  },
  emptyHint: {
    textAlign: 'center',
  },
  list: {
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.8,
  },
  card: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  cardTitle: {
    flexShrink: 1,
  },
  tag: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.five,
  },
});
