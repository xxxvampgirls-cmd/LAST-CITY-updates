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

export function createFrameSample(durationMs, diagnostics = false) {
  const times = [], worstFrames = [];
  let first = null, prev = null, result = null;
  return {
    frame(now, detail) {
      if (result) return result;
      if (!Number.isFinite(now) || (prev !== null && now <= prev)) return null;
      if (prev !== null) {
        const intervalMs = now - prev;
        times.push(intervalMs);
        if (diagnostics && detail && intervalMs >= 40 &&
            (worstFrames.length < 24 || intervalMs > worstFrames[worstFrames.length - 1].intervalMs)) {
          const {loopStart, preMs, simMs, renderMs, uiMs, ticks, navSearches, navExpanded, matchSeconds, minions, effects, renderStages} = detail;
          worstFrames.push({intervalMs, outsideLoopMs: Math.max(0, loopStart - prev),
            preMs, simMs, renderMs, uiMs, ticks, navSearches, navExpanded, matchSeconds, minions, effects,
            ...(renderStages ? {renderStages:Object.fromEntries(Object.entries(renderStages).filter(([,v])=>typeof v==='boolean'||Number.isFinite(v)))} : {})});
          worstFrames.sort((a,b)=>b.intervalMs-a.intervalMs);
          if(worstFrames.length>24) worstFrames.pop();
        }
      } else first = now;
      prev = now;
      if (now - first >= durationMs) {
        result = summarizeFrameTimes(times);
        if (diagnostics) result.worstFrames = worstFrames;
      }
      return result;
    },
  };
}

export function installFrameBench({ inMatch, ready, matchId, snapshot }) {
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
    attempt = { sample: createFrameSample(durationMs, true), match: matchId(), durationMs, start: snapshot() };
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
    capturing() { return attempt !== null; },
    frame(rendered, detail) {
      const playing = inMatch();
      if (panel.hidden === playing) panel.hidden = !playing;
      if (!attempt) return;
      if (document.hidden || !ready() || attempt.match !== matchId()) {
        cancel('Замер сброшен: матч, пауза или режим изменились.');
        return;
      }
      if (!rendered) return;
      const result = attempt.sample.frame(performance.now(), detail);
      if (!result) return;
      report = { scenario: 'Classic rendered loop, foreground', date: new Date().toISOString(),
        targetMs: attempt.durationMs, browser: navigator.userAgent,
        diagnosticNote: 'Main-thread wall times; outsideLoopMs includes scheduling, frame cap, browser/GPU waits and other work, not GPU completion. Render stages are nested wall times; shaderCompileMs includes only observed same-frame callbacks.',
        first: attempt.start, last: snapshot(), ...result,
      };
      const f = x => x.toFixed(1);
      cancel('FPS ' + f(result.fps) + ' · 1% Low ' + f(result.low1) +
        ' · P95 / P99 ' + f(result.p95) + ' / ' + f(result.p99) + ' мс · ' +
        result.intervals + ' интервалов');
      copy.textContent = 'Скопировать';
      copy.hidden = false;
    },
  };
}

