let sharedAudioContext: AudioContext | null = null;

function createPlaybackAudioContext(AudioContextClass: typeof AudioContext): AudioContext {
  try {
    return new AudioContextClass({ latencyHint: 'playback' });
  } catch {
    return new AudioContextClass();
  }
}

// Function to get or create the audio context and unlock it for iPhone/Safari & Android
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  
  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    sharedAudioContext = createPlaybackAudioContext(AudioContextClass);
    
    // Automatically resume context on touch/click events to unlock iOS/Android audio
    const unlock = () => {
      if (sharedAudioContext && sharedAudioContext.state === "suspended") {
        sharedAudioContext.resume().then(() => {
          // Play a silent buffer to fully unlock
          try {
            if (!sharedAudioContext) return;
            const buffer = sharedAudioContext.createBuffer(1, 1, 22050);
            const source = sharedAudioContext.createBufferSource();
            source.buffer = buffer;
            source.connect(sharedAudioContext.destination);
            source.start(0);
          } catch (e) {}
        }).catch(() => {});
      }
      // Remove listeners once unlocked
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
    window.addEventListener("click", unlock, { capture: true, passive: true });
    window.addEventListener("touchstart", unlock, { capture: true, passive: true });
  }
  
  if (sharedAudioContext.state === "suspended") {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

export function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || 
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isIOS(): boolean {
  return isIOSDevice();
}

export function getAvailableFeedbackModes(): string[] {
  const canUseVibration =
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function" &&
    !isIOSDevice();

  if (canUseVibration) {
    return ["senyap", "getar", "suara", "gabungan"];
  }

  return ["senyap", "suara"];
}

export function normalizeFeedbackMode(mode: string): string {
  const availableModes = getAvailableFeedbackModes();
  const cleaned = (mode || "suara").replace(/^"+|"+$/g, "").trim().toLowerCase();

  if (availableModes.includes(cleaned)) {
    return cleaned;
  }

  if (cleaned === "getar" || cleaned === "gabungan") {
    return "suara";
  }

  return "suara";
}

function readFeedbackPref(): string {
  if (typeof window === "undefined") return "suara";
  try {
    const raw = window.localStorage.getItem("ruangDzikir_feedbackTasbih");
    if (!raw) return "suara";
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === "string" ? parsed : "suara";
    } catch {
      return raw;
    }
  } catch {
    return "suara";
  }
}

// Automatically normalize on load without breaking useLocalStorage JSON format
if (typeof window !== "undefined") {
  try {
    const raw = window.localStorage.getItem("ruangDzikir_feedbackTasbih");
    if (raw) {
      const normalized = normalizeFeedbackMode(readFeedbackPref());
      const serialized = JSON.stringify(normalized);
      if (raw !== serialized) {
        window.localStorage.setItem("ruangDzikir_feedbackTasbih", serialized);
      }
    }
  } catch (e) {}
}

function synthesizeTapClick(ctx: AudioContext): void {
  const now = ctx.currentTime;

  // 1. Warm wooden tasbih bead body (*tuk*)
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = "triangle";
  bodyOsc.frequency.setValueAtTime(640, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(165, now + 0.042);

  bodyGain.gain.setValueAtTime(0.001, now);
  bodyGain.gain.linearRampToValueAtTime(0.28, now + 0.0025);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.06);

  // 2. Subtle crisp bead contact transient
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = "sine";
  clickOsc.frequency.setValueAtTime(1680, now);
  clickOsc.frequency.exponentialRampToValueAtTime(580, now + 0.015);

  clickGain.gain.setValueAtTime(0.001, now);
  clickGain.gain.linearRampToValueAtTime(0.14, now + 0.0015);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(now);
  clickOsc.stop(now + 0.025);
}

export function playTapSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume()
        .then(() => synthesizeTapClick(ctx))
        .catch(() => {});
      return;
    }

    synthesizeTapClick(ctx);
  } catch (error) {
    console.warn("Tap sound feedback failed", error);
  }
}

export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch (e) {}
}

function synthesizeCompleteChime(ctx: AudioContext): void {
  const playNote = (freq: number, startTime: number, duration: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.24, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  };

  // Play double pleasant gentle chime notes
  const now = ctx.currentTime;
  playNote(523.25, now, 0.17); // C5
  playNote(659.25, now + 0.1, 0.28); // E5
}

export function playCompleteSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume()
        .then(() => synthesizeCompleteChime(ctx))
        .catch(() => {});
      return;
    }

    synthesizeCompleteChime(ctx);
  } catch (error) {
    console.warn("Complete sound feedback failed", error);
  }
}

/**
 * Short, soft, pleasant social-media like pop sound (120-150ms, 20-30% volume)
 * Synthesized locally via Web Audio API for zero latency and offline support.
 */
export function playLikePopSound(): void {
  if (typeof window === "undefined") return;
  try {
    const isEnabled = window.localStorage.getItem('ruangDzikir_soundEffectsEnabled');
    if (isEnabled === 'false') return;

    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Gentle upward pop sweep: 420Hz -> 720Hz (Instagram/Facebook bubble pop style)
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.045);

    // Low volume envelope (22% volume max, rapid decay in ~120ms)
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  } catch (error) {
    // Fail silently without breaking UI
  }
}

/**
 * Very light haptic feedback for double tap like
 */
export function triggerLightHaptic(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && !isIOSDevice()) {
      navigator.vibrate(15);
    }
  } catch (e) {
    // Fail silently if not supported
  }
}

export function triggerFeedback(type: "tap" | "complete" = "tap"): void {
  if (typeof window === "undefined") return;

  const feedbackPref = readFeedbackPref();
  const mode = normalizeFeedbackMode(feedbackPref);

  if (mode === 'senyap') {
    return;
  }

  const shouldVibrate = mode === 'getar' || mode === 'gabungan';
  const shouldPlaySound = mode === 'suara' || mode === 'gabungan';

  const canVibrate = typeof navigator !== "undefined" && 
                     typeof navigator.vibrate === "function" && 
                     !isIOSDevice();

  if (type === "complete") {
    if (shouldVibrate && canVibrate) {
      navigator.vibrate([80, 40, 120]);
    }
    if (shouldPlaySound) {
      playCompleteSound();
    }
  } else {
    // tap
    if (shouldVibrate && canVibrate) {
      navigator.vibrate(25);
    }
    if (shouldPlaySound) {
      playTapSound();
    }
  }
}
