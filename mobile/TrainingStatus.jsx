import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, Icon, colors, styles } from './ui';
import { completedWorkoutIds, DEMO_WORKOUT, localDate, plannedWorkouts, PUSH_UP_SETS, TRAINING_STATS, trainingProgress } from './flow.mjs';

const STAGES = ['Starting out', 'Building momentum', 'Growing stronger', 'Standing stronger'];

const STAT_ICONS = { strength: 'barbell-outline', endurance: 'heart-outline', mobility: 'body-outline' };

export function MirrorArtwork({ stage }) {
  return <View accessible accessibilityLabel={`${STAGES[stage]}. Symbolic figure facing a stronger reflection.`} style={art.scene}>
    <Image source={require('./assets/mirror-stages.png')} resizeMode="stretch" style={[art.atlas, {
      left: stage % 2 ? '-100%' : '0%', top: stage > 1 ? '-100%' : '0%',
    }]} />
  </View>;
}

export function TrainingSummary({ attempts }) {
  const progress = trainingProgress(attempts);
  return <Card>
    <View style={styles.row}><Text style={styles.heading}>Your training progress</Text><Text style={styles.eyebrow}>Level {progress.level}</Text></View>
    <StatTiles stats={progress.stats} />
    <LevelProgress total={progress.total} />
    <Text style={styles.copy}>{progress.toNextLevel} training points to Level {progress.level + 1}</Text>
  </Card>;
}

function StatTiles({ stats }) {
  return <View style={art.statGrid}>{TRAINING_STATS.map(stat => <View key={stat} style={art.statTile}>
    <Icon name={STAT_ICONS[stat]} size={21} /><Text style={art.statNumber}>{stats[stat]}</Text><Text style={art.statName}>{stat[0].toUpperCase() + stat.slice(1)}</Text>
  </View>)}</View>;
}

function LevelProgress({ total }) {
  const points = total % 10;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel="Progress toward the next training level" accessibilityValue={{ min: 0, max: 10, now: points }} style={art.track}>
    <View style={[art.fill, { width: `${points * 10}%` }]} />
  </View>;
}

