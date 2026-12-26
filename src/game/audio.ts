// Prosty silnik dźwięku na Web Audio: muzyka tła, efekty walki i dźwięk powiadomień.
// Każda grupa ma osobną głośność (0–100), zapisywaną w przeglądarce.

export type VolumeChannel = "music" | "sfx" | "notify" | "ambient";
export type Volumes = Record<VolumeChannel, number>;

const KEY = "kaczygang.volumes.v1";
export const VOLUMES_EVENT = "kaczygang:volumes";
export const DEFAULT_VOLUMES: Volumes = { music: 40, sfx: 70, notify: 60, ambient: 0 };

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(100, Math.max(0, Math.round(v)));
}

export function loadVolumes(): Volumes {
  if (typeof window === "undefined") return { ...DEFAULT_VOLUMES };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      music: clampVolume(raw.music ?? DEFAULT_VOLUMES.music),
      sfx: clampVolume(raw.sfx ?? DEFAULT_VOLUMES.sfx),
      notify: clampVolume(raw.notify ?? DEFAULT_VOLUMES.notify),
      ambient: clampVolume(raw.ambient ?? DEFAULT_VOLUMES.ambient),
    };
  } catch {
    return { ...DEFAULT_VOLUMES };
  }
}

export function saveVolume(channel: VolumeChannel, value: number) {
  const next = { ...loadVolumes(), [channel]: clampVolume(value) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* pomijamy */
  }
  applyGains(next);
  window.dispatchEvent(new Event(VOLUMES_EVENT));
}

let ctx: AudioContext | null = null;
const gains: Partial<Record<VolumeChannel, GainNode>> = {};
let musicTimer: number | null = null;
const ambientVoices = new Set<OscillatorNode>();

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    for (const ch of ["music", "sfx", "notify", "ambient"] as VolumeChannel[]) {
      const g = ctx.createGain();
      g.connect(ctx.destination);
      gains[ch] = g;
    }
    applyGains(loadVolumes());
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function applyGains(v: Volumes) {
  if (!ctx) return;
  // Krzywa kwadratowa — suwak brzmi bardziej naturalnie.
  for (const ch of Object.keys(v) as VolumeChannel[]) {
    gains[ch]?.gain.setTargetAtTime((v[ch] / 100) ** 2 * 0.6, ctx.currentTime, 0.05);
  }
}

function tone(ch: VolumeChannel, freq: number, dur: number, type: OscillatorType, delay = 0, peak = 1) {
  const c = ensureCtx();
  const out = gains[ch];
  if (!c || !out) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
  if (ch === "ambient") {
    ambientVoices.add(osc);
    osc.addEventListener("ended", () => ambientVoices.delete(osc), { once: true });
  }
}

/** Efekt trafienia (krytyk brzmi wyżej i mocniej). */
export function playHit(crit = false) {
  if (loadVolumes().sfx === 0) return;
  tone("sfx", crit ? 520 : 220, 0.12, "square", 0, crit ? 0.9 : 0.6);
  tone("sfx", crit ? 780 : 140, 0.08, "triangle", 0.02, 0.5);
}

/** Krótki metaliczny akcent po trafionej kontrze. */
export function playCounter(perfect: boolean) {
  if (loadVolumes().sfx === 0) return;
  tone("sfx", 280, .08, "triangle", 0, .45);
  tone("sfx", perfect ? 1047 : 784, .13, "sine", .025, .48);
  if (perfect) tone("sfx", 1319, .16, "sine", .065, .27);
}

/** Pokonanie przeciwnika. */
export function playDefeat(boss = false) {
  if (loadVolumes().sfx === 0) return;
  const notes = boss ? [392, 523, 659, 784] : [330, 440];
  notes.forEach((f, i) => tone("sfx", f, 0.18, "triangle", i * 0.08, 0.7));
}

/** Krótki dzwonek powiadomienia. */
export function playNotify() {
  if (loadVolumes().notify === 0) return;
  tone("notify", 880, 0.25, "sine", 0, 0.8);
  tone("notify", 1320, 0.3, "sine", 0.1, 0.6);
}

// Prosta, spokojna pętla bagienna (pentatonika).
const MUSIC_NOTES = [196, 220, 262, 294, 330, 294, 262, 220];

export function startMusic() {
  if (musicTimer !== null || typeof window === "undefined") return;
  if (loadVolumes().music === 0) return;
  if (!ensureCtx()) return;
  let step = 0;
  const tick = () => {
    if (loadVolumes().music === 0) {
      stopMusic();
      return;
    }
    tone("music", MUSIC_NOTES[step % MUSIC_NOTES.length], 1.1, "sine", 0, 0.5);
    if (step % 4 === 0) tone("music", 98, 2.2, "triangle", 0, 0.4);
    step += 1;
  };
  // Unlock audio in the user gesture, then start the music on the first timer tick.
  musicTimer = window.setInterval(tick, 700);
}

export function stopMusic() {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
}

export function playTramBell() {
  if (!loadVolumes().sfx) return;
  for (const delay of [0, .23]) {
    tone("sfx", 987, .48, "sine", delay, .36);
    tone("sfx", 1482, .28, "sine", delay, .14);
  }
}

const ambientNotes: Record<string, readonly number[]> = {
  "waly-chrobrego": [146, 196],
  lasztownia: [130, 195],
  "dworzec-niebuszewo": [659, 988],
  "park-kasprowicza": [880, 1175],
  szmaragdowe: [698, 1047],
  quistorp: [784, 1047],
  lucznicza: [220, 330],
  manhattan: [294, 440],
  "pub-klatka-43": [196, 247],
  zamek: [392, 523],
};

let ambientTimer: number | null = null;

function playAmbientNotes(landmark: string) {
  ambientNotes[landmark]?.forEach((note, index) =>
    tone("ambient", note, .45, "sine", index * .13, .22 / (index + 1)),
  );
}

export function previewAmbient() {
  if (document.hidden || !loadVolumes().ambient) return;
  const scene = document.querySelector<HTMLElement>(".szczecin-scene[data-landmark]");
  playAmbientNotes(scene?.dataset.landmark ?? "waly-chrobrego");
}

export function startAmbient() {
  if (ambientTimer !== null || document.hidden || !loadVolumes().ambient || !ensureCtx()) return;
  ambientTimer = window.setInterval(() => {
    if (document.hidden || !loadVolumes().ambient) return;
    const scene = document.querySelector<HTMLElement>(".szczecin-scene[data-landmark]:not([data-offscreen])");
    if (scene?.dataset.landmark) playAmbientNotes(scene.dataset.landmark);
  }, 6200);
}

export function stopAmbient() {
  if (ambientTimer !== null) window.clearInterval(ambientTimer);
  ambientTimer = null;
  for (const voice of ambientVoices) voice.stop();
  ambientVoices.clear();
}
