import { useMemo, useState } from 'react';
import { Alert, Image, ImageBackground, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, Chip, Icon, Loader, Notice, Screen, WorkoutRow, colors, styles } from './ui';
import { BUILT_IN_WORKOUTS, DEMO_WORKOUT, EXERCISES, TEST_WORKOUTS, REWARD_ITEMS, walletBalance, workoutPractice } from './flow.mjs';
import TrainingStatus, { TodaysWorkout } from './TrainingStatus';
import { deviceSession, publishWorkout, requireData, supabase } from './data';
import { createFitMirrorAuth, passwordHint, validSignupPassword, validSignupUsername, validEmailCode } from '../src/lib/fitMirrorAuth';

const auth = createFitMirrorAuth(supabase, process.env.EXPO_PUBLIC_FIT_MIRROR_API_URL, deviceSession);

const FILTERS = ['All', 'Strength', 'Cardio', 'Mobility', 'HIIT', 'Yoga', 'Calisthenics', 'Coaching'];

function Video({ uri, autoPlay = false }) {
  const player = useVideoPlayer(uri, player => {
    if (autoPlay) player.play();
  });
  return <VideoView player={player} style={layout.video} contentFit="contain" nativeControls />;
}

function PushUpPreview() {
  const [playing, setPlaying] = useState(false);
  return <Card style={layout.previewCard}>
    {playing ? <Video uri={require('./assets/push-up-preview.mp4')} autoPlay /> : (
      <Pressable accessibilityRole="button" accessibilityLabel="Play push-up demonstration" onPress={() => setPlaying(true)} style={layout.previewPoster}>
        <Image source={require('./assets/push-up-preview.jpg')} resizeMode="contain" style={layout.posterImage} />
        <View style={layout.previewPlay}><Icon name="play" size={26} color={colors.onAction} /></View>
      </Pressable>
    )}
    <View style={styles.row}>
      <Text style={styles.heading}>Watch the demo</Text>
      <Text style={styles.eyebrow}>0:10</Text>
    </View>
  </Card>;
}

