import { Link } from 'react-router-dom';
import { Bookmark, ChevronRight, Dumbbell, Heart } from 'lucide-react';
import { workoutPath } from '@/lib/webTraining';

export default function WorkoutCard({ workout, isLiked, isSaved, likeDelta = 0, saveDelta = 0, onLike, onSave }) {
  return (
    <article className="flex flex-wrap items-center gap-1 rounded-[15px] border border-border bg-card p-2 hover:border-accent/45 sm:flex-nowrap">
      <Link to={workoutPath(workout.id)} className="flex min-w-0 flex-[1_0_210px] items-center gap-3 rounded-xl p-1 sm:flex-1">
        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#2a2038]">
          {workout.thumbnail_url
            ? <img src={workout.thumbnail_url} alt="" loading="lazy" className="size-full object-cover" />
            : <Dumbbell className="size-5 text-accent" aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{workout.title}</span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {[workout.creator_name, workout.difficulty, workout.category].filter(Boolean).join(' · ')}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {workout.tracker ? 'Camera tracking · Strength' : workout.video_url ? 'Follow along with your camera' : 'View workout'}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
      {(onLike || onSave) && <div className="ml-auto flex shrink-0 items-center gap-1">
        <button type="button" aria-label={`Like ${workout.title}`} aria-pressed={isLiked} onClick={onLike}
          className={`inline-flex min-h-10 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-xs hover:bg-secondary ${isLiked ? 'text-accent' : 'text-muted-foreground'}`}>
          <Heart className="size-4" fill={isLiked ? 'currentColor' : 'none'} />{Math.max(0, (workout.likes || 0) + likeDelta)}
        </button>
        <button type="button" aria-label={`Save ${workout.title}`} aria-pressed={isSaved} onClick={onSave}
          className={`inline-flex min-h-10 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-xs hover:bg-secondary ${isSaved ? 'text-accent' : 'text-muted-foreground'}`}>
          <Bookmark className="size-4" fill={isSaved ? 'currentColor' : 'none'} />{Math.max(0, (workout.saves || 0) + saveDelta)}
        </button>
      </div>}
    </article>
  );
}
