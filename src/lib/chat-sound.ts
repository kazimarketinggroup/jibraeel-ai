// A soft, short notification blip synthesised with the Web Audio API — no asset
// file, works offline, and won't spam if messages arrive in a burst.

let ctx: AudioContext | null = null;
let lastPlayed = 0;

export function playMessageSound() {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - lastPlayed < 400) return; // throttle bursts
  lastPlayed = now;

  try {
    ctx =
      ctx ??
      new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    // Some browsers start the context suspended until a user gesture.
    if (ctx.state === "suspended") void ctx.resume();

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  } catch {
    /* audio not available — silently skip */
  }
}
