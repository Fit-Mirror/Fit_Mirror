import { useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, Download, Plus, Trash2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fitness } from '@/api/fitness';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import { addToPlan, dateKey, DEMO_WORKOUT, hasLocalPlan, importLocalPlan, plannedFor, removeFromPlan, useSyncedPlan, weekdayKey, workoutPath } from '@/lib/webTraining';
import { downloadWorkout } from '@/lib/workoutDownloads';

export default function Plan() {
  const [params] = useSearchParams();
  const [day, setDay] = useState(() => new Date());
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [workoutId, setWorkoutId] = useState(params.get('workout') || '');
  const [repeat, setRepeat] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState('');
  const [downloading, setDownloading] = useState(null);
  const { user } = useAuth();
  const { schedule, isError: planUnavailable } = useSyncedPlan();
  const { data = [], isError } = useQuery({ queryKey: ['workouts'], queryFn: () => fitness.workouts() });
  const selected = useQuery({
    queryKey: ['plan-workout', workoutId],
    queryFn: () => fitness.workout(workoutId),
    enabled: Boolean(workoutId) && workoutId !== DEMO_WORKOUT.id && !data.some(item => item.id === workoutId),
  });
  const workouts = [DEMO_WORKOUT, ...data];
  if (selected.data && !workouts.some(workout => workout.id === selected.data.id)) workouts.push(selected.data);
  const workout = workouts.find(item => item.id === workoutId);
  const selectedEntries = plannedFor(schedule, day);
  const last = endOfMonth(month);
  const grid = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(last) });
  const monthlyEntries = eachDayOfInterval({ start: month, end: last }).flatMap(date =>
    plannedFor(schedule, date).map(entry => ({ ...entry, date })));

  function selectDate(date) {
    if (!isSameMonth(date, month)) setMonth(startOfMonth(date));
    setDay(date);
    setShowAll(false);
  }

  function changeMonth(amount) {
    selectDate(addMonths(month, amount));
  }

  async function updatePlan(action, message) {
    try { await action(); setNotice(message); }
    catch (error) { setNotice(error.message || 'Could not sync your plan.'); }
  }

  async function saveVideo(entry) {
    setDownloading(entry.workout_id);
    setNotice('');
    try {
      const published = await fitness.workout(entry.workout_id);
      if (!published?.video_url) throw new Error('This workout has no video to download.');
      await downloadWorkout(user.id, published);
      setNotice('Video saved to Profile → Downloads.');
    } catch (error) {
      setNotice(error.message || 'The video could not be downloaded.');
    } finally { setDownloading(null); }
  }

  const entries = showAll ? monthlyEntries : selectedEntries;

  return (
    <div className="fit-page">
      <h1 className="fit-title mb-6">Plan</h1>
      {planUnavailable && <p role="status" className="mb-3 text-sm text-muted-foreground">The latest plan couldn’t sync. Showing any workouts previously loaded here.</p>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)]">
        <section className="fit-panel" aria-label="Workout calendar">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" size="icon" onClick={() => changeMonth(-1)} aria-label="Previous month"><ChevronLeft /></Button>
            <h2 className="font-space text-xl font-bold" aria-live="polite">{format(month, 'MMMM yyyy')}</h2>
            <Button variant="ghost" size="icon" onClick={() => changeMonth(1)} aria-label="Next month"><ChevronRight /></Button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2">
            {grid.slice(0, 7).map(date => <span key={dateKey(date)} className="pb-1 text-center text-xs font-semibold text-muted-foreground">{format(date, 'EEE')}</span>)}
            {grid.map(date => {
              const key = dateKey(date);
              const count = plannedFor(schedule, date).length;
              const current = key === dateKey(day);
              return <button key={key} type="button"
                aria-label={`${format(date, 'EEEE, MMMM d, yyyy')}${count ? `, ${count} planned` : ''}`}
                aria-current={key === dateKey(new Date()) ? 'date' : undefined} aria-pressed={current}
                className={`relative grid h-11 place-content-center rounded-xl border text-sm font-semibold sm:h-12 ${current ? 'border-accent bg-primary text-white' : isSameMonth(date, month) ? 'border-border bg-background/70 hover:border-accent/50' : 'border-transparent text-muted-foreground/65 hover:bg-secondary'}`}
                onClick={() => selectDate(date)}>
                {format(date, 'd')}
                {count > 0 && <span aria-hidden="true" className={`absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full ${current ? 'bg-white' : 'bg-accent'}`} />}
              </button>;
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="fit-chip" type="button" onClick={() => selectDate(new Date())}>Today</button>
            <button className="fit-chip" type="button" aria-pressed={showAll} onClick={() => setShowAll(value => !value)}>All workouts</button>
          </div>
        </section>
        <div className="grid gap-4">
          <section className="fit-panel">
            <h2 className="font-space text-xl font-bold">{showAll ? `${format(month, 'MMMM')} workouts` : format(day, 'EEEE, MMMM d')}</h2>
            {hasLocalPlan() && <Button type="button" variant="outline" className="mt-3" onClick={() => updatePlan(importLocalPlan, 'Browser workouts imported to your account.')}>Import workouts saved in this browser</Button>}
            {entries.length ? <ul className="mt-3 space-y-2">
              {entries.map(entry => <li key={`${entry.date ? dateKey(entry.date) : entry.key}:${entry.workout_id}`} className="flex items-center gap-2 rounded-xl border border-border bg-background/50 p-2">
                <Link className="min-w-0 flex-1 px-2 py-1 hover:text-accent" to={workoutPath(entry.workout_id)}>
                  <span className="block truncate text-sm font-semibold">{entry.title}</span>
                  <span className="text-xs text-muted-foreground">{entry.date ? format(entry.date, 'MMM d') : entry.key === weekdayKey(day) ? 'Repeats weekly' : 'Scheduled'}</span>
                </Link>
                {user && entry.workout_id !== DEMO_WORKOUT.id && <Button variant="ghost" size="icon" disabled={Boolean(downloading)} onClick={() => saveVideo(entry)} aria-label={`Download ${entry.title}`}><Download /></Button>}
                <Button variant="ghost" size="icon" onClick={() => {
                  updatePlan(() => removeFromPlan(entry.key, entry.workout_id), 'Workout removed.');
                }} aria-label={`Remove ${entry.title}`}><Trash2 /></Button>
              </li>)}
            </ul> : <p className="mt-2 text-sm text-muted-foreground">No workouts planned {showAll ? 'this month' : 'for this date'}.</p>}
          </section>
          <form className="fit-panel space-y-3" onSubmit={event => {
            event.preventDefault();
            if (!workout) return;
            const key = repeat ? weekdayKey(day) : dateKey(day);
            updatePlan(() => addToPlan(key, workout), repeat ? `Added every ${format(day, 'EEEE')}.` : `Added for ${format(day, 'MMMM d')}.`);
          }}>
            <h2 className="flex items-center gap-2 font-space text-xl font-bold"><CalendarDays className="size-5 text-accent" /> Add to plan</h2>
            <label className="block text-sm font-semibold" htmlFor="plan-workout">Workout</label>
            <select id="plan-workout" className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
              value={workoutId} onChange={event => setWorkoutId(event.target.value)}>
              <option value="">Choose an exercise</option>
              {workouts.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            {isError && <p className="text-sm text-muted-foreground">Published workouts couldn’t load.</p>}
            <label className="flex min-h-10 items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={repeat} onChange={event => setRepeat(event.target.checked)} className="size-4 accent-primary" />
              Repeat every {format(day, 'EEEE')}
            </label>
            <Button type="submit" disabled={!workout} className="w-full"><Plus className="size-4" /> Add workout</Button>
            {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
