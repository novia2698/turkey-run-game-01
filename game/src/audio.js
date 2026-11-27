// All of Gobble Dash's sound is synthesised live with WebAudio — no audio
// files, no network. A gobble, a pickup chirp, a thud, a dash whoosh and a
// little escape fanfare, each a few oscillators and a gain envelope.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    // The turkey's own voice: three fast descending clucks.
    gobble() {
      tone(620, 0.09, 'square', 0.10, 0, 420);
      tone(560, 0.09, 'square', 0.10, 0.09, 380);
      tone(500, 0.12, 'square', 0.10, 0.18, 320);
    },
    jump() { tone(280, 0.16, 'sine', 0.12, 0, 560); },
    pickup() {
      tone(880, 0.08, 'triangle', 0.12);
      tone(1318, 0.12, 'triangle', 0.12, 0.07);
    },
    feather() {
      tone(1046, 0.1, 'triangle', 0.14);
      tone(1568, 0.16, 'triangle', 0.14, 0.09);
    },
    hit() {
      tone(160, 0.22, 'sawtooth', 0.16, 0, 60);
      tone(90, 0.3, 'square', 0.12, 0.02, 45);
    },
    dash() { tone(300, 0.22, 'sawtooth', 0.07, 0, 1200); },
    // A short major-arpeggio fanfare for reaching the forest gate.
    fanfare() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.14, i * 0.12));
      tone(1318, 0.4, 'triangle', 0.14, 0.5);
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.25, 'sawtooth', 0.10, i * 0.16));
    },
  };
}
