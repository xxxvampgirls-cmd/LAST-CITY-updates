/* LAST CITY Evolution: original, self-contained Web Audio score and cues. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const E = {
    quack:  [[0,'square',243,138,.083,.030],[.094,'square',195,106,.116,.024],
             [.02,'triangle',383,122,.069,.040]],
    hit:    [[0,'triangle',255,80,.115,.105],[0,'noise',1400,420,.078,.070]],
    fire:   [[0,'square',100,40,.145,.047],[0,'noise',2000,130,.24,.130]],
    break:  [[0,'noise',1850,400,.28,.15],[.064,'triangle',94,40,.275,.075],
             [.18,'noise',490,120,.36,.058]],
    build:  [[0,'triangle',146,47,.07,.11],[.11,'triangle',265,96,.08,.075],
             [.24,'triangle',466,388,.17,.05]],
    repair: [[0,'triangle',330,392,.12,.072],[.085,'triangle',494,587,.15,.070],
             [.17,'sine',659,659,.25,.080]],
    wave:   [[0,'triangle',196,196,.44,.060],[.1,'square',294,294,.37,.022],
             [.21,'triangle',392,392,.45,.061]],
    cast:   [[0,'sine',360,700,.36,.085],[.05,'triangle',185,920,.3,.075],
             [.19,'sine',1200,280,.26,.06]],
    victory:[[0,'triangle',262,262,.35,.090],[.18,'triangle',330,330,.36,.088],
             [.36,'triangle',392,392,.37,.088],[.54,'triangle',523,523,.81,.1]],
    defeat: [[0,'triangle',330,330,.34,.082],[.24,'triangle',277,277,.34,.075],
             [.49,'triangle',196,173,.78,.085]]
  };
  // "Night Lanterns": original four-phrase pentatonic melody with an AY-like pulse.
  const melody = [
    69,0,72,74,76,0,74,72, 69,0,67,69,72,0,0,0,
    64,0,67,69,72,0,74,76, 79,0,76,74,72,0,0,0,
    81,0,79,76,74,0,72,67, 69,0,72,74,76,0,79,0,
    76,0,72,69,67,0,64,67, 69,0,0,0,0,0,0,0
  ];
  const bass = [45,43,48,40,45,48,43,45];
  const note = midi => 440 * 2 ** ((midi - 69) / 12);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const range = k => k === 'quack' ? 27 : k === 'break' || k === 'fire' ? 52 : 36;
  window.EVO_AUDIO = Object.freeze({create() {
    let ctx, fx, song, noise, music = false, effects = true, next = 0, beat = 0;
    let progress = 0, windAt = 14, lastListener;
    const playing = new Set();
    const lastEffect = new Map();
    function unlock() {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return Promise.resolve(false);
        try {
          ctx = new Audio();
          const limiter = ctx.createDynamicsCompressor();
          limiter.connect(ctx.destination);
          fx = ctx.createGain();
          fx.gain.value = effects ? .64 : 0;
          fx.connect(limiter);
          song = ctx.createGain();
          song.gain.value = music ? .48 : 0;
          song.connect(limiter);
          const length = Math.floor(ctx.sampleRate * .9);
          noise = ctx.createBuffer(1, length, ctx.sampleRate);
          const d = noise.getChannelData(0);
          let seed = 2166136261;
          for (let i = 0; i < length; i++) {
            seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
            d[i] = seed / 2147483648 - 1;
          }
        } catch {
          ctx = undefined;
          return Promise.resolve(false);
        }
      }
      // Call straight from a user gesture, not after a timeout or fetch.
      return ctx.resume().then(() => ctx.state === 'running').catch(() => false);
    }
    function envelope(param, time, duration, volume) {
      param.setValueAtTime(.0001, time);
      param.linearRampToValueAtTime(volume, time + Math.min(.013, duration / 5));
      param.exponentialRampToValueAtTime(.0001, time + duration);
    }
    function voice(type, f0, f1, time, duration, volume, output, musicVoice = false, onEnd) {
      // Leave eight oscillator slots reserved for the score and key feedback.
      const limit = musicVoice ? 34 : 26;
      if (playing.size >= limit) return false;
      const gate = ctx.createGain();
      envelope(gate.gain, time, duration, volume);
      gate.connect(output);
      let source, filter;
      if (type === 'noise') {
        source = ctx.createBufferSource();
        source.buffer = noise;
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = .65;
        filter.frequency.setValueAtTime(f0,time);
        filter.frequency.exponentialRampToValueAtTime(f1,time+duration);
        source.connect(filter);
        filter.connect(gate);
      } else {
        source = ctx.createOscillator();
        source.type = type;
        source.frequency.setValueAtTime(f0,time);
        if (f0 !== f1) source.frequency.exponentialRampToValueAtTime(f1,time+duration);
        source.connect(gate);
      }
      playing.add(source);
      source.onended = () => {
        playing.delete(source);
        source.disconnect(); gate.disconnect(); filter?.disconnect();
        onEnd?.();
      };
      source.start(time);
      source.stop(time + duration + .007);
      return true;
    }
    function spatial(position, listener, max) {
      if (!position || !listener) return {gain:1,pan:0};
      const dx = position.x - listener.x, dz = position.z - listener.z;
      const distance = Math.hypot(dx,dz);
      if (!Number.isFinite(distance) || distance >= max) return null;
      // Match the game's isometric default (view from positive X / negative Z).
      const angle = Number.isFinite(listener.yaw) ? listener.yaw : -Math.atan2(18,22);
      const right = dx * Math.cos(angle) - dz * Math.sin(angle);
      return {gain:.88 / (1 + distance * .115) * (1 - (distance / max) ** 2), pan:clamp(right / 16,-.82,.82)};
    }
    function event(parts, time, level, pan, maxVoices = 26) {
      if (playing.size >= maxVoices) return false;
      let group = fx;
      if (pan && typeof ctx.createStereoPanner === 'function') {
        group = ctx.createStereoPanner();
        group.pan.setValueAtTime(pan,time);
        group.connect(fx);
      }
      let live = 0;
      const end = () => { if (--live === 0 && group !== fx) group.disconnect(); };
      for (const [wait,type,f0,f1,duration,volume] of parts) {
        if (voice(type,f0,f1,time+wait,duration,volume*level,group,maxVoices > 26,end)) live++;
      }
      if (!live && group !== fx) group.disconnect();
      return Boolean(live);
    }
    function play(kind, position, listener = lastListener) {
      if (!ctx || ctx.state !== 'running' || !effects || !Object.hasOwn(E,kind)) return false;
      const spatialized = spatial(position,listener,range(kind));
      if (!spatialized) return false;
      const time = ctx.currentTime;
      const cool = kind === 'fire' || kind === 'hit' ? .042 : kind === 'quack' ? .38 : .09;
      if ((lastEffect.get(kind) ?? -10) + cool > time) return false;
      const critical = kind === 'victory' || kind === 'defeat' || kind === 'wave';
      if (!event(E[kind],time,spatialized.gain,spatialized.pan,critical ? 34 : 26)) return false;
      lastEffect.set(kind,time);
      return true;
    }
    function tick(dt, listener) {
      if (listener) lastListener = listener;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (effects && listener) {
        progress += clamp(dt || 0,0,.2);
        if (progress >= windAt) {
          windAt = progress + 8 + (Math.sin(progress * .37) + 1) * 4;
          const river = Math.abs(listener.z) < 14;
          // No looping samples or external files; soft rustle near the player, wash at the river.
          event([[0,'noise',river?460:800,river?230:370,.78,river?.074:.035]],
                now,.70,Math.sin((listener.x+listener.z) / TAU) * .42);
        }
      }
      if (!music) return;
      const sixteenth = .157;
      if (next < now - .08 || next > now + .5) next = now + .025;
      for (let limit = 0; next < now + .11 && limit < 3; limit++, beat++, next += sixteenth) {
        const step = beat % melody.length, lead = melody[step], root = bass[(step >> 3) % bass.length];
        if (lead) {
          const accented = step % 4 === 0;
          voice('square',note(lead),note(lead - .08),next,accented?.24:.13,accented?.050:.035,song,true);
        }
        if (step % 4 === 0) {
          const pitch = note(root + (step % 8 ? 7 : 0));
          voice('triangle',pitch,pitch * .995,next,.32,.09,song,true);
        }
        if (step % 8 === 6) {
          const pitch = note(root + 24);
          voice('square',pitch,pitch,next,.20,.018,song,true);
        }
        if (step % 4 === 2) voice('noise',2300,700,next,.042,.041,song,true);
      }
    }
    function setMusic(on) {
      const newValue = Boolean(on);
      if (newValue === music) return;
      music = newValue;
      if (ctx) {
        song.gain.setTargetAtTime(music?.48:0,ctx.currentTime,.025);
        if (music) next = ctx.currentTime + .025;
      }
    }
    function setEffects(on) {
      effects = Boolean(on);
      if (ctx) fx.gain.setTargetAtTime(effects?.64:0,ctx.currentTime,.022);
    }
    return Object.freeze({unlock,play,tick,setMusic,setEffects});
  }});
})();
