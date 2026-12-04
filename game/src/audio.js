// Tiny synthesised sounds, WebAudio only, no audio files and no network.
// The context is created lazily on the first user gesture, so the page stays
// silent (and autoplay-safe) until the player starts.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = undefined;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context || null;
  }

  function beep(frequency, seconds, type, gainValue) {
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() { ensure(); },
    scan() { beep(880, 0.12, 'sine', 0.05); },
    discover() { beep(523, 0.14, 'triangle', 0.09); setTimeout(() => beep(784, 0.22, 'triangle', 0.09), 110); },
    sample() { beep(1046, 0.1, 'sine', 0.07); },
    hit() { beep(140, 0.25, 'sawtooth', 0.1); },
    land() { beep(330, 0.18, 'triangle', 0.07); },
  };
}
