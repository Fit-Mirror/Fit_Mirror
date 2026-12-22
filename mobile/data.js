import 'react-native-url-polyfill/auto';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';
import { createDeviceSessionStorage } from '../src/lib/deviceSessionStorage';
import { createFitnessApi } from '../src/lib/fitnessApi';

const { supabaseUrl, supabaseKey } = Constants.expoConfig?.extra || {};
export const deviceSession = supabaseUrl && supabaseKey ? createDeviceSessionStorage(supabaseUrl, AsyncStorage) : null;
export const supabase = deviceSession ? createClient(supabaseUrl, supabaseKey, {
  auth: { ...deviceSession.options, autoRefreshToken: true, detectSessionInUrl: false, lock: processLock },
}) : null;
export const fitness = createFitnessApi(supabase, process.env.EXPO_PUBLIC_FIT_MIRROR_API_URL);

export function useAccount() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  useEffect(() => {
    if (!supabase) return;
    const auth = supabase.auth;
    const { data: { subscription } } = auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    if (AppState.currentState === 'active') auth.startAutoRefresh();
    const lifecycle = AppState.addEventListener('change', state => {
      if (state === 'active') auth.startAutoRefresh();
      else auth.stopAutoRefresh();
    });
    return () => { subscription.unsubscribe(); lifecycle.remove(); auth.stopAutoRefresh(); };
  }, []);
  return { session, loading };
}

export function requireData({ data, error }) {
  if (error) throw error;
  return data;
}

export async function loadFeed() {
  return fitness.workouts(100);
}

export async function loadEngagement(userId) {
  const [saves, likes] = await Promise.all([
    fitness.saved(),
    supabase.from('workout_likes').select('workout_id').eq('user_id', userId),
  ]);
  return { saves, likes: requireData(likes) };
}

export async function updateEngagement(table, workout, userId, enabled) {
  if (table === 'saved_workouts') return fitness.setSaved(workout.id, enabled);
  const link = { workout_id: workout.id, user_id: userId };
  if (!enabled) {
    requireData(await supabase.from(table).delete().match(link));
    return;
  }
  const response = await supabase.from(table).insert(link);
  if (response.error?.code !== '23505') requireData(response);
}

function extensionFor(name = '') {
  return name.split(/[?#]/)[0].match(/\.(mp4|mov|m4v|webm)$/i)?.[1].toLowerCase() || 'mp4';
}

function localFile(owner, name) {
  const directory = new Directory(Paths.document, 'fit-mirror', owner.replace(/[^a-z0-9-]/gi, '-'));
  directory.create({ intermediates: true, idempotent: true });
  return new File(directory, name);
}

export async function downloadMedia(owner, workout) {
  const target = localFile(owner, `${workout.id}-offline.${extensionFor(workout.video_url)}`);
  if (workout.video_url.startsWith('file:')) {
    if (!target.exists) new File(workout.video_url).copy(target);
  } else {
    await File.downloadFileAsync(workout.video_url, target, { idempotent: true });
  }
  return { ...workout, uri: target.uri };
}

export async function publishWorkout({ user, id, fields, video }) {
  const extension = extensionFor(video.fileName || video.uri);
  const source = new File(video.uri);
  if ((video.fileSize || source.size) > 50 * 1024 * 1024) throw new Error('Choose a video under 50 MB.');

  if (!user) {
    const destination = localFile('preview', `${id}.${extension}`);
    source.copy(destination);
    return { ...fields, id, creator_name: 'You', video_url: destination.uri, demo: true };
  }

  const row = { ...fields };
  if (row.allow_video_export) {
    const field = await supabase.from('workouts').select('allow_video_export').limit(0);
    if (field.error?.code === '42703') throw new Error('Video export is unavailable on this account. Turn off the export option to publish.');
    requireData(field);
  } else {
    delete row.allow_video_export;
  }

  const bucket = supabase.storage.from('workout-videos');
  const objectPath = `videos/${user.id}-${id}.${extension}`;
  requireData(await bucket.upload(objectPath, await source.arrayBuffer(), {
    contentType: video.mimeType || (extension === 'mov' ? 'video/quicktime' : `video/${extension}`),
  }));
  const { data: { publicUrl } } = bucket.getPublicUrl(objectPath);
  const result = await supabase.from('workouts').insert({
    ...row, user_id: user.id, created_by: user.id, video_url: publicUrl,
    creator_name: user.user_metadata?.username || user.user_metadata?.full_name || 'Fit Mirror creator',
    likes: 0, saves: 0, attempts_count: 0, is_pro: false, is_verified_coach: false,
  }).select().single();
  // A server rejection confirms no workout points to the newly uploaded video.
  if (result.error?.code && result.error.code !== 'FETCH_ERROR') await bucket.remove([objectPath]);
  return requireData(result);
}
