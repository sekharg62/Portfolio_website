/** Train noise, all generated: rolling rumble and hiss, rail joints, a horn, night crickets and the hum of the coach. */
export function createSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createGain(), limit = ctx.createDynamicsCompressor(), noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  out.gain.value = 0;
  limit.threshold.value = -12;
  out.connect(limit).connect(ctx.destination);

  // a looping band of noise whose loudness can be changed
  function bed(type, frequency, Q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true;
    f.type = type; f.frequency.value = frequency; f.Q.value = Q;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(out);
    s.start(0, Math.random() * 2);
    return g.gain;
  }
  // small speakers cannot play the deep part, so the 380 and 1100 Hz bands carry the train there
  const deep = bed('lowpass', 140, 0.7), body = bed('bandpass', 380, 0.8), hiss = bed('bandpass', 1100, 0.6), hum = bed('bandpass', 260, 2.5);

  const cricket = ctx.createOscillator(), chirp = ctx.createGain(), pulse = ctx.createOscillator(), depth = ctx.createGain(), crickets = ctx.createGain();
  cricket.frequency.value = 4300;
  pulse.type = 'square'; pulse.frequency.value = 13;
  chirp.gain.value = 0.5; depth.gain.value = 0.5; crickets.gain.value = 0;
  pulse.connect(depth).connect(chirp.gain);
  cricket.connect(chirp).connect(crickets).connect(out);
  cricket.start(); pulse.start();

  function knock(when, loud, bridge) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = 'bandpass'; f.frequency.value = bridge ? 620 : 480; f.Q.value = bridge ? 5 : 1.6;
    g.gain.setValueAtTime(loud * (bridge ? 3 : 1.5), when);
    g.gain.exponentialRampToValueAtTime(0.001, when + (bridge ? 0.34 : 0.1));
    s.connect(f).connect(g).connect(out);
    s.start(when, Math.random() * 2);
    s.stop(when + 0.4);
    const t = ctx.createOscillator(), tg = ctx.createGain(); // the thud under it
    t.frequency.setValueAtTime(130, when);
    t.frequency.exponentialRampToValueAtTime(55, when + 0.12);
    tg.gain.setValueAtTime(loud * 0.6, when);
    tg.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
    t.connect(tg).connect(out);
    t.start(when); t.stop(when + 0.2);
  }

  let lastHorn = -99;
  function horn() {
    const now = ctx.currentTime;
    if (now - lastHorn < 8) return;
    lastHorn = now;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 1500;
    g.gain.setValueAtTime(0.0001, now);
    for (const [a, b] of [[0, 0.45], [0.65, 1.7]]) {
      g.gain.setTargetAtTime(0.13, now + a, 0.05);
      g.gain.setTargetAtTime(0.0001, now + b, 0.12);
    }
    f.connect(g).connect(out);
    for (const hz of [311, 370, 466]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = hz;
      o.connect(f);
      o.start(now); o.stop(now + 2.6);
    }
  }

  const ease = (param, v, t = 0.25) => param.setTargetAtTime(v, ctx.currentTime, t);
  return {
    set(on) { ctx.resume(); ease(out.gain, on ? 1 : 0, 0.1); },
    horn,
    /** v = speed, 0 when standing. night = 0 to 1. */
    ride(v, bridge, night) {
      const s = Math.min(1, v), k = bridge ? 1.5 : 1;
      ease(deep, s * 0.9 * k); ease(body, s * 0.34 * k); ease(hiss, s * 0.09 * k);
      ease(hum, 0.32);
      ease(crickets.gain, night * (1 - s) * 0.035);
    },
    joint(v, bridge) {
      const loud = Math.min(0.8, 0.35 + v * 0.3), gap = 0.14 / Math.max(0.8, v);
      knock(ctx.currentTime, loud, bridge);
      knock(ctx.currentTime + gap, loud * 0.8, bridge);
    },
  };
}
