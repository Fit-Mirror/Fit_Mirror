import assert from 'node:assert/strict';
import test from 'node:test';
import { poseMatch, referenceAt } from './videoPractice.mjs';

test('reference poses follow playback and disappear during gaps in detection', () => {
  const frames = [{ timestamp: 0 }, { timestamp: 125 }, { timestamp: 250 }, { timestamp: 875 }];
  assert.equal(referenceAt(frames, 0), frames[0]);
  assert.equal(referenceAt(frames, 190), frames[2]);
  assert.equal(referenceAt(frames, 500), null);
  assert.equal(referenceAt(frames, 860), frames[3]);
  assert.equal(referenceAt(frames, 130), frames[1]);
  assert.equal(referenceAt([], 0), null);
});

test('pose matching only compares joints visible in both inputs', () => {
  const demo = { leftShoulder: 100, leftElbow: 120, leftHip: 170, leftKnee: 165 };
  assert.equal(poseMatch({ leftShoulder: 100, leftElbow: 120, leftHip: 170 }, demo), 100);
  assert.equal(poseMatch({ leftShoulder: 55, leftElbow: 75, leftHip: 125, rightKnee: 165 }, demo), 50);
  assert.equal(poseMatch({ leftShoulder: 100, leftElbow: 120, rightKnee: 165 }, demo), null);
  assert.equal(poseMatch(null, demo), null);
});
