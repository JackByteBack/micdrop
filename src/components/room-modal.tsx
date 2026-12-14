import {
  AndroidAudioTypePresets,
  AudioSession,
  LiveKitRoom,
  useLocalParticipant,
  useParticipants,
} from '@livekit/react-native';
import type { Participant } from 'livekit-client';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, PermissionsAndroid, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchRoomToken, type RoomToken } from '@/lib/livekit';
import type { Room } from '@/lib/rooms';

const SEAT_COUNT = 8;

function seatOf(participant: Participant): number | null {
  const raw = participant.attributes?.seat;
  if (!raw) return null;
  const seat = Number(raw);
  return Number.isInteger(seat) && seat >= 0 && seat < SEAT_COUNT ? seat : null;
}

type Props = {
  room: Room | null;
  onClose: () => void;
};

export function RoomModal({ room, onClose }: Props) {
  const theme = useTheme();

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

          {room ? <RoomSession key={room.id} room={room} /> : null}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

/// Owns one join attempt; remounts (keyed by room id) on every join.
function RoomSession({ room }: { room: Room }) {
  const theme = useTheme();
  const [target, setTarget] = useState<RoomToken | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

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
      }
    })();

    return () => {
      cancelled = true;
      void AudioSession.stopAudioSession();
    };
  }, [room.id]);

  if (error) {
    return (
      <View style={styles.center}>
        <ThemedText type="default">Could not join</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          {error}
        </ThemedText>
      </View>
    );
  }

  if (!target) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.accent} />
        <ThemedText type="small" themeColor="textSecondary">
          Joining…
        </ThemedText>
      </View>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={target.url}
      token={target.token}
      connect
      audio={false}
      video={false}
      onError={(e) => setError(e.message)}>
      <RoomBody />
    </LiveKitRoom>
  );
}

function RoomBody() {
  const theme = useTheme();
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled, lastMicrophoneError } = useLocalParticipant();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Seat ownership lives in LiveKit participant attributes, so every client in
  // the room derives the same grid without extra tables. Contested seats go to
  // the lowest identity, deterministically.
  const seats = useMemo(() => {
    const map = Array<Participant | null>(SEAT_COUNT).fill(null);
    [...participants]
      .sort((a, b) => a.identity.localeCompare(b.identity))
      .forEach((participant) => {
        const seat = seatOf(participant);
        if (seat !== null && map[seat] === null) map[seat] = participant;
      });
    return map;
  }, [participants]);

  const me = participants.find((p) => p.isLocal) ?? localParticipant;
  const mySeat = seatOf(me);
  const firstFree = seats.indexOf(null);
  const occupied = seats.filter(Boolean).length;

  // Lost a seat race: drop the mic rather than talk over the winner.
  useEffect(() => {
    const seat = seatOf(me);
    if (seat === null) return;
    const holder = seats[seat];
    if (holder && holder.identity !== me.identity) {
      void localParticipant.setMicrophoneEnabled(false);
      void localParticipant.setAttributes({ seat: '' });
    }
  }, [seats, me, localParticipant]);

  const takeSeat = async (seat: number) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone access',
        message: 'VibeRoom needs your mic so people can hear you on stage.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
      });
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error('Microphone permission is required to take a mic.');
      }
      await localParticipant.setAttributes({ seat: String(seat) });
      await localParticipant.setMicrophoneEnabled(true);
    } catch (e) {
      await localParticipant.setMicrophoneEnabled(false).catch(() => undefined);
      setError(e instanceof Error ? e.message : 'Could not take the mic.');
    } finally {
      setBusy(false);
    }
  };

  const leaveSeat = async () => {
    setBusy(true);
    setError(null);
    try {
      await localParticipant.setMicrophoneEnabled(false);
      await localParticipant.setAttributes({ seat: '' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not leave the mic.');
    } finally {
      setBusy(false);
    }
  };

  const toggleMute = async () => {
    setBusy(true);
    setError(null);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the mic.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.body}>
      <ThemedText type="small" themeColor="textSecondary">
        {participants.length} in the room · {occupied}/{SEAT_COUNT} on mic
      </ThemedText>

      <View style={styles.grid}>
        {seats.map((occupant, index) => {
          const taken = occupant !== null;
          const muted = occupant ? (occupant.isLocal ? !isMicrophoneEnabled : !occupant.isMicrophoneEnabled) : false;
          return (
            <Pressable
              key={index}
              disabled={taken || busy}
              onPress={() => void takeSeat(index)}
              style={({ pressed }) => [
                styles.seat,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: occupant?.isSpeaking ? theme.accent : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              {occupant ? (
                <>
                  <View style={[styles.seatAvatar, { backgroundColor: theme.accentSoft }]}>
                    <ThemedText type="smallBold" style={{ color: theme.accent }}>
                      {(occupant.name || occupant.identity)[0]?.toUpperCase() ?? '?'}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" numberOfLines={1} style={styles.seatName}>
                    {occupant.isLocal ? 'You' : occupant.name || 'Guest'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {muted ? 'muted' : occupant.isSpeaking ? 'speaking' : 'live'}
                  </ThemedText>
                </>
              ) : (
                <>
                  <View style={[styles.seatAvatar, styles.seatEmpty, { borderColor: theme.backgroundSelected }]}>
                    <ThemedText type="smallBold" themeColor="textSecondary">
                      +
                    </ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.seatName}>
                    Seat {index + 1}
                  </ThemedText>
                </>
              )}
            </Pressable>
          );
        })}
      </View>

      {mySeat !== null ? (
        <View style={styles.controls}>
          <Pressable
            onPress={() => void toggleMute()}
            disabled={busy}
            style={({ pressed }) => [
              styles.control,
              styles.controlGrow,
              {
                backgroundColor: isMicrophoneEnabled ? theme.accent : theme.accentSoft,
                opacity: pressed || busy ? 0.7 : 1,
              },
            ]}>
            <ThemedText type="smallBold" style={{ color: isMicrophoneEnabled ? '#FFFFFF' : theme.accent }}>
              {isMicrophoneEnabled ? 'Mute' : 'Unmute'}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => void leaveSeat()}
            disabled={busy}
            style={({ pressed }) => [
              styles.control,
              styles.controlGrow,
              {
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.backgroundSelected,
                opacity: pressed || busy ? 0.7 : 1,
              },
            ]}>
            <ThemedText type="smallBold">Leave mic</ThemedText>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => firstFree !== -1 && void takeSeat(firstFree)}
          disabled={busy || firstFree === -1}
          style={({ pressed }) => [
            styles.control,
            {
              backgroundColor: theme.accent,
              opacity: pressed || busy || firstFree === -1 ? 0.6 : 1,
            },
          ]}>
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <ThemedText type="smallBold" style={styles.buttonText}>
              {firstFree === -1 ? 'All mics are taken' : 'Grab a mic'}
            </ThemedText>
          )}
        </Pressable>
      )}

      {error || lastMicrophoneError ? (
        <ThemedText type="small" themeColor="accent">
          {error ?? lastMicrophoneError?.message}
        </ThemedText>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        Tap an empty seat to take that mic.
      </ThemedText>
    </View>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.two,
  },
  seat: {
    width: '23%',
    alignItems: 'center',
    gap: Spacing.half,
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 2,
  },
  seatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  seatName: {
    maxWidth: '100%',
  },
  controls: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  control: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: 48,
  },
  controlGrow: {
    flex: 1,
  },
  buttonText: {
    color: '#FFFFFF',
  },
});
