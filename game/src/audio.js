// audio.js — every sound is synthesised with WebAudio: vale wind, soft
// footsteps, sail-cart rumble, a gentle plucked-string loop and the beacon
// chime. No audio files, no network. Starts on the first user gesture.

function createAudio() {
  let ctx = null, master = null, windGain = null, cartGain = null;
  let muted = false, pluckTimer = 0, noteIdx = 0;
  const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3]; // C major pentatonic-ish
  const MELODY = [0, 2, 4, 3, 2, 1, 2, 4, 5, 4, 2, 3, 1, 0, 1, 2];

  function noiseBuffer() {
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {           // pinkish noise
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buf;
  }

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer(); windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass'; windFilter.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();

    const cartSrc = ctx.createBufferSource();
    cartSrc.buffer = noiseBuffer(); cartSrc.loop = true; cartSrc.playbackRate.value = 0.6;
    const cartFilter = ctx.createBiquadFilter();
    cartFilter.type = 'bandpass'; cartFilter.frequency.value = 180; cartFilter.Q.value = 0.8;
    cartGain = ctx.createGain(); cartGain.gain.value = 0;
    cartSrc.connect(cartFilter).connect(cartGain).connect(master);
    cartSrc.start();
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  return {
    start,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    // Per-frame ambience: wind swells with speed, cart rumbles when driven,
    // and a quiet plucked melody drifts over the vale.
    update(dt, speed01, driving, night01) {
      if (!ctx) return;
      windGain.gain.value += ((0.035 + speed01 * 0.09) - windGain.gain.value) * Math.min(1, dt * 3);
      cartGain.gain.value += ((driving ? 0.05 + speed01 * 0.13 : 0) - cartGain.gain.value) * Math.min(1, dt * 4);
      pluckTimer -= dt;
      if (pluckTimer <= 0) {
        pluckTimer = 0.85 + Math.random() * 0.5;
        if (Math.random() < 0.82) {
          const f = SCALE[MELODY[noteIdx % MELODY.length]] * (night01 > 0.6 ? 0.5 : 1);
          tone(f, 1.4, 'triangle', 0.055);
          tone(f * 2, 0.7, 'sine', 0.016);
        }
        noteIdx++;
      }
    },
    footstep(inWater) { tone(inWater ? 300 : 130, 0.09, 'sine', 0.05, 0, inWater ? 180 : 80); },
    shard() { tone(1318, 0.35, 'sine', 0.09); tone(1975, 0.5, 'sine', 0.05, 0.06); },
    blip() { tone(660, 0.08, 'triangle', 0.05); },
    beaconChime() {
      [523.3, 659.3, 784.0, 1046.5, 1318.5].forEach((f, i) => {
        tone(f, 1.8, 'sine', 0.11, i * 0.13);
        tone(f * 2, 1.0, 'sine', 0.03, i * 0.13);
      });
    },
    discover() { tone(392, 0.7, 'triangle', 0.07); tone(587.3, 0.9, 'triangle', 0.07, 0.14); },
    fanfare() {
      [392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 1.6, 'triangle', 0.1, i * 0.16));
    },
  };
}