export function Feed({ workouts, open, loading, error, demo }) {
  const [filter, setFilter] = useState('All');
  const [order, setOrder] = useState(() => Math.random());
  const shuffled = useMemo(() => {
    const items = [...BUILT_IN_WORKOUTS, ...workouts.filter(workout => !BUILT_IN_WORKOUTS.some(item => item.id === workout.id))];
    let seed = Math.floor(order * 2147483646) + 1;
    for (let index = items.length - 1; index > 0; index--) {
      seed = seed * 16807 % 2147483647;
      const other = seed % (index + 1);
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }, [workouts, order]);
  const items = filter === 'All' ? shuffled : shuffled.filter(workout => workout.exercise_label === filter);
  return (
    <Screen title="Exercise" intro={demo ? 'Preview posts stay on this phone.' : undefined}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {['All', ...EXERCISES, ...TEST_WORKOUTS.map(workout => workout.exercise_label)].map(item => <Chip key={item} label={item} active={filter === item} onPress={() => setFilter(item)} />)}
      </ScrollView>
      {filter === 'All' && items.length > 1 && <Button label="Shuffle feed" icon="shuffle-outline" kind="quiet" onPress={() => setOrder(Math.random())} />}
      {loading && <Loader />}
      {!!error && <Notice error>{error}</Notice>}
      {!loading && !items.length && <Notice>There are no workouts in this category yet.</Notice>}
      {items.map(workout => <WorkoutRow key={workout.id} workout={workout} onPress={() => open(workout)} />)}
    </Screen>
  );
}

export function Workout({ workout, state, demo, back, save, like, schedule, download, start, preview, log, tip }) {
  const [more, setMore] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const saved = Boolean(state.saved[workout.id]);
  const liked = state.liked.includes(workout.id);
  const downloaded = state.downloads[workout.id];
  const uri = downloaded?.uri && new File(downloaded.uri).exists ? downloaded.uri : workout.video_url;
  const practice = workoutPractice(workout, uri);
  const showPushUpPreview = workout.id === DEMO_WORKOUT.id;

  async function run(action, message) {
    setBusy(true);
    setNotice(null);
    try { await action(); setNotice({ message }); }
    catch (error) { setNotice({ message: error.message || 'Try again.', error: true }); }
    finally { setBusy(false); }
  }

  function fromMenu(action) {
    setMore(false);
    action();
  }

  return (
    <Screen title={workout.title} intro={showPushUpPreview ? 'Strength · Beginner · 3 sets × 10 reps' : `${workout.creator_name || 'Fit Mirror'} · ${workout.difficulty || 'Workout'}`}
      onBack={back} headerAction={<Pressable accessibilityRole="button" accessibilityLabel="More workout actions" style={layout.menuTrigger} onPress={() => setMore(true)}>
        <Icon name="ellipsis-horizontal" />
      </Pressable>}>
      {!!uri && <Video key={uri} uri={uri} />}
      {!showPushUpPreview && !!workout.description && <Text style={styles.copy}>{workout.description}</Text>}
      {workout.instructions?.map((instruction, index) => <Text key={instruction} style={styles.copy}>{index + 1}. {instruction}</Text>)}
      {showPushUpPreview && <PushUpPreview />}
      {practice === 'timed' ? <Button label={`Start ${workout.duration_seconds}s test`} icon="timer-outline" onPress={() => start(practice)} />
        : practice !== 'manual' ? <Button label="Start camera practice" icon="camera-outline" onPress={() => start(practice, uri)} />
        : <Button label="Log workout" icon="checkmark" onPress={log} />}
      <View style={layout.actions}>
        <View style={layout.scheduleAction}><Button label="Add to plan" icon="calendar-outline" kind="secondary" onPress={schedule} /></View>
        <Button label={saved ? 'Saved' : 'Save'} icon={saved ? 'bookmark' : 'bookmark-outline'} kind="secondary" disabled={busy}
          onPress={() => run(() => save(workout), saved ? 'Removed from Saved.' : 'Added to Saved.')} />
      </View>
      {showPushUpPreview && <View style={layout.tips}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showTips }} onPress={() => setShowTips(value => !value)} style={[styles.row, layout.tipToggle]}>
          <Text style={styles.heading}>Form tips</Text><Icon name={showTips ? 'chevron-up' : 'chevron-down'} />
        </Pressable>
        {showTips && <View style={styles.section}>
          <Text style={styles.copy}>Start with your hands under your shoulders. Keep your body straight as you lower your chest and press back up.</Text>
          <Text style={styles.copy}>For camera feedback, set your phone low and side-on.</Text>
        </View>}
      </View>}
      {busy && <Loader />}
      {notice && <Notice error={notice.error}>{notice.message}</Notice>}
      <Modal visible={more} transparent animationType="fade" onRequestClose={() => setMore(false)}>
        <View style={layout.menuBackdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss more actions" style={StyleSheet.absoluteFill} onPress={() => setMore(false)} />
          <Card style={layout.menu}>
            <Text style={styles.heading}>More actions</Text>
            {practice === 'video' && <Button label="Log workout" icon="checkmark" kind="secondary" onPress={() => fromMenu(log)} />}
            <Button label={liked ? 'Unlike workout' : 'Like workout'} icon={liked ? 'heart' : 'heart-outline'} kind="secondary" disabled={busy}
              onPress={() => fromMenu(() => run(() => like(workout), liked ? 'Like removed.' : 'Workout liked.'))} />
            {!!workout.video_url && !downloaded && <Button label="Watch offline" icon="download-outline" kind="secondary" disabled={busy}
              onPress={() => fromMenu(() => run(() => download(workout), 'Saved in Downloads.'))} />}
            {(workout.test_only || (workout.demo && workout.tracker)) && <Button label={workout.test_only ? 'Simulate completion now' : 'Preview a completed workout'}
              icon="flask-outline" kind="secondary" onPress={() => fromMenu(preview)} />}
            {demo && !workout.test_only && workout.creator_name !== 'You' && <Button label="Tip 5 test FIT" icon="heart-circle-outline" kind="secondary" disabled={busy}
              onPress={() => fromMenu(() => run(() => tip(workout), `Sent 5 test FIT to ${workout.creator_name}.`))} />}
            <Button label="Close" kind="quiet" onPress={() => setMore(false)} />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

export function Result({ attempt, back, showPlan, showWallet, showProgress }) {
  return (
    <Screen title={attempt.mode === 'preview' ? 'Preview complete' : 'Workout complete'} intro={attempt.title} onBack={back}>
      <Card style={layout.hero}>
        <View style={layout.completionHalo}><Icon name="checkmark" size={42} color={colors.light} /></View>
        <Text style={layout.heroTitle}>{attempt.testOnly ? `${attempt.durationSeconds}s test recorded` : attempt.mode === 'manual' ? 'Session logged'
          : attempt.sets ? `${attempt.sets} ${attempt.sets > 1 ? 'sets' : 'set'} of 10 reps` : 'Camera practice recorded'}</Text>
        <Text style={styles.copy}>{attempt.testOnly ? 'Test data only. This result does not change your training level or FIT balance.' : attempt.mode === 'preview' ? 'This was a simulated set. Your plan and test balance reflect the preview.'
          : attempt.mode === 'manual' ? 'This was logged manually.' : 'Saved to today’s activity.'}</Text>
        {!!attempt.trainingStat && <Text style={styles.heading}>{attempt.trainingStat[0].toUpperCase() + attempt.trainingStat.slice(1)} +{attempt.trainingPoints || 0}{attempt.mode === 'preview' ? ' test points' : ' training points'}</Text>}
        {!!attempt.trainingStat && !attempt.trainingPoints && <Text style={styles.copy}>{attempt.mode === 'manual' ? 'Manual logs do not award training points.' : 'Points for this workout were already recorded today. You can keep practicing.'}</Text>}
        {!!attempt.reward && <Text style={layout.eyebrow}>+{attempt.reward} TEST FIT</Text>}
      </Card>
      <Button label="See your plan" icon="calendar-outline" onPress={showPlan} />
      <Button label={attempt.mode === 'preview' ? 'View test progress' : 'View training progress'} icon="trending-up-outline" kind="secondary" onPress={showProgress} />
      {!attempt.testOnly && <Button label="View wallet" icon="wallet-outline" kind="quiet" onPress={showWallet} />}
    </Screen>
  );
}

export function Profile({ user, state, go, open, openPlan, initialSimulated = false }) {
  const [simulated, setSimulated] = useState(initialSimulated);
  const name = user?.user_metadata?.username || user?.email || 'Preview profile';
  const sessions = state.attempts.filter(attempt => attempt.mode !== 'preview');
  const days = new Set(sessions.map(attempt => attempt.day));
  return (
    <Screen title="Your progress">
      <Card><Text style={layout.eyebrow}>{user ? 'FIT MIRROR ACCOUNT' : 'PREVIEW MODE'}</Text><Text style={layout.heroTitle}>{name}</Text>
        <Text style={styles.copy}>{sessions.filter(attempt => attempt.passed !== false).length} completed sessions · {Object.keys(state.saved).length} saved workouts</Text></Card>
      <View style={styles.chips}>
        <Chip label="Training" active={!simulated} onPress={() => setSimulated(false)} />
        <Chip label="Test progression" active={simulated} onPress={() => setSimulated(true)} />
      </View>
      <TrainingStatus attempts={state.attempts} simulated={simulated} />
      <TodaysWorkout schedule={state.schedule} attempts={state.attempts} open={open} openPlan={openPlan} />
      <Text style={styles.copy}>Consistency · {days.size} active days</Text>
      {[
        ['saved', 'Saved workouts', 'bookmark-outline'], ['history', 'Workout history', 'pulse-outline'], ['achievements', 'Achievements', 'medal-outline'],
        ['downloads', 'Downloads', 'download-outline'], ['wallet', 'FIT wallet', 'wallet-outline'],
        ['challenge', 'Push-up challenge', 'trophy-outline'], ['account', user ? 'Account settings' : 'Sign in or create an account', 'person-circle-outline'],
      ].map(([key, title, icon]) => <Button key={key} label={title} icon={icon} kind="secondary" onPress={() => go(key)} />)}
    </Screen>
  );
}

export function Library({ section, state, back, open, removeDownload }) {
  const saved = Object.values(state.saved);
  const downloads = Object.values(state.downloads);
  const history = state.attempts;
  return (
    <Screen title={section === 'saved' ? 'Saved workouts' : section === 'downloads' ? 'Downloads' : 'Workout history'} onBack={back}>
      {section === 'saved' && (saved.length ? saved.map(workout => <WorkoutRow key={workout.id} workout={workout} onPress={() => open(workout)} />)
        : <Notice>Save a workout from the feed to see it here.</Notice>)}
      {section === 'history' && (history.length ? history.map(attempt => <Card key={attempt.id}>
        <Text style={styles.heading}>{attempt.title}</Text><Text style={styles.copy}>{attempt.day} · {attempt.mode === 'preview' ? 'Simulated'
          : attempt.mode === 'manual' ? 'Manually logged' : attempt.sets ? `${attempt.sets * 10} tracked reps` : 'Camera practice'}</Text>
      </Card>) : <Notice>Your completed sessions will appear here.</Notice>)}
      {section === 'downloads' && (downloads.length ? downloads.map(workout => (
        <Card key={workout.id}>
          <Text style={styles.heading}>{workout.title}</Text>
          <Button label="Watch offline" icon="play" kind="secondary" onPress={() => open(workout)} />
          {workout.allow_video_export === true && <Button label="Save to device" icon="share-outline" kind="secondary" onPress={async () => {
            try {
              if (!new File(workout.uri).exists) throw new Error('Download the video again to save a copy.');
              if (!(await Sharing.isAvailableAsync())) throw new Error('This device cannot export the file.');
              await Sharing.shareAsync(workout.uri);
            } catch (error) { Alert.alert('Could not export', error.message); }
          }} />}
          <Button label="Remove download" kind="quiet" onPress={() => removeDownload(workout)} />
        </Card>
      )) : <Notice>Download a creator video to watch it offline here.</Notice>)}
    </Screen>
  );
}

export function Wallet({ state, back, demo }) {
  return (
    <Screen title="FIT wallet" intro="Explore how earning, tipping, and redemption would work." onBack={back}>
      <Card style={layout.hero}>
        <Text style={layout.eyebrow}>TEST BALANCE</Text>
        <Text style={layout.heroTitle}>{walletBalance(state)} FIT</Text>
        <Text style={styles.copy}>{demo ? 'Earn up to 40 test FIT per day and 100 per workout in this preview.' : 'Your preview balance is available when signed out. Device testing uses simulated payouts.'}</Text>
      </Card>
      <Text style={styles.heading}>Redemption preview</Text>
      {REWARD_ITEMS.map(item => <Button key={item.id} label={item.name} icon={item.icon} kind="secondary" onPress={() => Alert.alert(item.name, 'This is a preview of a future reward.')} />)}
      <Text style={styles.heading}>Activity</Text>
      {state.transactions.length ? state.transactions.map(item => <Card key={item.id}><View style={styles.row}>
        <View style={layout.heroText}><Text style={styles.heading}>{item.title}</Text><Text style={styles.copy}>{item.day}</Text></View>
        <Text style={layout.eyebrow}>{item.amount > 0 ? '+' : ''}{item.amount} FIT</Text>
      </View></Card>) : <Notice>No test transactions yet.</Notice>}
    </Screen>
  );
}

const categories = FILTERS.slice(1, -1);

export function Create({ user, finish, makeId }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('strength');
  const [difficulty, setDifficulty] = useState('beginner');
  const [exercise, setExercise] = useState(null);
  const [video, setVideo] = useState(null);
  const [mayExport, setMayExport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pick() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false });
      if (!result.canceled) setVideo(result.assets[0]);
    } catch (err) { setError(err.message); }
  }

  async function publish() {
    if (!title.trim() || !video || !exercise) { setError('Enter a title, choose an exercise, and select a workout video.'); return; }
    setBusy(true);
    setError('');
    try {
      finish(await publishWorkout({ user, id: makeId(), video, fields: {
        title: title.trim(), description: description.trim(), category, difficulty, exercise_label: exercise, allow_video_export: mayExport,
        target_muscle: 'full_body', pass_threshold: 75, duration_seconds: Math.max(1, Math.round((video.duration || 30000) / 1000)),
      } }));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <Screen title="Create a workout" intro={user ? 'Publish a video to the Fit Mirror feed.' : 'Create a preview post that stays on this phone.'}>
      <TextInput value={title} onChangeText={setTitle} accessibilityLabel="Workout title" placeholder="Workout title" placeholderTextColor={colors.muted} maxLength={100} style={styles.input} />
      <TextInput multiline value={description} onChangeText={setDescription} accessibilityLabel="Description" placeholder="Description" placeholderTextColor={colors.muted} maxLength={1000} style={[styles.input, layout.textArea]} />
      <Text style={styles.heading}>Category</Text>
      <View style={styles.chips}>{categories.map(label => <Chip key={label} label={label} active={category === label.toLowerCase()} onPress={() => setCategory(label.toLowerCase())} />)}</View>
      <Text style={styles.heading}>Exercise label</Text>
      <View style={styles.chips}>{EXERCISES.map(label => <Chip key={label} label={label} active={exercise === label} onPress={() => setExercise(label)} />)}</View>
      <Text style={styles.heading}>Difficulty</Text>
      <View style={styles.chips}>{['beginner', 'intermediate', 'advanced'].map(level => <Chip key={level} label={level} active={level === difficulty} onPress={() => setDifficulty(level)} />)}</View>
      <Button label={video ? video.fileName || 'Change selected video' : 'Choose video'} icon="videocam-outline" kind="secondary" onPress={pick} disabled={busy} />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: mayExport }} onPress={() => setMayExport(value => !value)} style={styles.row}>
        <Text style={styles.copy}>Allow viewers to save a copy outside Fit Mirror</Text><Icon name={mayExport ? 'checkbox' : 'square-outline'} />
      </Pressable>
      {!!error && <Notice error>{error}</Notice>}
      <Button label={busy ? 'Publishing…' : user ? 'Publish workout' : 'Publish preview'} icon="cloud-upload-outline" onPress={publish} disabled={busy} />
    </Screen>
  );
}

