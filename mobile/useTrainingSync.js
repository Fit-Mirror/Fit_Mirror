import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { planWeekdays, syncTraining } from '../src/lib/fitnessApi';
import { fitness } from './data';
import { DEMO_WORKOUT, localDate, scheduleWorkout, unscheduleWorkout } from './flow.mjs';

export const sharedWorkout = workout => workout.id === DEMO_WORKOUT.id || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workout.id);
const sharedDay = key => /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : planWeekdays[Number(key)];

export function useTrainingSync(local, update, tab) {
  const [notice, setNotice] = useState('');
  const queue = useRef(Promise.resolve());
  const firstPlan = useRef(null);
  if (local && !firstPlan.current) firstPlan.current = local;

  const serialized = useCallback(action => {
    const next = queue.current.then(action);
    queue.current = next.catch(() => {});
    return next;
  }, []);

  const refreshPlan = useCallback(async () => {
    const initial = firstPlan.current;
    if (initial && !initial.planImported) {
      for (const [day, workouts] of Object.entries(initial.schedule)) {
        for (const workout of workouts.filter(sharedWorkout)) {
          const key = sharedDay(day);
          if (key) await fitness.setPlanned(key, workout.id, true);
        }
      }
      firstPlan.current = { ...initial, planImported: true };
      update(model => ({ ...model, planImported: true }));
    }
    const remotePlan = await fitness.plan();
    update(model => {
      const schedule = {};
      for (const [day, workouts] of Object.entries(model.schedule)) {
        const localOnly = workouts.filter(workout => !sharedWorkout(workout));
        if (localOnly.length) schedule[day] = localOnly;
      }
      for (const { day_key, workout } of remotePlan) {
        const index = planWeekdays.indexOf(day_key);
        (schedule[index < 0 ? day_key : index] ??= []).push(workout);
      }
      return { ...model, schedule };
    });
  }, [update]);

  const localAttempts = local?.attempts;
  useEffect(() => {
    if (!localAttempts) return;
    let active = true;
    function refresh() {
      serialized(async () => {
        if (!active) return;
        const [plan, training] = await Promise.allSettled([refreshPlan(), syncTraining(fitness, localAttempts)]);
        if (!active) return;
        if (training.status === 'fulfilled') {
          const accountHistory = training.value.sessions.map(item => ({ ...item, day: item.day || localDate(new Date(item.at)) }));
          update(model => ({ ...model, accountHistory }));
        }
        setNotice(plan.status === 'rejected' || training.status === 'rejected' || training.value.failed
          ? 'Some data couldn’t sync. Your phone still has its saved workouts and plan.' : '');
      });
    }
    refresh();
    const lifecycle = AppState.addEventListener('change', status => { if (status === 'active') refresh(); });
    const timer = setInterval(() => { if (AppState.currentState === 'active') refresh(); }, 30_000);
    return () => { active = false; lifecycle.remove(); clearInterval(timer); };
  }, [localAttempts, refreshPlan, serialized, tab, update]);

  function changePlan(days, workouts, planned) {
    return serialized(async () => {
      const shared = workouts.filter(sharedWorkout);
      if (shared.length && !firstPlan.current?.planImported) await refreshPlan();
      for (const day of days) {
        for (const workout of shared) await fitness.setPlanned(sharedDay(String(day)), workout.id, planned);
      }
      const localOnly = workouts.filter(workout => !sharedWorkout(workout));
      update(model => days.reduce((next, day) => localOnly.reduce((plan, workout) =>
        planned ? scheduleWorkout(plan, day, workout) : unscheduleWorkout(plan, day, workout.id), next), model));
      if (shared.length) await refreshPlan();
    });
  }

  const state = local && {
    ...local,
    attempts: [...new Map([...(local.accountHistory ?? []), ...local.attempts].map(item => [item.id, item])).values()]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
  };
  return { state, notice, changePlan };
}
