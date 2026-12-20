import { Dumbbell, HeartPulse, PersonStanding } from 'lucide-react';
import stages from '../../../mobile/assets/mirror-stages.png';
import { Progress } from '@/components/ui/progress';

const STATS = [
  ['strength', 'Strength', Dumbbell],
  ['endurance', 'Endurance', HeartPulse],
  ['mobility', 'Mobility', PersonStanding],
];
const STAGES = ['Starting out', 'Building momentum', 'Growing stronger', 'Standing stronger'];

export default function TrainingProgress({ progress, showMirror = false }) {
  return (
    <section className="fit-panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-space text-xl font-bold">Your training progress</h2>
        <span className="fit-eyebrow">Level {progress.level}</span>
      </div>
      {showMirror && (
        <div className="flex items-center gap-4">
          <div role="img" aria-label="A figure facing its reflection" className="aspect-square w-24 shrink-0 rounded-xl bg-cover sm:w-32"
            style={{ backgroundImage: `url("${stages}")`, backgroundSize: '200% 200%',
              backgroundPosition: `${progress.stage % 2 ? '100%' : '0%'} ${progress.stage > 1 ? '100%' : '0%'}` }} />
          <div>
            <h3 className="font-semibold">{STAGES[progress.stage]}</h3>
            <p className="mt-1 text-sm text-muted-foreground">Mirror stage {progress.stage + 1} of {STAGES.length}</p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {STATS.map(([key, label, Icon]) => (
          <div key={key} className="grid justify-items-center gap-1 rounded-[14px] border border-border bg-background/60 px-1 py-3">
            <Icon className="size-5 text-accent" aria-hidden="true" />
            <span className="font-space text-2xl font-bold tabular-nums">{progress.stats[key]}</span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
      <Progress value={(progress.total % 10) * 10} aria-label="Progress toward the next training level" className="h-1.5" />
      <p className="text-sm text-muted-foreground">{progress.toNextLevel} points to Level {progress.level + 1}</p>
    </section>
  );
}
