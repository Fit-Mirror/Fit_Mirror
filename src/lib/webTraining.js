import { useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fitness } from '@/api/fitness';
import { useAuth } from '@/lib/AuthContext';
import { planWeekdays, syncTraining } from '@/lib/fitnessApi';
import { queryClientInstance } from '@/lib/query-client';
import { DEMO_WORKOUT, trainingProgress } from '../../mobile/flow.mjs';

const SCHEDULE_KEY = 'fitMirrorSchedule';
const STORAGE_EVENT = 'fit-mirror:training-change';

export const workoutPath = id => `/workout/${encodeURIComponent(id)}`;
export const dateKey = date => format(date, 'yyyy-MM-dd');
export const weekdayKey = date => planWeekdays[date.getDay()];
export { DEMO_WORKOUT };

function readRaw(key) {
  try { return localStorage.getItem(key) || '{}'; }
  catch { return '{}'; }
}

function parse(raw) {
  try { return JSON.parse(raw) || {}; }
  catch { return {}; }
}

function subscribe(listener) {
  window.addEventListener('storage', listener);
  window.addEventListener(STORAGE_EVENT, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(STORAGE_EVENT, listener);
  };
}

function useStoredObject(key) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => '{}');
  return useMemo(() => parse(raw), [raw]);
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function useSyncedPlan() {
  const { user } = useAuth();
  const cacheKey = `fit-mirror:training-plan:${user?.id}`;
  const { data: stored = [], isError } = useQuery({
    queryKey: ['training-plan', user?.id],
    queryFn: async () => {
      const entries = await fitness.plan();
      try { save(cacheKey, entries); } catch { /* The plan is still usable online. */ }
      return entries;
    },
    enabled: Boolean(user),
    placeholderData: () => {
      const cached = parse(readRaw(cacheKey));
      return Array.isArray(cached) ? cached : [];
    },
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
  const cached = isError ? parse(readRaw(cacheKey)) : null;
  const data = Array.isArray(cached) ? cached : stored;
  const schedule = {};
  for (const { day_key, workout } of data) {
    (schedule[day_key] ??= []).push({ ...workout, workout_id: workout.id });
  }
  return { schedule, isError };
}

export function usePlan() {
  return useSyncedPlan().schedule;
}

export function plannedFor(schedule, date) {
  const weekly = weekdayKey(date);
  const dated = dateKey(date);
  const entries = [weekly, dated].flatMap(key => (schedule[key] || []).map(workout => ({ ...workout, key })));
  return [...new Map(entries.map(entry => [entry.workout_id, entry])).values()];
}

export async function addToPlan(key, workout) {
  await fitness.setPlanned(key, workout.id, true);
  await queryClientInstance.invalidateQueries({ queryKey: ['training-plan'] });
}

export async function removeFromPlan(key, workoutId) {
  await fitness.setPlanned(key, workoutId, false);
  await queryClientInstance.invalidateQueries({ queryKey: ['training-plan'] });
}

export function hasLocalPlan() {
  return Object.values(parse(readRaw(SCHEDULE_KEY))).some(items => items.length > 0);
}

export async function importLocalPlan() {
  const previous = readRaw(SCHEDULE_KEY);
  for (const [day, workouts] of Object.entries(parse(previous))) {
    for (const workout of workouts) await fitness.setPlanned(day, workout.workout_id, true);
  }
  if (readRaw(SCHEDULE_KEY) === previous) save(SCHEDULE_KEY, {});
  await queryClientInstance.invalidateQueries({ queryKey: ['training-plan'] });
}

const completionKey = owner => `fit-mirror:browser-completions:${owner}`;

function storeCompletion(owner, session, completions) {
  save(completionKey(owner), { ...completions, [session.id]: session });
  void fitness.recordSession(session).finally(() => {
    void queryClientInstance.invalidateQueries({ queryKey: ['training-attempts', owner] });
  }).catch(() => { /* Keep the local log so the next sync can retry. */ });
}

export function recordPushUpCompletion(owner, date = new Date()) {
  const key = completionKey(owner);
  const completions = parse(readRaw(key));
  const day = dateKey(date);
  const id = `push-up-${day}`;
  if (completions[id]) return;
  try { storeCompletion(owner, {
    id, day, at: date.toISOString(), workoutId: DEMO_WORKOUT.id, title: DEMO_WORKOUT.title, passed: true, mode: 'camera',
  }, completions); }
  catch { /* Keep tracking when storage is unavailable. */ }
}

export function recordManualSession(owner, workout, date = new Date()) {
  const key = completionKey(owner);
  const completions = parse(readRaw(key));
  const id = `manual-${workout.id}-${date.getTime()}`;
  storeCompletion(owner, {
    id, day: dateKey(date), at: date.toISOString(), workoutId: workout.id, title: workout.title, passed: true, mode: 'manual',
  }, completions);
}

export function useTraining() {
  const { user } = useAuth();
  const local = useStoredObject(completionKey(user?.id || 'guest'));
  const { data, isLoading, isError } = useQuery({
    queryKey: ['training-attempts', user?.id],
    queryFn: () => syncTraining(fitness, Object.values(parse(readRaw(completionKey(user.id))))),
    enabled: Boolean(user),
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });

  const sessions = [...new Map([...(data?.sessions ?? []), ...Object.values(local)].map(session => [session.id, session])).values()]
    .filter(session => Number.isFinite(Date.parse(session.at)))
    .map(session => ({ ...session, day: session.day || dateKey(new Date(session.at)),
      href: session.source === 'scored' ? `/result/${session.id}` : workoutPath(session.workoutId) }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return { sessions, isLoading, isError: isError || Boolean(data?.failed), progress: trainingProgress(sessions) };
}
