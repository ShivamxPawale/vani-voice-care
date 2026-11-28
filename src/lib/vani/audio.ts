// Browser-only audio helpers: chime, Hindi text-to-speech.
let ctx: AudioContext | null = null;
export function audioCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export function chime() {
  try {
    const c = audioCtx();
    const now = c.currentTime;
    [660, 880].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, now + i * 0.15);
      g.gain.linearRampToValueAtTime(0.15, now + i * 0.15 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.5);
      o.connect(g).connect(c.destination);
      o.start(now + i * 0.15);
      o.stop(now + i * 0.15 + 0.55);
    });
  } catch {
    /* audio unavailable */
  }
}

let speakingCount = 0;
export const isSpeaking = () => speakingCount > 0;

let muted = false;

/** Stop any speech now and keep Vani silent while muted (e.g. Supervisor tab is open). */
export function setMuted(on: boolean) {
  muted = on;
  if (on && typeof window !== "undefined") {
    window.speechSynthesis?.cancel();
    speakingCount = 0;
  }
}

export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    u.rate = 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("hi"));
    if (voice) u.voice = voice;
    speakingCount++;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      speakingCount = Math.max(0, speakingCount - 1);
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
    setTimeout(done, 9000); // safety if engine never fires onend
  });
}
