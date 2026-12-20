import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CalendarDays, Camera, Check, Download, Dumbbell, MoreHorizontal, Shield } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { entities } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import TipCreator from '@/components/shared/TipCreator';
import { DEMO_WORKOUT, recordManualSession } from '@/lib/webTraining';
import { downloadWorkout } from '@/lib/workoutDownloads';
import preview from '../../mobile/assets/push-up-preview.mp4';
import poster from '../../mobile/assets/push-up-preview.jpg';

export default function WorkoutDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const builtin = id === DEMO_WORKOUT.id;
  const { data, isLoading, isError } = useQuery({
    queryKey: ['workout', id], queryFn: () => entities.Workout.filter({ id }), enabled: !builtin,
    select: rows => rows[0],
  });
  const workout = builtin ? DEMO_WORKOUT : data;
  const { data: saved = [], isLoading: loadingSave } = useQuery({
    queryKey: ['saved-check', id, user?.id],
    queryFn: () => entities.SavedWorkout.filter({ user_id: user.id, workout_id: id }),
    enabled: Boolean(user) && !builtin,
  });
  const save = useMutation({
    mutationFn: () => saved.length ? entities.SavedWorkout.delete(saved[0].id) : entities.SavedWorkout.create({
      workout_id: id, workout_title: workout.title, workout_category: workout.category,
      suggested_sets: 3, suggested_reps: 10, thumbnail_url: workout.thumbnail_url || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-check', id] });
      queryClient.invalidateQueries({ queryKey: ['saved-workouts'] });
    },
    onError: () => setNotice('The saved workout could not be updated.'),
  });

  function logWorkout() {
    try {
      recordManualSession(user?.id || 'guest', workout);
      setNotice('Workout logged. See it in Activity.');
    } catch { setNotice('This browser could not save the workout log.'); }
  }

  async function saveVideo() {
    if (!user) return;
    setBusy(true);
    try {
      await downloadWorkout(user.id, workout);
      setNotice('Video saved to Profile → Downloads.');
    } catch (error) { setNotice(error.message || 'The video could not be downloaded.'); }
    finally { setBusy(false); }
  }

  if (!builtin && isLoading) return <div className="fit-page" role="status">Loading workout…</div>;
  if (isError || !workout) return (
    <div className="fit-page">
      <h1 className="fit-title">Workout unavailable</h1>
      <Button asChild className="mt-5"><Link to="/exercise">Browse exercises</Link></Button>
    </div>
  );

  const source = builtin ? preview : workout.video_url;
  const planPath = `/plan?workout=${encodeURIComponent(id)}`;
  const returnTo = `/workout/${encodeURIComponent(id)}`;
  const practicePath = builtin ? '/try/push-up-practice' : `/try/${encodeURIComponent(id)}`;

  return (
    <div className="fit-page max-w-4xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Button asChild variant="ghost"><Link to="/exercise"><ArrowLeft /> Back</Link></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="outline" size="icon" aria-label="More workout actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={logWorkout}><Check className="mr-2 size-4" /> Log workout</DropdownMenuItem>
            {!builtin && source && (user
              ? <DropdownMenuItem disabled={busy} onSelect={saveVideo}><Download className="mr-2 size-4" /> Watch offline</DropdownMenuItem>
              : <DropdownMenuItem asChild><Link to="/login" state={{ returnTo }}><Download className="mr-2 size-4" /> Sign in to download</Link></DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h1 className="fit-title">{workout.title}</h1>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-2 text-sm capitalize text-muted-foreground">
        {[workout.creator_name, workout.category, workout.difficulty].filter(Boolean).join(' · ')}
        {workout.is_verified_coach && <Shield className="size-4 text-accent" aria-label="Verified coach" />}
        {workout.is_pro && <span className="fit-eyebrow">Pro</span>}
      </div>
      {source ? <video key={id} src={source} poster={builtin ? poster : workout.thumbnail_url || undefined}
        className="aspect-video max-h-[55vh] w-full rounded-[20px] border border-border bg-black object-contain"
        controls playsInline preload="metadata" aria-label={`${workout.title} demonstration`} />
        : workout.thumbnail_url ? <img src={workout.thumbnail_url} alt="" className="aspect-video max-h-[42vh] w-full rounded-[20px] object-cover" />
          : <div className="grid aspect-[3/1] place-items-center rounded-[20px] border border-border bg-card"><Dumbbell className="size-9 text-accent" aria-hidden="true" /></div>}
      {workout.description && <p className="my-5 text-sm leading-relaxed text-muted-foreground">{workout.description}</p>}
      <div className="mt-5 flex flex-wrap gap-2.5">
        {source
          ? <Button asChild className="min-h-12 grow sm:grow-0"><Link to={practicePath}><Camera /> Start camera practice</Link></Button>
          : <Button onClick={logWorkout} className="min-h-12 grow sm:grow-0"><Check /> Log workout</Button>}
        <Button asChild variant="outline" className="min-h-12"><Link to={planPath}><CalendarDays /> Add to plan</Link></Button>
        {!builtin && (user
          ? <Button variant="outline" className="min-h-12" onClick={() => save.mutate()} disabled={loadingSave || save.isPending} aria-pressed={saved.length > 0}>
            <Bookmark fill={saved.length ? 'currentColor' : 'none'} /> {saved.length ? 'Saved' : 'Save'}
          </Button>
          : <Button asChild variant="outline" className="min-h-12"><Link to="/login" state={{ returnTo }}><Bookmark /> Save</Link></Button>)}
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{notice}</p>}
      {!builtin && workout.creator_name && (workout.user_id || workout.created_by) && <div className="fit-panel mt-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">{workout.creator_name}</h2><p className="text-sm text-muted-foreground">Workout creator</p></div>
        <TipCreator creatorName={workout.creator_name} creatorUserId={workout.created_by || workout.user_id} workoutId={id} />
      </div>}
    </div>
  );
}
