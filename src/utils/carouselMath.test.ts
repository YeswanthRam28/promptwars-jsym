import test from 'node:test';
import assert from 'node:assert/strict';
import {
  wrapIndex,
  getCircularOffset,
  computeVhsCardTransform,
  computeTickBarCounts,
  formatSessionTimer,
  detectSourceOs,
  computeProfileRowCurveOffset,
} from './carouselMath';

test('wrapIndex wraps positive and negative indices cleanly within 7 projects', () => {
  assert.equal(wrapIndex(0, 7), 0);
  assert.equal(wrapIndex(7, 7), 0);
  assert.equal(wrapIndex(-1, 7), 6);
  assert.equal(wrapIndex(-8, 7), 6);
});

test('getCircularOffset calculates shortest signed circular distance', () => {
  assert.equal(getCircularOffset(0, 0, 7), 0);
  assert.equal(getCircularOffset(1, 0, 7), 1);
  assert.equal(getCircularOffset(6, 0, 7), -1);
  assert.equal(getCircularOffset(5, 0, 7), -2);
  assert.equal(getCircularOffset(2, 0, 7), 2);
});

test('computeVhsCardTransform positions center and fanned side VHS sleeves accurately', () => {
  const center = computeVhsCardTransform(0, false);
  assert.equal(center.translateX, 0);
  assert.equal(center.rotateDeg, 0);
  assert.equal(center.isVisible, true);

  const left1 = computeVhsCardTransform(-1, false);
  const right1 = computeVhsCardTransform(1, false);
  assert.equal(left1.translateX, -right1.translateX);
  assert.equal(left1.rotateDeg, -right1.rotateDeg);
  assert.ok(left1.translateY > 0);

  const hidden = computeVhsCardTransform(3, false);
  assert.equal(hidden.isVisible, false);
});

test('computeTickBarCounts maps progress to ticks, dashes, and rolling year 2000->2026', () => {
  const start = computeTickBarCounts(0, 100);
  assert.equal(start.filledBars, 0);
  assert.equal(start.emptyDashes, 100);
  assert.equal(start.rollingYear, 2000);

  const mid = computeTickBarCounts(50, 100);
  assert.equal(mid.filledBars, 50);
  assert.equal(mid.emptyDashes, 50);
  assert.equal(mid.rollingYear, 2013);

  const done = computeTickBarCounts(100, 100);
  assert.equal(done.filledBars, 100);
  assert.equal(done.emptyDashes, 0);
  assert.equal(done.rollingYear, 2026);
});

test('formatSessionTimer and detectSourceOs format HUD strings properly', () => {
  assert.equal(formatSessionTimer(0), '00:00:00');
  assert.equal(formatSessionTimer(65), '00:01:05');
  assert.equal(detectSourceOs('Mozilla/5.0 (X11; Linux x86_64)'), 'LINUX');
  assert.equal(detectSourceOs('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'MACOS');
});

test('computeProfileRowCurveOffset curves text rows outward near the VHS sleeve center', () => {
  const atCenter = computeProfileRowCurveOffset(450, 450, 200, 140);
  const midWay = computeProfileRowCurveOffset(550, 450, 200, 140);
  const farAway = computeProfileRowCurveOffset(700, 450, 200, 140);
  assert.equal(atCenter, 140);
  assert.ok(midWay > 0 && midWay < 140);
  assert.equal(farAway, 0);
});
