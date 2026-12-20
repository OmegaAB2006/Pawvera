import { Platform } from 'react-native';
import { supabase } from './supabase';

const HAS_SUPABASE = Boolean(
  process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

function inferExtAndMime(uri: string) {
  const clean = uri.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return { ext: 'png', mime: 'image/png' };
  if (clean.endsWith('.webp')) return { ext: 'webp', mime: 'image/webp' };
  return { ext: 'jpg', mime: 'image/jpeg' };
}

export async function uploadPawveraPhoto(
  uri: string,
  folder: 'rescues' | 'adoptions' | 'centers'
): Promise<string> {
  if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }
  if (!HAS_SUPABASE) {
    return uri;
  }

  const { ext, mime } = inferExtAndMime(uri);
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const response = await fetch(uri);
  const body = Platform.OS === 'web' ? await response.blob() : await response.arrayBuffer();

  const { error } = await supabase.storage
    .from('pawvera-media')
    .upload(filePath, body, {
      contentType: mime,
      upsert: false,
    });

  if (error) {
    console.warn('Storage upload failed, keeping local URI:', error.message);
    return uri;
  }

  const { data } = supabase.storage.from('pawvera-media').getPublicUrl(filePath);
  return data.publicUrl || uri;
}
