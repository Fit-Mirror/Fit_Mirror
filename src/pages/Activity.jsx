import { format } from 'date-fns';
import { ChevronRight, Dumbbell, Swords, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import TrainingProgress from '@/components/profile/TrainingProgress';
import { useAuth } from '@/lib/AuthContext';
import { useTraining } from '@/lib/webTraining';

export default function Activity() {
  const { user } = useAuth();
  const { sessions, progress, isLoading, isError } = useTraining();
  const activeDays = new Set(sessions.map(session => session.day)).size;
  return (
    <div className="fit-page">
      <h1 className="fit-title">Activity</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">{activeDays} active {activeDays === 1 ? 'day' : 'days'} · {sessions.length} {sessions.length === 1 ? 'workout' : 'workouts'} logged</p>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="fit-panel">
          <h2 className="font-space text-xl font-bold">Workout history</h2>
          {isLoading && <p role="status" className="mt-3 text-sm text-muted-foreground">Loading your history…</p>}
          {isError && <p role="alert" className="mt-3 text-sm text-muted-foreground">Online workout history couldn’t load.</p>}
          {!isLoading && !sessions.length && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3">
              <p className="text-sm text-muted-foreground">{user ? 'Your workouts appear here after practice.' : 'Sign in to view your workout history.'}</p>
              <Button variant="outline" asChild><Link to={user ? '/exercise' : '/login'}>{user ? 'Browse exercises' : 'Sign in'}</Link></Button>
            </div>
          )}
          <ul className="mt-3 space-y-2">
            {sessions.map(session => <li key={session.id}>
              <Link to={session.href} className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-3 hover:border-accent/50">
                <Dumbbell className="size-5 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{session.title || 'Workout'}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{format(new Date(session.at), 'MMM d, yyyy')} · {session.mode === 'camera'
                    ? 'Camera practice' : session.mode === 'manual' ? 'Manually logged' : session.passed ? 'Passed' : 'Attempt recorded'}{Number.isFinite(session.score) ? ` · ${session.score}%` : ''}</p>
                </div>
                <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>)}
          </ul>
        </section>
        <div className="grid gap-4">
          <TrainingProgress progress={progress} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Button asChild variant="outline"><Link to="/achievements"><Trophy className="size-4" /> Achievements</Link></Button>
            <Button asChild variant="outline"><Link to="/challenge"><Swords className="size-4" /> Challenge</Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
