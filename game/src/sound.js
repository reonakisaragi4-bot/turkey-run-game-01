// Tiny WebAudio synth: no audio files, no network. Every sound is a few
// oscillators shaped by an envelope. The context is created on the first
// user gesture, and M mutes everything.
function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + (when || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jump() { tone(280, 0.16, 'sine', 0.1, 0, 520); },
    slide() { tone(220, 0.14, 'triangle', 0.08, 0, 130); },
    pickup(kind) {
      if (kind === 'golden') { tone(880, 0.1, 'sine', 0.12); tone(1174, 0.14, 'sine', 0.12, 0.07); tone(1568, 0.18, 'sine', 0.12, 0.14); }
      else if (kind === 'pie') { tone(660, 0.1, 'sine', 0.11); tone(990, 0.16, 'sine', 0.11, 0.07); }
      else { tone(740, 0.09, 'sine', 0.1); tone(988, 0.12, 'sine', 0.1, 0.06); }
    },
    hit() { tone(140, 0.25, 'sawtooth', 0.16, 0, 60); tone(70, 0.3, 'square', 0.1, 0.02, 40); },
    gobble() {
      // A turkey gobble: four fast low blips.
      for (let i = 0; i < 4; i++) tone(180 - i * 12, 0.09, 'square', 0.07, i * 0.09, 120 - i * 10);
      tone(320, 0.12, 'sine', 0.06, 0.38, 420);
    },
    escape() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.11));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.09, i * 0.14));
    },
    click() { tone(520, 0.06, 'sine', 0.08); },
  };
}
