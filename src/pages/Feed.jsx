import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Shuffle } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { entities } from '@/api/entities';
import { supabase } from '@/api/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { useWorkoutActions } from '@/lib/useWorkoutActions';
import WorkoutCard from '@/components/shared/WorkoutCard';
import CategoryFilter from '@/components/shared/CategoryFilter';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { seedWorkoutsIfEmpty } from '@/lib/seedData';
import { DEMO_WORKOUT } from '@/lib/webTraining';
import pushUpPreview from '../../mobile/assets/push-up-preview.jpg';

function ExerciseList({ workouts, userId, liked, saved }) {
  const { likedIds, savedIds, likeDeltas, saveDeltas, toggleLike, toggleSave } = useWorkoutActions({
    initialLikedIds: liked.map(item => item.workout_id), initialSavedIds: saved.map(item => item.workout_id), userId,
  });
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      {workouts.map(workout => (
        <WorkoutCard key={workout.id} workout={workout} isLiked={likedIds.has(workout.id)} isSaved={savedIds.has(workout.id)}
          likeDelta={likeDeltas[workout.id]} saveDelta={saveDeltas[workout.id]}
          onLike={userId && !workout.demo ? () => toggleLike(workout) : undefined}
          onSave={userId && !workout.demo ? () => toggleSave(workout) : undefined} />
      ))}
    </div>
  );
}

async function engagements(table, userId) {
  const { data, error } = await supabase.from(table).select('workout_id').eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export default function Feed() {
  const [category, setCategory] = useState('all');
  const [order, setOrder] = useState([]);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    seedWorkoutsIfEmpty().then(() => queryClient.invalidateQueries({ queryKey: ['workouts'] })).catch(console.error);
  }, [queryClient]);

  const { data: workouts = [], isLoading, isError } = useQuery({
    queryKey: ['workouts'], queryFn: () => entities.Workout.list('-created_date', 50),
  });
  const liked = useQuery({
    queryKey: ['liked-workouts', userId], queryFn: () => engagements('workout_likes', userId), enabled: Boolean(userId),
  });
  const saved = useQuery({
    queryKey: ['saved-workouts', userId], queryFn: () => engagements('saved_workouts', userId), enabled: Boolean(userId),
  });

  const base = [{ ...DEMO_WORKOUT, thumbnail_url: pushUpPreview }, ...workouts.filter(workout => !workout.is_pro)];
  const orderIndex = new Map(order.map((id, index) => [id, index]));
  let items = base;
  if (category === 'trending') items = base.filter(workout => !workout.demo).sort((a, b) => (b.likes || 0) - (a.likes || 0));
  else if (category !== 'all') items = base.filter(workout => workout.category === category);
  else if (order.length) items = [...base].sort((a, b) => (orderIndex.get(a.id) ?? Infinity) - (orderIndex.get(b.id) ?? Infinity));

  function shuffle() {
    const ids = items.map(workout => workout.id);
    for (let index = ids.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [ids[index], ids[other]] = [ids[other], ids[index]];
    }
    setOrder(ids);
  }

  return (
    <div className="fit-page">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="fit-title">Exercise</h1>
        <Button asChild variant="outline"><Link to="/create"><Plus className="size-4" /> Create workout</Link></Button>
      </div>
      <CategoryFilter selected={category} onSelect={setCategory} />
      <div className="my-4 flex min-h-10 items-center justify-end">
        {category === 'all' && items.length > 1 && <Button variant="ghost" onClick={shuffle}><Shuffle className="text-accent" /> Shuffle feed</Button>}
      </div>
      {isError && <p role="alert" className="mb-4 text-sm text-muted-foreground">Published workouts couldn’t load. You can still open push-up practice.</p>}
      {isLoading || (userId && (liked.isLoading || saved.isLoading)) ? (
        <div className="grid gap-2.5 lg:grid-cols-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
      ) : items.length ? (
        <ExerciseList key={userId || 'guest'} workouts={items} userId={userId} liked={liked.data || []} saved={saved.data || []} />
      ) : <p className="fit-panel text-sm text-muted-foreground">There are no workouts in this category yet.</p>}
    </div>
  );
}
