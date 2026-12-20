import { useEvent, useEventListener } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';
import {
  ANGLE_JOINTS, detectOnVideo, landmark, POSE_CONNECTIONS, PoseCamera, useCameraPermission, visibilityOf,
} from 'react-native-pose-detection';
import { Button, Card, Loader, Notice, Screen, colors, styles } from './ui';
import { poseMatch, referenceAt, REFERENCE_FPS } from './videoPractice.mjs';

const ANGLES = ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftHip', 'rightHip', 'leftKnee', 'rightKnee'];
const BODY_CONNECTIONS = POSE_CONNECTIONS.filter(pair => pair.every(joint => /Shoulder|Elbow|Wrist|Hip|Knee|Ankle/.test(joint)));
const CAMERA_DATA = { mode: 'throttled', throttleMs: 100, angles: ANGLES };
const CAMERA_OVERLAY = { color: colors.primary, lineWidth: 2, pointRadius: 3 };
const MIN_VISIBILITY = 0.55;
let downloadSequence = 0;

function visibleAngles(frame) {
  return Object.fromEntries(ANGLES.filter(joint => Number.isFinite(frame.angles?.[joint])
    && ANGLE_JOINTS[joint].every(point => visibilityOf(frame, point) >= MIN_VISIBILITY))
    .map(joint => [joint, frame.angles[joint]]));
}

function referenceSkeleton(frame) {
  return BODY_CONNECTIONS.flatMap(pair => {
    const points = pair.map(joint => landmark(frame, joint));
    return points.every(point => point.visibility >= MIN_VISIBILITY
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1) ? [points] : [];
  });
}

