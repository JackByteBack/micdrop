import type { ImagePickerAsset } from 'expo-image-picker';
import { File } from 'expo-file-system';

import { supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  nickname: string;
  country: string;
  bio: string;
  avatar_url: string | null;
};

export type ProfileInput = Pick<Profile, 'nickname' | 'country' | 'bio' | 'avatar_url'>;

const COLUMNS = 'id, nickname, country, bio, avatar_url';

export async function loadProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return data;

  // The signup trigger normally creates the row; cover users that predate it.
  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({ id: userId })
    .select(COLUMNS)
    .single();

  if (insertError) throw new Error(insertError.message);
  return created;
}

export async function saveProfile(userId: string, input: ProfileInput): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function uploadAvatar(userId: string, asset: ImagePickerAsset): Promise<string> {
  const mimeType = asset.mimeType ?? 'image/jpeg';
  const extension = mimeType.split('/')[1] ?? 'jpg';
  const path = `${userId}/avatar-${Date.now()}.${extension}`;

  // expo/fetch cannot encode RN FormData file parts, so send raw bytes.
  const bytes = await new File(asset.uri).arrayBuffer();

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, bytes, { contentType: mimeType, upsert: true });

  if (error) throw new Error(error.message);

  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}