export function TodaysWorkout({ schedule, attempts, open, openPlan }) {
  const date = new Date();
  const day = localDate(date);
  const planned = plannedWorkouts(schedule, date).map(entry => entry.workout);
  const completed = completedWorkoutIds(attempts, day);
  const tests = new Set(attempts.filter(attempt => attempt.day === day && attempt.testOnly && attempt.mode === 'preview').map(attempt => attempt.workoutId));
  const isDone = workout => (workout.test_only ? tests : completed).has(workout.id);
  const count = planned.filter(isDone).length;

  return <Card style={[art.frame, art.quest]}>
    <View style={art.sectionHeader}>
      <Text accessibilityRole="header" style={styles.heading}>Today’s workout</Text>
      <Text style={art.date}>{date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
    </View>
    <Text style={styles.copy}>{planned.length ? `${count} of ${planned.length} scheduled workouts complete` : 'Nothing scheduled today. Try this suggested practice.'}</Text>
    {(planned.length ? planned : [DEMO_WORKOUT]).map(workout => {
      const done = isDone(workout);
      const status = workout.test_only ? (done ? 'Test complete' : 'Timed test') : done ? 'Completed'
        : planned.length ? 'Scheduled' : `${PUSH_UP_SETS} sets × 10 reps`;
      return <Pressable key={workout.id} accessibilityRole="button" accessibilityLabel={`${workout.title}, ${status}`} onPress={() => open(workout)}
        style={({ pressed }) => [art.workout, done && art.workoutDone, pressed && styles.dim]}>
        <View style={styles.rowText}>
          <Text style={styles.heading}>{workout.title}</Text>
          <Text style={styles.copy}>{status}</Text>
        </View>
        <Icon name={done ? 'checkmark-circle-outline' : 'chevron-forward'} color="#A1EBFF" />
      </Pressable>;
    })}
    <Button label="Open plan" icon="calendar-outline" kind="quiet" onPress={openPlan} />
  </Card>;
}

export default function TrainingStatus({ attempts, simulated = false }) {
  const [previewStage, setPreviewStage] = useState(null);
  const [showMirror, setShowMirror] = useState(false);
  const progress = trainingProgress(attempts, simulated);
  if (!simulated) return <Card style={art.frame}>
    <Text accessibilityRole="header" style={styles.heading}>Training status</Text>
    <View style={art.levelRow}>
      <Text accessible={false} accessibilityElementsHidden importantForAccessibility="no" style={art.levelValue}>{progress.level}</Text>
      <View style={styles.rowText}>
        <Text style={styles.heading}>Level {progress.level}</Text>
        <Text style={styles.copy}>{progress.toNextLevel} training points to Level {progress.level + 1}</Text>
      </View>
    </View>
    <Text style={styles.copy}>{progress.total} total training points</Text>
    <LevelProgress total={progress.total} />
    <StatTiles stats={progress.stats} />
    <Button kind="quiet" label={`${showMirror ? 'Hide' : 'View'} mirror stage ${progress.stage + 1} of ${STAGES.length}`} onPress={() => setShowMirror(value => !value)} />
    {showMirror && <>
      <MirrorArtwork stage={progress.stage} />
      <Text style={styles.heading}>{STAGES[progress.stage]}</Text>
      <Text style={styles.copy}>Mirror stage changes at levels 6, 11 and 16. It represents training progress.</Text>
    </>}
  </Card>;

  const stage = previewStage ?? progress.stage;
  return <Card>
    <View style={styles.row}><Text style={styles.heading}>Test progression</Text><Text style={styles.eyebrow}>Level {progress.level}</Text></View>
    <MirrorArtwork stage={stage} />
    <Text style={styles.heading}>{STAGES[stage]}</Text>
    <Text style={styles.copy}>Mirror stage {stage + 1} of 4 · changes at levels 6, 11 and 16. A symbol of progress, not a body prediction.</Text>
    <Text style={styles.copy}>Preview mirror appearance · points stay unchanged</Text>
    <View style={styles.chips}>
      <Chip label="Current" active={previewStage === null} onPress={() => setPreviewStage(null)} />
      {[1, 6, 11, 16].map((level, index) => <Chip key={level} label={`Level ${level}`} active={previewStage === index} onPress={() => setPreviewStage(index)} />)}
    </View>
    {TRAINING_STATS.map(stat => <View key={stat} style={styles.row}>
      <View style={art.statLabel}><Icon name={STAT_ICONS[stat]} /><Text style={styles.copy}>{stat[0].toUpperCase() + stat.slice(1)}</Text></View>
      <Text style={styles.heading}>{progress.stats[stat]} pts</Text>
    </View>)}
    <LevelProgress total={progress.total} />
    <Text style={styles.copy}>{progress.toNextLevel} points to the next level</Text>
    <Text style={styles.copy}>Simulated workouts only. These points never affect your training level or FIT balance.</Text>
  </Card>;
}

const art = StyleSheet.create({
  frame: { backgroundColor: '#211937', borderColor: '#443A67', borderTopColor: '#BC91FF', borderTopLeftRadius: 4, borderBottomRightRadius: 4 },
  quest: { backgroundColor: '#19233C', borderColor: '#434B72', borderTopColor: '#83D3EE' },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  date: { color: '#A1EBFF', fontSize: 13 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  levelValue: { minWidth: 58, textAlign: 'center', padding: 8, borderWidth: 1, borderColor: '#536B94', borderTopRightRadius: 12, borderBottomLeftRadius: 12, backgroundColor: '#151B35', color: '#A1EBFF', fontSize: 31, fontWeight: '800', fontVariant: ['tabular-nums'] },
  workout: { minHeight: 52, padding: 10, borderLeftWidth: 2, borderLeftColor: '#636899', borderRadius: 6, backgroundColor: '#211E36', flexDirection: 'row', alignItems: 'center', gap: 9 },
  workoutDone: { borderLeftColor: '#A1EBFF' },
  scene: { width: '100%', aspectRatio: 1, backgroundColor: colors.background, borderRadius: 16, overflow: 'hidden' },
  atlas: { position: 'absolute', width: '200%', height: '200%' },
  statGrid: { flexDirection: 'row', gap: 8 },
  statTile: { flex: 1, alignItems: 'center', backgroundColor: '#110F17', borderWidth: 1, borderColor: '#30243F', borderRadius: 14, paddingVertical: 14, gap: 6 },
  statNumber: { color: colors.light, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statName: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 7, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
});
