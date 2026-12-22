import { addDays, format, startOfWeek } from 'date-fns';
import { CalendarDays, Check, ChevronRight, Dumbbell, Play, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import TrainingProgress from '@/components/profile/TrainingProgress';
import { dateKey, DEMO_WORKOUT, plannedFor, usePlan, useTraining, workoutPath } from '@/lib/webTraining';
import pushUpPreview from '../../mobile/assets/push-up-preview.jpg';

export default function Home() {
  const now = new Date();
  const plan = usePlan();
  const { sessions, progress } = useTraining();
  const today = plannedFor(plan, now);
  const activeDays = new Set(sessions.map(session => session.day));
  const done = new Set(sessions.filter(session => session.passed && session.day === dateKey(now)).map(session => session.workoutId));
  const next = today.find(workout => !done.has(workout.workout_id));
  const nextId = next?.workout_id || DEMO_WORKOUT.id;
  const week = Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(now), index));
  const activeCount = week.filter(date => activeDays.has(dateKey(date))).length;

  return (
    <div className="fit-page">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h1 className="fit-title">Train. Progress. Grow.</h1>
        <time className="fit-eyebrow hidden shrink-0 sm:block" dateTime={dateKey(now)}>{format(now, 'EEE, MMM d')}</time>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid gap-4">
          <section className="relative isolate min-h-[268px] overflow-hidden rounded-[24px] border border-accent/45 bg-[#21112f] p-5 sm:min-h-[292px] sm:p-7">
            {nextId === DEMO_WORKOUT.id && <img src={pushUpPreview} alt="" className="absolute inset-0 -z-20 size-full object-cover object-[65%_center]"
              style={{ maskImage: 'linear-gradient(transparent, black 24%, black 76%, transparent)' }} />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1a0e25] via-[#231234]/90 to-[#231234]/25" />
            <div className="flex min-h-[226px] max-w-xs flex-col items-start justify-center gap-4">
              <div className="fit-eyebrow inline-flex items-center gap-2"><Dumbbell className="size-4" /> Your next workout</div>
              <h2 className="font-space text-3xl font-bold tracking-tight sm:text-4xl">{next?.title || DEMO_WORKOUT.title}</h2>
              <p className="text-sm text-foreground/85">
                {next ? 'From today’s plan' : 'Suggested practice · Beginner'}{nextId === DEMO_WORKOUT.id && ' · 3 sets × 10 reps'}
              </p>
              <Button asChild size="lg" className="min-h-12">
                <Link to={workoutPath(nextId)}><Play className="size-4 fill-current" /> Open workout</Link>
              </Button>
            </div>
          </section>
          <section className="fit-panel">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-space text-xl font-bold">Today’s plan</h2>
              <Button asChild variant="ghost" size="sm"><Link to="/plan"><CalendarDays className="size-4" /> Open plan</Link></Button>
            </div>
            {today.length ? (
              <ul className="mt-2 space-y-1">
                {today.map(workout => <li key={workout.workout_id}>
                  <Link to={workoutPath(workout.workout_id)} className="flex items-center gap-2 rounded-xl px-2 py-3 hover:bg-secondary">
                    {done.has(workout.workout_id) && <Check className="size-4 text-accent" aria-label="Completed" />}
                    {workout.title}<ChevronRight className="ml-auto size-4 text-muted-foreground" />
                  </Link>
                </li>)}
              </ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">You have no workouts scheduled today.</p>}
          </section>
        </div>
        <div className="grid gap-4">
          <section className="fit-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-space text-xl font-bold">This week</h2>
              <span className="text-sm text-muted-foreground">{activeCount} active {activeCount === 1 ? 'day' : 'days'}</span>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {week.map(date => {
                const key = dateKey(date);
                const active = activeDays.has(key);
                return <div key={key} className="grid justify-items-center gap-2 text-xs text-muted-foreground" aria-label={`${format(date, 'EEEE')}${active ? ', active' : ''}`}>
                  <span className={`grid size-7 place-items-center rounded-full border ${active ? 'bg-primary text-primary-foreground' : 'bg-background'} ${key === dateKey(now) ? 'border-accent' : 'border-border'}`}>
                    {active && <Check className="size-4" aria-hidden="true" />}
                  </span>
                  <span aria-hidden="true">{format(date, 'EEEEE')}</span>
                </div>;
              })}
            </div>
          </section>
          <TrainingProgress progress={progress} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Button asChild variant="outline"><Link to="/exercise"><Dumbbell className="size-4" /> Browse exercises</Link></Button>
        <Button asChild variant="outline"><Link to="/create"><Plus className="size-4" /> Create a workout</Link></Button>
      </div>
    </div>
  );
}
