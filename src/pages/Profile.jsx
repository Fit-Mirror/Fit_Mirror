import { Activity, Bookmark, ChevronRight, Coins, Download, LogOut, Settings, Trophy, UserRound, Zap } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useWallet } from '@/lib/WalletContext';
import { useTraining } from '@/lib/webTraining';
import { Button } from '@/components/ui/button';
import SavedWorkoutsPanel from '@/components/profile/SavedWorkoutsPanel';
import WorkoutDownloads from '@/components/profile/WorkoutDownloads';
import TrainingProgress from '@/components/profile/TrainingProgress';
import TodaysWorkout from '@/components/profile/TodaysWorkout';
import WalletButton from '@/components/wallet/WalletButton';
import TransactionFeed from '@/components/wallet/TransactionFeed';

const LINKS = [
  ['Saved workouts', Bookmark, '/profile?tab=saved'],
  ['Workout history', Activity, '/activity'],
  ['Downloads', Download, '/profile?tab=downloads'],
  ['FIT wallet', Coins, '/profile?tab=wallet'],
  ['Achievements', Trophy, '/achievements'],
  ['Settings', Settings, '/settings'],
  ['Pro', Zap, '/pro'],
];

export default function Profile() {
  const { user, logout } = useAuth();
  const { connected, shortAddr, solBalance, fitBalance } = useWallet();
  const { progress, sessions, isError } = useTraining();
  const [params] = useSearchParams();
  const tab = params.get('tab');
  const displayName = user?.user_metadata?.username || user?.user_metadata?.full_name || user?.email;
  if (tab === 'schedule') return <Navigate to="/plan" replace />;

  return (
    <div className="fit-page">
      <h1 className="fit-title mb-6">Profile</h1>
      <div className="grid gap-4">
          <section className="fit-panel flex flex-wrap items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
              {displayName ? <span className="text-lg font-bold">{displayName[0].toUpperCase()}</span> : <UserRound className="size-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">{displayName || 'Guest'}</h2>
              <p className="truncate text-sm text-muted-foreground">{user ? 'Fit Mirror account' : 'Sign in to save workouts and view history.'}</p>
            </div>
            {!user && <Button asChild><Link to="/login">Sign in</Link></Button>}
          </section>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <TrainingProgress progress={progress} profile />
          <TodaysWorkout sessions={sessions} historyUnavailable={isError} />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <nav aria-label="Profile options" className="fit-panel grid gap-1.5">
            {LINKS.map(([label, Icon, path]) => (
              <Link key={path} to={path} aria-current={tab && path.endsWith(`=${tab}`) ? 'page' : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-secondary aria-[current=page]:bg-accent/15">
                <Icon className="size-4 text-accent" aria-hidden="true" /> {label}
                <ChevronRight className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
            {user && <button type="button" className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-secondary" onClick={logout}>
              <LogOut className="size-4 text-accent" /> Sign out
            </button>}
          </nav>
          {(tab === 'saved' || tab === 'downloads' || tab === 'wallet') && <section className="fit-panel">
            {!user ? <Button asChild><Link to="/login">Sign in to continue</Link></Button> : tab === 'saved' ? <SavedWorkoutsPanel />
              : tab === 'downloads' ? <WorkoutDownloads key={user.id} userId={user.id} />
                : <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-space text-xl font-bold">FIT wallet</h2>
                      <p className="mt-1 text-2xl font-semibold text-accent">{fitBalance} FIT</p>
                      {connected && <p className="text-xs text-muted-foreground">{shortAddr} · {solBalance.toFixed(4)} SOL</p>}
                    </div>
                    <WalletButton />
                  </div>
                  <TransactionFeed limit={20} />
                </div>}
          </section>}
        </div>
      </div>
    </div>
  );
}
