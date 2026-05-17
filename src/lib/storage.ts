import { supabase } from '@/integrations/supabase/client';

/** Get a temporary signed URL to view/download a private file. */
export async function getSignedUrl(bucket: string, path: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

/** Open a file from a private bucket in a new tab. */
export async function openFile(bucket: string, path: string) {
  const url = await getSignedUrl(bucket, path);
  if (url) window.open(url, '_blank');
}

/** Upload a File to a bucket and return the path. */
export async function uploadFile(bucket: string, path: string, file: File): Promise<string> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
  if (error) throw error;
  return path;
}
