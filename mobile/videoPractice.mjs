export const REFERENCE_FPS = 8;

export function referenceAt(frames, timeMs) {
  let low = 0;
  let high = frames.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (frames[middle].timestamp < timeMs) low = middle + 1;
    else high = middle;
  }

  const before = frames[low - 1];
  const after = frames[low];
  const closest = !after || (before && timeMs - before.timestamp < after.timestamp - timeMs) ? before : after;
  return closest && Math.abs(closest.timestamp - timeMs) <= 1.5 * 1000 / REFERENCE_FPS ? closest : null;
}

export function poseMatch(camera, reference) {
  if (!camera || !reference) return null;
  let difference = 0;
  let count = 0;
  for (const [joint, referenceAngle] of Object.entries(reference)) {
    const cameraAngle = camera[joint];
    if (!Number.isFinite(cameraAngle)) continue;
    difference += Math.min(90, Math.abs(cameraAngle - referenceAngle));
    count++;
  }
  return count >= 3 ? Math.round(100 * (1 - difference / (count * 90))) : null;
}
