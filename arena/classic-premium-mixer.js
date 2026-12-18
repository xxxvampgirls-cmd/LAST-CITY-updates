/* LAST CITY Classic: shared output. No dependency on the renderer. */
(function () {
  'use strict';
  const defaults = Object.freeze({fx:.20, music:.12, ambience:.32, ui:.25});
  const clamp = (level, fallback) => Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : fallback;
  const ceiling = new Float32Array(2049);
  for (let i=0; i<ceiling.length; i++) {
    const x = 2*i/(ceiling.length-1)-1, a=Math.abs(x);
    ceiling[i] = a<=.76 ? x : Math.sign(x)*(.76+.16*(1-Math.exp(-(a-.76)/.085)));
  }
  function createClassicMixer(ctx, initial={}) {
    const levels = {...defaults}, buses = Object.create(null);
    let muted = false;
    const compressor = ctx.createDynamicsCompressor(), limit = ctx.createWaveShaper();
    compressor.threshold.value = -16;
    compressor.knee.value = 10;
    compressor.ratio.value = 5;
    compressor.attack.value = .008;
    compressor.release.value = .19;
    limit.curve = ceiling;
    compressor.connect(limit).connect(ctx.destination);
    const apply = key => buses[key].gain.setTargetAtTime(muted ? 0 : levels[key],ctx.currentTime,.012);
    for (const key of Object.keys(defaults)) {
      const bus = buses[key] = ctx.createGain();
      levels[key] = clamp(initial[key],defaults[key]);
      bus.gain.value = levels[key];
      bus.connect(compressor);
    }
    return {
      input(key) {return buses[key];},
      setLevel(key, value) {
        if (!Object.hasOwn(buses,key)) return;
        levels[key]=clamp(value,levels[key]); apply(key);
      },
      setMuted(state) {
        if (muted===Boolean(state)) return;
        muted=Boolean(state);
        for (const key of Object.keys(buses)) apply(key);
      }
    };
  }
  window.createClassicMixer = createClassicMixer;
})();
