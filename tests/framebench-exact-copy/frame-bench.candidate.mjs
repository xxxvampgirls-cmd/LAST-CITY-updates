import {summarizeRenderDetail} from './classic-render-detail.mjs?v=0467detail1';
// Keep the count and triangle estimate from one completed native render.
// Never label the cached HUD count as an exact same-frame witness.
export function selectDrawWitness(stat={}){
 const w=stat.completedDrawCalls,validCount=n=>Number.isSafeInteger(n)&&n>=0;
 if(w&&validCount(stat.renderedFrames)&&stat.renderedFrames>0&&w.frame===stat.renderedFrames-1&&w.resolution===stat.resolution&&typeof w.resolution==='string'&&validCount(w.draws)&&validCount(w.activeIndices))return{drawCalls:w.draws,triangles:Math.round(w.activeIndices/3),drawCallsSource:'completed-render-frame',drawCallsFrame:w.frame};
 return{drawCalls:validCount(stat.drawCalls)?stat.drawCalls:null,triangles:Math.round((validCount(stat.activeIndices)?stat.activeIndices:0)/3),drawCallsSource:validCount(stat.drawCalls)?'legacy-30-frame-cache':'unavailable',drawCallsFrame:null};
}

/** Opt-in foreground frame pacing diagnostics. This is not GPU completion timing. */
export function summarizeFrameTimes(times) {
  if (!times.length) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const n = sorted.length;
  const elapsed = sorted.reduce((a, b) => a + b, 0);
  const tailCount = Math.ceil(n / 100);
  const slowest = sorted.slice(-tailCount).reduce((a, b) => a + b, 0);
  const nearestRank = p => sorted[Math.ceil(n * p) - 1];
  return {
    intervals: n, durationMs: elapsed, fps: n * 1000 / elapsed,
    low1: tailCount * 1000 / slowest, p95: nearestRank(.95),
    p99: nearestRank(.99), maxMs: sorted[n - 1],
    stalls50: sorted.filter(dt => dt >= 50).length,
  };
}

export function createFrameSample(durationMs) {
  const times = [];
  let first = null, prev = null, result = null;
  return {
    frame(now) {
      if (result) return result;
      if (!Number.isFinite(now) || (prev !== null && now <= prev)) return null;
      if (prev !== null) times.push(now - prev);
      else first = now;
      prev = now;
      if (now - first >= durationMs) result = summarizeFrameTimes(times);
      return result;
    },
  };
}

/** Completion-to-completion attribution. Outside-loop is not GPU time:
 * it contains scheduling, cap waits, browser work and earlier diagnostic overhead. */
export function createStallTrace({capacity=12,thresholdMs=50,renderDetail=false}={}) {
  capacity=Math.max(1,Math.min(40,Math.floor(capacity)||12));
  let previous=null,previousContext=null,stalls50=0,unattributedStalls=0;
  const worst=[];
  return {
    frame(now,phase) {
      if(!Number.isFinite(now)||previous!==null&&now<=previous)return;
      const context=phase?.context??null;
      if(previous!==null&&now-previous>=thresholdMs) {
        const intervalMs=now-previous;
        const valid=phase&&[phase.begin,phase.preEnd,phase.simEnd,phase.drawEnd,phase.end].every(Number.isFinite)
          &&previous<=phase.begin&&phase.begin<=phase.preEnd&&phase.preEnd<=phase.simEnd
          &&phase.simEnd<=phase.drawEnd&&phase.drawEnd<=phase.end&&phase.end===now;
        stalls50++;
        if(!valid)unattributedStalls++;
        const row={intervalMs, outsideLoopMs:valid?phase.begin-previous:null,
          preMs:valid?phase.preEnd-phase.begin:null,simMs:valid?phase.simEnd-phase.preEnd:null,
          drawMs:valid?phase.drawEnd-phase.simEnd:null,uiMs:valid?phase.end-phase.drawEnd:null,
          context,previousContext};
        if(renderDetail)row.renderStages=valid?summarizeRenderDetail(phase):null;
        worst.push(row);worst.sort((a,b)=>b.intervalMs-a.intervalMs);if(worst.length>capacity)worst.pop();
      }
      previous=now;previousContext=context;
    },
    report(){return {note:'Completion interval = outside-loop + pre + simulation + draw (including render preparation and overlay) + UI. Outside-loop includes scheduling and cap waits; CPU wall time, not GPU completion. Null means no valid phase trace.',
      ...(renderDetail?{renderStagesNote:"Exclusive CPU wall stages total drawMs; resizeMs includes size decision and setSize if resized; compile callbacks observed during scene.render only, nested not additive, null unsupported/incomplete; not GPU completion."}:{}),stalls50,unattributedStalls,worstFrames:worst.slice()};}
  };
}

