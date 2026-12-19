let sharedAudioContext: AudioContext | null = null;

// Function to get or create the audio context and unlock it for iPhone/Safari
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioContextClass();
    
    // Automatically resume context on touch/click events to unlock iOS audio
    const unlock = () => {
      if (sharedAudioContext && sharedAudioContext.state === "suspended") {
        sharedAudioContext.resume().then(() => {
          // Play a silent buffer to fully unlock
          try {
            const buffer = sharedAudioContext.createBuffer(1, 1, 22050);
            const source = sharedAudioContext.createBufferSource();
            source.buffer = buffer;
            source.connect(sharedAudioContext.destination);
            source.start(0);
          } catch (e) {}
        });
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
  const cleaned = (mode || "suara").toLowerCase();

  if (availableModes.includes(cleaned)) {
    return cleaned;
  }

  if (cleaned === "getar" || cleaned === "gabungan") {
    return "suara";
  }

  return "suara";
}

// Automatically normalize on load
if (typeof window !== "undefined") {
  try {
    const saved = window.localStorage.getItem('ruangDzikir_feedbackTasbih') || 'suara';
    const normalized = normalizeFeedbackMode(saved);
    if (saved !== normalized) {
      window.localStorage.setItem('ruangDzikir_feedbackTasbih', normalized);
    }
  } catch (e) {}
}

export function playTapSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    // 720Hz decays quickly to simulated physical body
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);

    // Exponential sound envelope: rapid punchy attack (2ms) & rapid decay
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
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

export function playCompleteSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const playNote = (freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.18, startTime + 0.02); // gentle volume
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Play double pleasant gentle chime notes
    const now = ctx.currentTime;
    playNote(523.25, now, 0.15); // C5
    playNote(659.25, now + 0.10, 0.25); // E5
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
  
  const feedbackPref = window.localStorage.getItem('ruangDzikir_feedbackTasbih') || 'suara';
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
