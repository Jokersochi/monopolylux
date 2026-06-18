const SOUND_ENABLED_KEY = "monopolylux_sound";
const REDUCED_MOTION_KEY = "monopolylux_reduced_motion";

export function isSoundEnabled(): boolean {
  try {
    const v = localStorage.getItem(SOUND_ENABLED_KEY);
    if (v === "0" || v === "false") return false;
    if (v === "1" || v === "true") return true;
  } catch {
    // ignore
  }
  return true;
}

export function setSoundEnabled(enabled: boolean) {
  try {
    localStorage.setItem(SOUND_ENABLED_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

function prefersReducedMotion(): boolean {
  try {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
  } catch {
    // ignore
  }
  return false;
}

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext)();
    } catch {
      return null;
    }
  }
  return audioContext;
}

/** Короткий тон (для броска кубиков, клика и т.д.) без внешних файлов */
function beep(frequency: number, durationMs: number, volume = 0.15) {
  if (!isSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = frequency;
    osc.type = "sine";
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      ctx.currentTime + durationMs / 1000,
    );
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore
  }
}

export function playSound(
  type: "dice" | "click" | "money" | "card" | "turn" | "win" | "lose",
) {
  if (!isSoundEnabled() || prefersReducedMotion()) return;
  switch (type) {
    case "dice":
      beep(400, 80);
      setTimeout(() => beep(600, 100), 100);
      break;
    case "click":
      beep(600, 40);
      break;
    case "money":
      beep(800, 60);
      break;
    case "card":
      beep(300, 120);
      break;
    case "turn":
      beep(500, 50);
      break;
    case "win":
      beep(523, 150);
      setTimeout(() => beep(659, 150), 150);
      setTimeout(() => beep(784, 200), 300);
      break;
    case "lose":
      beep(200, 200);
      break;
    default:
      beep(500, 50);
  }
}
