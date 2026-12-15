// The soundscape for the journey and Ghaf mode, synthesised with the Web Audio API: no audio files, nothing to license.
// Layers: desert wind, birdsong (daytime woodland), wadi water, Gulf waves, night crickets,
// plus a soft cue between chapters. Silent until the visitor turns sound on.

export interface Mix {
  wind: number;
  birds: number;
  water: number;
  waves: number;
  crickets: number;
}

export interface JourneySound {
  setOn: (on: boolean) => void;
  setMix: (m: Mix) => void;
  cue: () => void;
  chime: () => void;
  dispose: () => void;
}

export function createJourneySound(): JourneySound | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  let on = false;

  const noiseBuf = (() => {
    const len = ctx.sampleRate * 3;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      d[i] = last * 5 + (Math.random() * 2 - 1) * 0.08;
    }
    return b;
  })();
  const noise = () => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.loopStart = Math.random();
    s.start(0, Math.random() * 2);
    return s;
  };
  const lfo = (freq: number, depth: number, target: AudioParam, type: OscillatorType = "sine") => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start();
    return o;
  };
  const bus = () => {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(master);
    return g;
  };

  // wind
  const windBus = bus();
  {
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 420;
    band.Q.value = 0.7;
    lfo(0.07, 260, band.frequency);
    const swell = ctx.createGain();
    swell.gain.value = 0.6;
    lfo(0.11, 0.35, swell.gain);
    noise().connect(band).connect(swell).connect(windBus);
  }

  // wadi water: a babbling band of noise
  const waterBus = bus();
  {
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 2200;
    hp.Q.value = 1.4;
    lfo(5.3, 700, hp.frequency, "triangle");
    lfo(7.9, 400, hp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.5;
    lfo(3.1, 0.25, g.gain);
    noise().connect(hp).connect(g).connect(waterBus);
  }

  // waves: low surf that swells and draws back
  const wavesBus = bus();
  {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    lfo(0.09, 420, lp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.55;
    lfo(0.09, 0.45, g.gain);
    noise().connect(lp).connect(g).connect(wavesBus);
  }

  // crickets: a high tone gated into quick pulses, then into chirps
  const cricketBus = bus();
  {
    const mk = (freq: number, pulse: number, chirp: number, pan: number) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq;
      const a = ctx.createGain();
      a.gain.value = 0.5;
      lfo(pulse, 0.5, a.gain, "square");
      const b = ctx.createGain();
      b.gain.value = 0.5;
      lfo(chirp, 0.5, b.gain, "square");
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      const lvl = ctx.createGain();
      lvl.gain.value = 0.035;
      o.connect(a).connect(b).connect(lvl).connect(p).connect(cricketBus);
      o.start();
    };
    mk(4380, 31, 1.3, -0.5);
    mk(4720, 27, 0.9, 0.6);
    mk(4010, 35, 1.7, 0.1);
  }

  // birds: short synthesised phrases at random intervals
  const birdBus = bus();
  let birdTimer = 0;
  const phrase = () => {
    if (on && birdBus.gain.value > 0.02) {
      const t0 = ctx.currentTime + 0.05;
      const notes = 2 + Math.floor(Math.random() * 5);
      const base = 2400 + Math.random() * 1800;
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.6 - 0.8;
      pan.connect(birdBus);
      for (let i = 0; i < notes; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const s = t0 + i * (0.09 + Math.random() * 0.06);
        const f = base * (0.85 + Math.random() * 0.4);
        o.frequency.setValueAtTime(f, s);
        o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.35 : 0.75), s + 0.07);
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.05, s + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.09);
        o.connect(g).connect(pan);
        o.start(s);
        o.stop(s + 0.1);
      }
    }
    birdTimer = window.setTimeout(phrase, 600 + Math.random() * 2600);
  };
  phrase();

  const level = (g: GainNode, v: number) => g.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.6);

  return {
    setOn: (v) => {
      on = v;
      if (v && ctx.state === "suspended") void ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.5);
    },
    setMix: (m) => {
      level(windBus, m.wind * 0.45);
      level(birdBus, m.birds);
      level(waterBus, m.water * 0.32);
      level(wavesBus, m.waves * 0.55);
      level(cricketBus, m.crickets);
    },
    cue: () => {
      if (!on) return;
      const s = noise();
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 2;
      const t0 = ctx.currentTime;
      bp.frequency.setValueAtTime(260, t0);
      bp.frequency.exponentialRampToValueAtTime(1800, t0 + 1.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      s.connect(bp).connect(g).connect(master);
      s.stop(t0 + 1.6);
    },
    chime: () => {
      if (!on) return;
      [880, 1318.5, 1760].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f;
        const t0 = ctx.currentTime + i * 0.09;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.1, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        o.connect(g).connect(master);
        o.start(t0);
        o.stop(t0 + 1.7);
      });
    },
    dispose: () => {
      window.clearTimeout(birdTimer);
      void ctx.close();
    },
  };
}
