import type { ImagePickerAsset } from 'expo-image-picker';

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

  // React Native FormData with a file part; supabase storage-js accepts FormData.
  const form = new FormData();
  form.append('file', {
    uri: asset.uri,
    name: `avatar.${extension}`,
    type: mimeType,
  } as unknown as Blob);

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, form, { contentType: mimeType, upsert: true });

  if (error) throw new Error(error.message);

  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}
