import { supabase } from '@/lib/supabase';

export const ROOM_CATEGORIES = ['Music', 'Gaming', 'Chill', 'Dating', 'Talk'] as const;

export type RoomCategory = (typeof ROOM_CATEGORIES)[number];

export type Room = {
  id: string;
  title: string;
  category: RoomCategory;
  description: string;
  created_at: string;
  owner: { nickname: string; avatar_url: string | null } | null;
};

const SELECT = 'id, title, category, description, created_at, owner:profiles(nickname, avatar_url)';

export async function listRooms(): Promise<Room[]> {
  const { data, error } = await supabase
    .from('rooms')
    .select(SELECT)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Room[];
}

export async function createRoom(
  ownerId: string,
  input: { title: string; category: RoomCategory; description: string }
): Promise<void> {
  const { error } = await supabase.from('rooms').insert({
    owner_id: ownerId,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
  });

  if (error) throw new Error(error.message);
}
