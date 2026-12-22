import { format } from 'date-fns';
import { Check, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { dateKey, DEMO_WORKOUT, plannedFor, usePlan, workoutPath } from '@/lib/webTraining';
import { completedWorkoutIds, PUSH_UP_SETS } from '../../../mobile/flow.mjs';

export default function TodaysWorkout({ sessions, historyUnavailable }) {
  const plan = usePlan();
  const date = new Date();
  const day = dateKey(date);
  const workouts = plannedFor(plan, date);
  const completed = completedWorkoutIds(sessions, day);
  const completedCount = workouts.filter(workout => completed.has(workout.workout_id)).length;
  const suggestion = { workout_id: DEMO_WORKOUT.id, title: DEMO_WORKOUT.title };

  return (
    <section aria-labelledby="todays-workout" className="relative min-w-0 rounded-tr-2xl rounded-bl-2xl border border-[#434b72] border-t-[#83d3ee] bg-gradient-to-br from-[#192744] to-[#151328] p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="todays-workout" className="font-space text-xl font-bold">Today’s workout</h2>
        <time dateTime={day} className="text-sm text-[#a1ebff]">{format(date, 'EEE, MMM d')}</time>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {workouts.length ? `${completedCount} of ${workouts.length} scheduled workouts complete` : 'Nothing scheduled today. Try this suggested practice.'}
      </p>
      {historyUnavailable && <p className="mt-2 text-sm text-muted-foreground">Some online results may be missing.</p>}
      <ul className="mt-4 grid gap-2">
        {(workouts.length ? workouts : [suggestion]).map(workout => {
          const done = completed.has(workout.workout_id);
          return <li key={workout.workout_id}>
            <Link to={workoutPath(workout.workout_id)} className={`flex min-h-14 items-center gap-3 rounded-r-lg border-l-2 bg-[#211e36] px-3 py-2 hover:bg-secondary ${done ? 'border-[#a1ebff]' : 'border-[#636899]'}`}>
              {done && <Check className="size-4 shrink-0 text-[#a1ebff]" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold">{workout.title}</span>
                <span className="text-xs text-muted-foreground">
                  {done ? 'Completed' : !workouts.length ? `${PUSH_UP_SETS} sets × 10 reps` : 'Scheduled'}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-[#a1ebff]" aria-hidden="true" />
            </Link>
          </li>;
        })}
      </ul>
      <Button asChild variant="outline" size="sm" className="mt-4"><Link to="/plan">Open plan</Link></Button>
    </section>
  );
}
