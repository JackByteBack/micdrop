import { registerGlobals } from '@livekit/react-native';

import { supabase } from '@/lib/supabase';

// LiveKit needs its WebRTC globals before creating a Room.
registerGlobals();

export type RoomToken = { token: string; url: string };

export async function fetchRoomToken(roomId: string): Promise<RoomToken> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) throw new Error('Not signed in.');

  const response = await fetch(
    `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/livekit-token`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ room: roomId }),
    }
  );

  const body = (await response.json().catch(() => null)) as
    | { token?: string; url?: string; error?: string }
    | null;

  if (!response.ok || !body?.token || !body?.url) {
    throw new Error(body?.error ?? 'Could not get a room token.');
  }

  return { token: body.token, url: body.url };
}
