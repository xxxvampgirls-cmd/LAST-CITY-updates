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


test('opt-in collection retains and ranks only the 24 slowest attributable intervals', () => {
  const sample=createFrameSample(10000,true);
  let now=100;const detail={loopStart:100,simMs:3,renderMs:7,uiMs:1,navSearches:2,navExpanded:9,ticks:1,matchSeconds:12};
  sample.frame(now,detail);
  for(let i=1;i<=35;i++){
    const dt=50+i;now+=dt;
    Object.assign(detail,{loopStart:now-12,simMs:i,renderMs:6,uiMs:2,navSearches:i,navExpanded:i*10,matchSeconds:12+i});
    sample.frame(now,detail);
  }
  // Duplicate time must not mutate the captured intervals or details.
  sample.frame(now,{...detail,simMs:999});
  while(now<10100){now+=10;sample.frame(now,{...detail,loopStart:now-8,simMs:2});}
  const result=sample.frame(now);
  assert.equal(result.worstFrames.length,24);
  assert.deepEqual(result.worstFrames.map(f=>f.intervalMs),Array.from({length:24},(_,i)=>85-i));
  assert.equal(result.worstFrames[0].simMs,35);
  assert.equal(result.worstFrames[0].navExpanded,350);
  assert.equal(result.worstFrames[0].outsideLoopMs,73);
  assert.equal(result.worstFrames[0].matchSeconds,47);
  assert.equal(result.stalls50,35);
});

test('renderer phase breakdown retained as finite independent frame-specific data', () => {
  const sample=createFrameSample(100,true);
  const renderStages={guideMs:1,worldMs:78,engineMs:70,sceneMs:63,resizeMs:0,overlayMs:2,replayMs:0,shaderCompiles:1,shaderCompileMs:15,resized:false,recording:false};
  sample.frame(100,{loopStart:80});
  sample.frame(185,{loopStart:101,renderMs:81,renderStages});
  renderStages.sceneMs=999;renderStages.shaderCompileMs=NaN;
  const result=sample.frame(200,{loopStart:190});
  assert.deepEqual(result.worstFrames[0].renderStages,{guideMs:1,worldMs:78,engineMs:70,sceneMs:63,resizeMs:0,overlayMs:2,replayMs:0,shaderCompiles:1,shaderCompileMs:15,resized:false,recording:false});
});