function useReferenceVideo(uri, retry) {
  const [status, setStatus] = useState({ message: 'Preparing the demo…' });

  useEffect(() => {
    const abort = new AbortController();
    let temporary;
    let task;
    let ready = false;
    let stage = 'download';

    function removeDownload() {
      try {
        if (temporary?.exists) temporary.delete();
      } catch {
        // The OS can reclaim the cache if deletion fails.
      }
    }

    async function prepare() {
      setStatus({ message: 'Preparing the demo…' });
      let localUri = uri.trim();
      try {
        if (/^https?:\/\//i.test(localUri)) {
          const extension = localUri.split(/[?#]/)[0].match(/\.[a-z0-9]{2,5}$/i)?.[0] || '.mp4';
          temporary = new Directory(Paths.cache, `fit-mirror-practice-${Date.now()}-${++downloadSequence}`);
          temporary.create();
          const target = new File(temporary, `demo${extension}`);
          const download = await File.downloadFileAsync(localUri, target, { signal: abort.signal });
          localUri = download.uri;
        }
        if (abort.signal.aborted) return;
        stage = 'analysis';
        setStatus({ message: 'Finding poses in the demo…' });
        task = detectOnVideo(localUri, { fps: REFERENCE_FPS, angles: ANGLES, onProgress(progress) {
          if (!abort.signal.aborted) setStatus({ message: `Finding poses in the demo… ${Math.floor(progress * 100)}%` });
        } });
        const frames = await task.frames;
        if (abort.signal.aborted) return;
        const poses = frames.map(frame => ({
          timestamp: frame.timestamp, angles: visibleAngles(frame), skeleton: referenceSkeleton(frame),
        }));
        if (!poses.some(pose => Object.keys(pose.angles).length >= 3)) {
          setStatus({ error: 'The demo does not show enough visible joints for camera matching.' });
          return;
        }
        ready = true;
        setStatus({ uri: localUri, poses });
      } catch {
        if (!abort.signal.aborted) {
          setStatus({ error: stage === 'download' ? 'Fit Mirror could not download the demo.' : 'Fit Mirror could not analyze this video on this device.' });
        }
      } finally {
        task = null;
        if (!ready) removeDownload();
      }
    }

    prepare();
    return () => {
      abort.abort();
      task?.cancel();
      if (ready) removeDownload();
    };
  }, [uri, retry]);

  return status;
}

function Skeleton({ segments, layout, videoSize }) {
  if (!segments?.length || !layout || !videoSize?.width || !videoSize?.height) return null;
  const scale = Math.min(layout.width / videoSize.width, layout.height / videoSize.height);
  const width = videoSize.width * scale;
  const height = videoSize.height * scale;
  return <View pointerEvents="none" style={[practiceStyles.skeleton, {
    width, height, left: (layout.width - width) / 2, top: (layout.height - height) / 2,
  }]}>
    {segments.map(([from, to], index) => {
      const dx = (to.x - from.x) * width;
      const dy = (to.y - from.y) * height;
      const length = Math.hypot(dx, dy);
      return <View key={index} style={[practiceStyles.bone, {
        width: length, left: (from.x + to.x) * width / 2 - length / 2, top: (from.y + to.y) * height / 2 - 1,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }]} />;
    })}
  </View>;
}

function LivePractice({ workout, reference, onBack, onComplete }) {
  const permission = useCameraPermission();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [facing, setFacing] = useState('front');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [layout, setLayout] = useState(null);
  const [cameraAngles, setCameraAngles] = useState(null);
  const [practiced, setPracticed] = useState(false);
  const [ended, setEnded] = useState(false);
  const lastPose = useRef(0);
  const finishing = useRef(false);
  const returningFromSettings = useRef(false);
  const player = useVideoPlayer(reference.uri, instance => {
    instance.timeUpdateEventInterval = 0.1;
  });
  const { currentTime } = useEvent(player, 'timeUpdate', { currentTime: 0 });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: false });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { videoTrack } = useEvent(player, 'videoTrackChange', { videoTrack: player.videoTrack });
  const { availableVideoTracks } = useEvent(player, 'sourceLoad', { availableVideoTracks: player.availableVideoTracks });
  const referencePose = referenceAt(reference.poses, currentTime * 1000);
  const cameraOn = active && permission.granted && !cameraError;
  const match = cameraReady && cameraOn ? poseMatch(cameraAngles, referencePose?.angles) : null;
  const requestPermission = permission.request;

  useEventListener(player, 'playToEnd', () => setEnded(true));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setActive(state === 'active');
      if (state !== 'active') {
        player.pause();
        setCameraReady(false);
        setCameraAngles(null);
      } else if (returningFromSettings.current) {
        returningFromSettings.current = false;
        requestPermission();
      }
    });
    return () => subscription.remove();
  }, [player, requestPermission]);

  useEffect(() => {
    if (!cameraOn) return;
    const timer = setInterval(() => {
      if (Date.now() - lastPose.current > 550) setCameraAngles(null);
    }, 200);
    return () => clearInterval(timer);
  }, [cameraOn]);

  useEffect(() => {
    if (isPlaying && match !== null) setPracticed(true);
  }, [isPlaying, match]);

  function togglePlayback() {
    if (isPlaying) player.pause();
    else {
      if (ended) player.currentTime = 0;
      setEnded(false);
      player.play();
    }
  }

  function flip() {
    setCameraReady(false);
    setCameraAngles(null);
    player.pause();
    setFacing(value => value === 'front' ? 'back' : 'front');
  }

  return <Screen title={workout.title} intro="Keep your body in view, then play the demo and follow along." onBack={onBack}>
    <View style={practiceStyles.previews}>
      <View style={practiceStyles.column}>
        <Text style={styles.heading}>Demo</Text>
        <View style={practiceStyles.preview} onLayout={event => setLayout(event.nativeEvent.layout)}>
          <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls={false} contentFit="contain" surfaceType="textureView" />
          <Skeleton segments={referencePose?.skeleton} layout={layout} videoSize={(videoTrack || availableVideoTracks?.[0])?.size} />
        </View>
      </View>
      <View style={practiceStyles.column}>
        <Text style={styles.heading}>Your camera</Text>
        <View style={practiceStyles.preview}>
          {cameraOn && <PoseCamera key={facing} style={StyleSheet.absoluteFill} facing={facing}
            overlay={CAMERA_OVERLAY} data={CAMERA_DATA} onReady={() => setCameraReady(true)}
            onPose={frame => {
              lastPose.current = Date.now();
              setCameraAngles(visibleAngles(frame));
            }} onError={event => {
              if (!event.fatal) return;
              player.pause();
              setCameraReady(false);
              setCameraAngles(null);
              setCameraError(true);
            }} />}
          {cameraOn && !cameraReady && <Loader />}
        </View>
      </View>
    </View>
    <Card>
      {status === 'error' ? <Notice error>The demo could not play on this device.</Notice>
        : cameraError ? <Notice error>The camera could not start.</Notice>
        : !permission.granted ? <Notice>{permission.pending ? 'Checking camera access…' : 'Allow camera access to compare your movements.'}</Notice>
        : match !== null ? <Text style={styles.heading}>Pose match · {match}%</Text>
        : <Notice>{referencePose && Object.keys(referencePose.angles).length >= 3
          ? 'Keep the same joints visible as in the demo.' : 'Waiting for a clear pose in the demo.'}</Notice>}
    </Card>
    {!permission.granted && !permission.pending && <Button label={permission.canAskAgain ? 'Allow camera' : 'Open settings'}
      icon="camera-outline" onPress={() => {
        if (permission.canAskAgain) requestPermission();
        else {
          returningFromSettings.current = true;
          Linking.openSettings().catch(() => { returningFromSettings.current = false; });
        }
      }} />}
    {cameraError && <Button label="Retry camera" icon="refresh-outline" onPress={() => setCameraError(false)} />}
    <Button label={ended ? 'Replay demo' : isPlaying ? 'Pause demo' : 'Play demo'} icon={isPlaying ? 'pause' : 'play'}
      disabled={!isPlaying && (status !== 'readyToPlay' || !cameraReady)} onPress={togglePlayback} />
    <Button label="Flip camera" icon="camera-reverse-outline" kind="secondary" disabled={!cameraReady} onPress={flip} />
    {practiced && <Button label="Finish practice" icon="checkmark" kind="secondary" onPress={() => {
      if (finishing.current) return;
      finishing.current = true;
      onComplete();
    }} />}
  </Screen>;
}

export default function VideoPractice({ workout, uri, onBack, onComplete }) {
  const [retry, setRetry] = useState(0);
  const reference = useReferenceVideo(uri, retry);
  if (reference.uri) return <LivePractice workout={workout} reference={reference} onBack={onBack} onComplete={onComplete} />;
  return <Screen title={workout.title} onBack={onBack}>
    {reference.error ? <>
      <Notice error>{reference.error}</Notice>
      <Button label="Try again" icon="refresh-outline" onPress={() => setRetry(value => value + 1)} />
    </> : <>
      <Loader />
      <Text style={styles.copy}>{reference.message}</Text>
    </>}
  </Screen>;
}

const practiceStyles = StyleSheet.create({
  previews: { flexDirection: 'row', gap: 10 },
  column: { flex: 1, gap: 6 },
  preview: {
    aspectRatio: 0.85, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  skeleton: { position: 'absolute', overflow: 'hidden' },
  bone: { position: 'absolute', height: 2, backgroundColor: colors.primary },
});
