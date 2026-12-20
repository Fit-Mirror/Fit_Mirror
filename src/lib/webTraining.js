import { useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { entities } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { DEMO_WORKOUT, trainingProgress } from '../../mobile/flow.mjs';

const SCHEDULE_KEY = 'fitMirrorSchedule';
const STORAGE_EVENT = 'fit-mirror:training-change';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export const workoutPath = id => `/workout/${encodeURIComponent(id)}`;
export const dateKey = date => format(date, 'yyyy-MM-dd');
export const weekdayKey = date => WEEKDAYS[date.getDay()];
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

export function usePlan() {
  return useStoredObject(SCHEDULE_KEY);
}

export function plannedFor(schedule, date) {
  const weekly = weekdayKey(date);
  const dated = dateKey(date);
  const entries = [weekly, dated].flatMap(key => (schedule[key] || []).map(workout => ({ ...workout, key })));
  return [...new Map(entries.map(entry => [entry.workout_id, entry])).values()];
}

export function addToPlan(key, workout) {
  const plan = parse(readRaw(SCHEDULE_KEY));
  const workouts = plan[key] || [];
  if (workouts.some(item => item.workout_id === workout.id)) return;
  save(SCHEDULE_KEY, { ...plan, [key]: [...workouts, {
    workout_id: workout.id, title: workout.title, category: workout.category,
    thumbnail_url: workout.thumbnail_url || null,
  }] });
}

export function removeFromPlan(key, workoutId) {
  const plan = parse(readRaw(SCHEDULE_KEY));
  save(SCHEDULE_KEY, { ...plan, [key]: (plan[key] || []).filter(workout => workout.workout_id !== workoutId) });
}

const completionKey = owner => `fit-mirror:browser-completions:${owner}`;

export function recordPushUpCompletion(owner, date = new Date()) {
  const key = completionKey(owner);
  const completions = parse(readRaw(key));
  const day = dateKey(date);
  const id = `push-up-${day}`;
  if (completions[id]) return;
  try { save(key, { ...completions, [id]: {
    id, day, at: date.toISOString(), workoutId: DEMO_WORKOUT.id, title: DEMO_WORKOUT.title, passed: true, mode: 'camera',
  } }); }
  catch { /* Keep tracking when storage is unavailable. */ }
}

export function recordManualSession(owner, workout, date = new Date()) {
  const key = completionKey(owner);
  const completions = parse(readRaw(key));
  const id = `manual-${workout.id}-${date.getTime()}`;
  save(key, { ...completions, [id]: {
    id, day: dateKey(date), at: date.toISOString(), workoutId: workout.id, title: workout.title, passed: true, mode: 'manual',
  } });
}

export function useTraining() {
  const { user } = useAuth();
  const local = useStoredObject(completionKey(user?.id || 'guest'));
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['training-attempts', user?.id],
    queryFn: () => entities.Attempt.filter({ user_id: user.id }, '-created_date', 100),
    enabled: Boolean(user),
  });

  const sessions = [
    ...data.map(attempt => ({
      id: attempt.id, workoutId: attempt.workout_id, title: attempt.workout_title,
      at: attempt.created_date, passed: attempt.passed, score: attempt.similarity_score,
      href: `/result/${attempt.id}`,
    })),
    ...Object.values(local).map(session => ({ ...session, href: workoutPath(session.workoutId) })),
  ].filter(session => Number.isFinite(Date.parse(session.at)))
    .map(session => ({ ...session, day: session.day || dateKey(new Date(session.at)) }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return { sessions, isLoading, isError, progress: trainingProgress(sessions) };
}
