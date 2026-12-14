import {
  AndroidAudioTypePresets,
  AudioSession,
  LiveKitRoom,
  useIsSpeaking,
  useParticipants,
} from '@livekit/react-native';
import type { Participant } from 'livekit-client';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchRoomToken, type RoomToken } from '@/lib/livekit';
import type { Room } from '@/lib/rooms';

type Props = {
  room: Room | null;
  onClose: () => void;
};

export function RoomModal({ room, onClose }: Props) {
  const theme = useTheme();
  const [target, setTarget] = useState<RoomToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!room) return;
    let cancelled = false;
    setTarget(null);
    setError(null);
    setJoining(true);

    (async () => {
      try {
        const token = await fetchRoomToken(room.id);
        if (cancelled) return;
        await AudioSession.configureAudio({
          android: {
            preferredOutputList: ['speaker', 'headset', 'bluetooth'],
            audioTypeOptions: AndroidAudioTypePresets.communication,
          },
        });
        await AudioSession.startAudioSession();
        if (!cancelled) setTarget(token);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not join the room.');
      } finally {
        if (!cancelled) setJoining(false);
      }
    })();

    return () => {
      cancelled = true;
      void AudioSession.stopAudioSession();
    };
  }, [room]);

  return (
    <Modal visible={room !== null} animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ThemedText type="subtitle" numberOfLines={1}>
                {room?.title ?? 'Room'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {room ? `${room.category} · hosted by ${room.owner?.nickname ?? 'someone'}` : ''}
              </ThemedText>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.leave,
                { borderColor: theme.backgroundSelected, opacity: pressed ? 0.7 : 1 },
              ]}>
              <ThemedText type="smallBold">Leave</ThemedText>
            </Pressable>
          </View>

          {joining ? (
            <View style={styles.center}>
              <ActivityIndicator color={theme.accent} />
              <ThemedText type="small" themeColor="textSecondary">
                Joining…
              </ThemedText>
            </View>
          ) : error ? (
            <View style={styles.center}>
              <ThemedText type="default">Could not join</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                {error}
              </ThemedText>
            </View>
          ) : target && room ? (
            <LiveKitRoom
              serverUrl={target.url}
              token={target.token}
              connect
              audio={false}
              video={false}
              onError={(e) => setError(e.message)}>
              <RoomBody />
            </LiveKitRoom>
          ) : null}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

function RoomBody() {
  const participants = useParticipants();

  return (
    <View style={styles.body}>
      <ThemedText type="small" themeColor="textSecondary">
        {participants.length} in the room · audio is live
      </ThemedText>
      <View style={styles.list}>
        {participants.map((participant) => (
          <ParticipantRow key={participant.identity} participant={participant} />
        ))}
      </View>
    </View>
  );
}

function ParticipantRow({ participant }: { participant: Participant }) {
  const speaking = useIsSpeaking(participant);

  return (
    <ThemedView type="backgroundElement" style={styles.row}>
      <ThemedText type="default" numberOfLines={1} style={styles.rowName}>
        {participant.isLocal ? 'You' : (participant.name || participant.identity)}
      </ThemedText>
      {speaking ? (
        <ThemedText type="small" themeColor="accent">
          speaking
        </ThemedText>
      ) : null}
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
    paddingTop: Spacing.three,
    gap: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerText: {
    flexShrink: 1,
    gap: Spacing.half,
  },
  leave: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
  body: {
    flex: 1,
    gap: Spacing.three,
  },
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  rowName: {
    flexShrink: 1,
  },
});