export function Account({ user, back }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const signup = mode === 'signup';
  const verifying = mode === 'verify';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canSubmit = user || (validEmail && (
    verifying ? validEmailCode(code) : signup
      ? validSignupUsername(name) && validSignupPassword(password)
      : Boolean(password)
  ));

  function switchMode(next) {
    setMode(next);
    setCode('');
    setNotice(null);
    setShowPassword(false);
  }

  async function run(action) {
    setNotice(null);
    setBusy(true);
    try { await action(); }
    catch (err) { setNotice({ message: err.message, error: true }); }
    finally { setBusy(false); }
  }

  function submit() {
    return run(async () => {
      if (user) requireData(await supabase.auth.signOut({ scope: 'local' }));
      else if (verifying) {
        await auth.verifySignup(email, code, rememberDevice);
        switchMode('login');
      } else if (signup) {
        await auth.register({ email, password, username: name });
        setPassword('');
        switchMode('verify');
      } else {
        await auth.login(email, password, rememberDevice);
        setPassword('');
      }
    });
  }

  function resend() {
    return run(async () => {
      await auth.resendSignup(email);
      setCode('');
      setNotice({ message: 'Check your inbox and spam folder for the latest email.' });
    });
  }

  const title = user ? 'Account settings' : verifying ? 'Verify your email' : signup ? 'Create an account' : 'Welcome back';
  const submitLabel = user ? 'Sign out' : verifying ? 'Verify and sign in' : signup ? 'Send verification code' : 'Sign in';
  const authHero = !user && (
    <ImageBackground source={require('./assets/auth-sunset.jpg')} style={layout.authHero}>
      <View style={layout.authShade} pointerEvents="none" />
      <View style={layout.authBrand}>
        <Image source={require('./assets/icon.png')} style={styles.brandIcon} />
        <Text style={layout.authBrandName}>Fit Mirror</Text>
      </View>
      <Text style={layout.authTagline}>Find your form.</Text>
    </ImageBackground>
  );

  return (
    <Screen title={title} onBack={back} hero={authHero}>
      {user ? (
        <Card><Text style={styles.heading}>{user.email}</Text><Text style={styles.copy}>Plan dates follow your phone’s time zone.</Text></Card>
      ) : verifying ? (
        <>
          <Text style={styles.copy}>Enter the 6-digit code from the email sent to {email.trim()}.</Text>
          <View style={layout.codeEntry}>
            <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={layout.codeSlots}>
              {Array.from({ length: 6 }, (_, index) => (
                <View key={index} style={[layout.codeSlot, index === code.length && layout.codeSlotActive]}>
                  <Text style={styles.heading}>{code[index] || ''}</Text>
                </View>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Six-digit verification code"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              value={code}
              editable={!busy}
              onChangeText={(value) => setCode(value.replace(/[^0-9]/g, '').slice(0, 6))}
              caretHidden
              style={layout.codeInput}
            />
          </View>
        </>
      ) : (
        <>
          {signup && (
            <View style={layout.authField}>
              <Text style={layout.authLabel}>Username</Text>
              <TextInput accessibilityLabel="Username" placeholder="fit_legend" placeholderTextColor={colors.muted}
                value={name} onChangeText={setName} autoCapitalize="none" autoComplete="username" maxLength={20} style={[styles.input, layout.authInput]} />
              <Text style={styles.copy}>3–20 letters, numbers, or underscores.</Text>
            </View>
          )}
          <View style={layout.authField}>
            <Text style={layout.authLabel}>Email</Text>
            <TextInput accessibilityLabel="Email" placeholder="you@example.com" placeholderTextColor={colors.muted}
              value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={[styles.input, layout.authInput]} />
          </View>
          <View style={layout.authField}>
            <Text style={layout.authLabel}>Password</Text>
            <View style={layout.authPasswordRow}>
              <TextInput accessibilityLabel="Password" placeholder="Enter your password" placeholderTextColor={colors.muted}
                value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete={signup ? 'new-password' : 'current-password'} secureTextEntry={!showPassword}
                style={[styles.input, layout.authInput, layout.authPassword]} />
              <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword((visible) => !visible)} style={layout.authPasswordToggle}>
                <Icon name={showPassword ? 'eye-off-outline' : 'eye-outline'} color={colors.muted} />
              </Pressable>
            </View>
            {signup && <Text style={styles.copy}>{passwordHint}</Text>}
          </View>
        </>
      )}
      {!!notice && <Notice error={notice.error}>{notice.message}</Notice>}
      {!user && !signup && (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: rememberDevice, disabled: busy }} disabled={busy}
          onPress={() => setRememberDevice(value => !value)} style={layout.rememberDevice}>
          <Icon name={rememberDevice ? 'checkbox-outline' : 'square-outline'} />
          <Text style={[styles.copy, styles.rowText]}>Keep me logged in on this device</Text>
        </Pressable>
      )}
      <Button label={busy ? 'Please wait…' : submitLabel} disabled={busy || !canSubmit} onPress={submit} />
      {!user && verifying && (
        <>
          <Button label="Resend code" kind="quiet" disabled={busy} onPress={resend} />
          <Button label="Change email" kind="quiet" disabled={busy} onPress={() => switchMode('signup')} />
        </>
      )}
      {!user && (
        <Button label={signup || verifying ? 'Back to sign in' : 'Create an account'} kind="quiet" disabled={busy}
          onPress={() => switchMode(signup || verifying ? 'login' : 'signup')} />
      )}
      {!user && mode === 'login' && (
        <Button label="Verify an existing signup" kind="quiet" disabled={busy || !validEmail}
          onPress={() => switchMode('verify')} />
      )}
    </Screen>
  );
}