export function installFrameBench({ inMatch, ready, matchId, snapshot, categoryReport, stallTrace = false, renderDetail = false }) {
  const panel = document.createElement('div');
  panel.id = 'classicFrameBench';
  panel.setAttribute('aria-label', 'Замер кадров Classic');
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;z-index:1000;left:50%;top:max(4px,env(safe-area-inset-top));transform:translateX(-50%);max-width:90vw;background:#14252bef;color:#e2f2ef;border:1px solid #7caa9f;border-radius:8px;padding:4px 6px;font:13px/1.35 system-ui';
  panel.innerHTML = '<select aria-label="Длительность замера"><option value="15">15 с</option><option value="60" selected>60 с</option><option value="900">15 мин</option></select> <button type="button" data-framebench-start>Замер FPS</button> <button type="button" data-framebench-copy hidden>Скопировать</button><output hidden style="display:block" aria-live="polite"></output>';
  const select = panel.querySelector('select');
  const start = panel.querySelector('[data-framebench-start]');
  const copy = panel.querySelector('[data-framebench-copy]');
  const output = panel.querySelector('output');
  let attempt = null, report = null;
  function status(value) {
    output.textContent = value;
    output.hidden = !value;
    output.style.display = value ? 'block' : 'none';
  }
  function cancel(message) {
    attempt = null;
    select.disabled = false;
    start.textContent = 'Замер FPS';
    status(message);
  }
  status('');
  start.addEventListener('click', () => {
    if (attempt) { cancel('Замер остановлен.'); return; }
    if (document.hidden || !ready()) { status('Начни матч в 3D и закрой меню.'); return; }
    const durationMs = Number(select.value) * 1000;
    report = null;
    copy.hidden = true;
    attempt = { sample: createFrameSample(durationMs), match: matchId(), durationMs, start: snapshot(), categoryStart:categoryReport?performance.now():null, trace:stallTrace?createStallTrace({renderDetail}):null };
    select.disabled = true;
    start.textContent = 'Отменить';
    status('Замер: ' + select.selectedOptions[0].textContent + '. Продолжай играть.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && attempt) cancel('Замер сброшен: вкладка была скрыта.');
  });
  copy.addEventListener('click', async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      copy.textContent = 'Скопировано';
    } catch {
      // Selectable fallback for restricted mobile browsers.
      const field = document.createElement('textarea');
      field.setAttribute('aria-label', 'Скопируй результаты замера');
      field.readOnly = true;
      field.style.cssText = 'display:block;max-width:80vw;width:320px;height:75px';
      field.value = JSON.stringify(report, null, 2);
      output.replaceChildren(field);
      field.focus();
      field.select();
    }
  });
  document.body.append(panel);
  return {
    tracing(){return !!attempt?.trace},
    tracingDetail(){return renderDetail&&!!attempt?.trace},
    frame(rendered, phase) {
      const playing = inMatch();
      if (panel.hidden === playing) panel.hidden = !playing;
      if (!attempt) return;
      if (document.hidden || !ready() || attempt.match !== matchId()) {
        cancel('Замер сброшен: матч, пауза или режим изменились.');
        return;
      }
      if (!rendered) return;
      const stamp = performance.now();
      if(attempt.trace) { if(phase) phase.end=stamp; attempt.trace.frame(stamp,phase); }
      const result = attempt.sample.frame(stamp);
      if (!result) return;
      report = { scenario: 'Classic rendered loop, foreground', date: new Date().toISOString(),
        targetMs: attempt.durationMs, browser: navigator.userAgent,
        first: attempt.start, last: snapshot(), ...result,
      };
      if(attempt.trace) report.stallTrace=attempt.trace.report();
      if(categoryReport){try{report.renderCategories=categoryReport(attempt.categoryStart,performance.now())}catch{report.renderCategories=null}}
      const f = x => x.toFixed(1);
      cancel('FPS ' + f(result.fps) + ' · 1% Low ' + f(result.low1) +
        ' · P95 / P99 ' + f(result.p95) + ' / ' + f(result.p99) + ' мс · ' +
        result.intervals + ' интервалов');
      copy.textContent = 'Скопировать';
      copy.hidden = false;
    },
  };
}
