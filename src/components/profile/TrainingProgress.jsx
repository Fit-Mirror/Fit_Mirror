import { Dumbbell, HeartPulse, PersonStanding } from 'lucide-react';
import stages from '../../../mobile/assets/mirror-stages.png';
import { Progress } from '@/components/ui/progress';

const STATS = [
  ['strength', 'Strength', Dumbbell],
  ['endurance', 'Endurance', HeartPulse],
  ['mobility', 'Mobility', PersonStanding],
];
const STAGES = ['Starting out', 'Building momentum', 'Growing stronger', 'Standing stronger'];

export default function TrainingProgress({ progress, profile = false }) {
  return (
    <section className={profile ? 'min-w-0 space-y-4 rounded-tr-2xl rounded-bl-2xl border border-[#443a67] border-t-[#bc91ff] bg-gradient-to-br from-[#211937] to-[#141326] p-4 sm:p-6' : 'fit-panel space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-space text-xl font-bold">{profile ? 'Training status' : 'Your training progress'}</h2>
        {!profile && <span className="fit-eyebrow">Level {progress.level}</span>}
      </div>
      {profile && (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid min-h-16 min-w-16 place-items-center rounded-tr-xl rounded-bl-xl border border-[#536b94] bg-[#151b35] p-2 font-space text-3xl font-bold text-[#a1ebff] tabular-nums">{progress.level}</span>
          <div>
            <p className="font-semibold">Level {progress.level}</p>
            <p className="text-sm text-muted-foreground">{progress.toNextLevel} training points to Level {progress.level + 1}</p>
          </div>
        </div>
      )}
      {profile && <p className="text-sm text-muted-foreground">{progress.total} total training points</p>}
      {profile && <Progress value={(progress.total % 10) * 10} aria-label="Progress toward the next training level" className="h-1.5" />}
      <div className="grid grid-cols-3 gap-2">
        {STATS.map(([key, label, Icon]) => (
          <div key={key} className="grid justify-items-center gap-1 rounded-[14px] border border-border bg-background/60 px-1 py-3">
            <Icon className="size-5 text-accent" aria-hidden="true" />
            <span className="font-space text-2xl font-bold tabular-nums">{progress.stats[key]}</span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
      {profile ? (
        <details className="text-sm text-muted-foreground">
          <summary className="cursor-pointer text-accent">Mirror stage {progress.stage + 1} of {STAGES.length}</summary>
          <div className="mt-3 flex items-center gap-4">
            <div role="img" aria-label="A figure facing its reflection" className="aspect-square w-24 shrink-0 rounded-xl bg-cover"
              style={{ backgroundImage: `url("${stages}")`, backgroundSize: '200% 200%',
                backgroundPosition: `${progress.stage % 2 ? '100%' : '0%'} ${progress.stage > 1 ? '100%' : '0%'}` }} />
            <p>{STAGES[progress.stage]}</p>
          </div>
        </details>
      ) : <>
        <Progress value={(progress.total % 10) * 10} aria-label="Progress toward the next training level" className="h-1.5" />
        <p className="text-sm text-muted-foreground">{progress.toNextLevel} points to Level {progress.level + 1}</p>
      </>}
    </section>
  );
}