const layout = StyleSheet.create({
  authHero: { minHeight: 205, overflow: 'hidden', borderRadius: 18, backgroundColor: '#683021', padding: 16, justifyContent: 'space-between' },
  authShade: { ...StyleSheet.absoluteFillObject, backgroundColor: '#2F151A38' },
  authBrand: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', padding: 5, paddingRight: 12, borderRadius: 14, backgroundColor: '#24141CA6' },
  authBrandName: { color: colors.light, fontSize: 16, fontWeight: '800' },
  authTagline: { alignSelf: 'flex-start', color: colors.light, fontSize: 24, fontWeight: '800', textShadowColor: '#28141A', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
  authField: { gap: 5 },
  authLabel: { color: colors.light, fontSize: 13, fontWeight: '700' },
  authInput: { backgroundColor: '#2C2637' },
  authPasswordRow: { position: 'relative' },
  authPassword: { paddingRight: 55 },
  authPasswordToggle: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
  rememberDevice: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9 },
  codeEntry: { position: 'relative' },
  codeSlots: { flexDirection: 'row', gap: 8 },
  codeSlot: { flex: 1, height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  codeSlotActive: { borderColor: colors.primary },
  codeInput: { ...StyleSheet.absoluteFillObject, color: 'transparent', backgroundColor: 'transparent' },
  previewCard: { borderColor: '#7637A2' },
  previewPoster: { width: '100%', aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  posterImage: { width: '100%', height: '100%', position: 'absolute' },
  previewPlay: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.action, borderColor: colors.primary, borderWidth: 1 },
  completionHalo: { width: 82, height: 82, borderRadius: 41, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: '#381052', alignSelf: 'center', shadowColor: colors.primary, shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, marginVertical: 10 },
  hero: { backgroundColor: '#260F3D', borderColor: '#8133B8', gap: 15 },
  heroText: { flex: 1, gap: 5 },
  heroTitle: { color: colors.light, fontSize: 25, fontWeight: '800', letterSpacing: -0.4 },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  logo: { width: 62, height: 62, borderRadius: 14 },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#080D0C', borderRadius: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  scheduleAction: { flex: 1 },
  menuTrigger: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  tips: { borderTopWidth: 1, borderColor: colors.border },
  tipToggle: { minHeight: 48 },
  menuBackdrop: { flex: 1, justifyContent: 'flex-end', padding: 18, paddingBottom: 34, backgroundColor: '#09060DBC' },
  menu: { maxWidth: 500, width: '100%', alignSelf: 'center' },
  textArea: { minHeight: 95, textAlignVertical: 'top' },
});
