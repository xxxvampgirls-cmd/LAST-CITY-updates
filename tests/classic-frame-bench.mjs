import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeFrameTimes, createFrameSample } from '../arena/classic-frame-bench.mjs';

test('slowest one percent averages frame times, including stalls over 500ms', () => {
  const times = Array(198).fill(8);
  times.push(20, 780);
  assert.deepEqual(summarizeFrameTimes(times), {
    intervals: 200, durationMs: 2384, fps: 200000 / 2384,
    low1: 2.5, p95: 8, p99: 8, maxMs: 780, stalls50: 1,
  });
});

test('render sample starts at first frame and ends no sooner than the requested wall time', () => {
  const sample = createFrameSample(100);
  assert.equal(sample.frame(500), null);
  assert.equal(sample.frame(510), null);
  const result = sample.frame(605);
  assert.equal(result.durationMs, 105);
  assert.equal(result.intervals, 2);
  assert.equal(result.stalls50, 1);
  assert.equal(sample.frame(750), result);
});

test('initial frame and duplicate clock values do not produce an interval', () => {
  const sample = createFrameSample(10);
  assert.equal(sample.frame(20), null);
  assert.equal(sample.frame(20), null);
  assert.equal(sample.frame(19), null);
  assert.equal(sample.frame(30).intervals, 1);
});
