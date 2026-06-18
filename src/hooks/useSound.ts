/**
 * Воспроизведение звуков (Фаза 6). Сохраняет громкость в localStorage.
 * Файлы в public/sounds/: dice.mp3, click.mp3, money.mp3, card.mp3 и т.д.
 */
const VOLUME_KEY = "monopolylux_sfx_volume";

function getStoredVolume(): number {
  try {
    const v = localStorage.getItem(VOLUME_KEY);
    if (v != null) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0 && n <= 1) return n;
    }
  } catch {
    // ignore
  }
  return 0.7;
}

let globalVolume = getStoredVolume();

export function getSfxVolume(): number {
  return globalVolume;
}

export function setSfxVolume(volume: number) {
  globalVolume = Math.max(0, Math.min(1, volume));
  try {
    localStorage.setItem(VOLUME_KEY, String(globalVolume));
  } catch {
    // ignore
  }
}

const audioPool: HTMLAudioElement[] = [];
const MAX_POOL = 4;

function getAudio(src: string): HTMLAudioElement {
  let a = audioPool.find((el) => el.src.endsWith(src));
  if (a) {
    a.currentTime = 0;
    return a;
  }
  if (audioPool.length >= MAX_POOL) {
    a = audioPool.shift()!;
    a.src = src;
    audioPool.push(a);
    return a;
  }
  a = new Audio(src);
  audioPool.push(a);
  return a;
}

export function playSound(name: string) {
  const src = `/sounds/${name}.mp3`;
  const a = getAudio(src);
  a.volume = globalVolume;
  a.play().catch(() => {
    // autoplay policy or file missing
  });
}

export function useSound() {
  return {
    playSound,
    volume: globalVolume,
    setVolume: setSfxVolume,
    getVolume: getSfxVolume,
  };
}
