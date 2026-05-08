// Kolejka wypowiedzi narratora TTS.
// - Wypowiedzi są kolejkowane i odtwarzane sekwencyjnie (jedna na raz).
// - Nowe pilne komunikaty mogą wywłaszczyć aktualną wypowiedź ({ interrupt: true }).
// - flushQueue() czyści kolejkę i przerywa bieżącą (np. zmiana trybu narratora).
// - Jeśli kolejka rośnie zbyt szybko, najstarsze nadmiarowe wpisy są odrzucane.

const MAX_QUEUE = 6;

interface QueueItem {
  text: string;
  rate: number;
  lang: string;
  onStart?: (text: string) => void;
}

let queue: QueueItem[] = [];
let speaking = false;
let currentUtterance: SpeechSynthesisUtterance | null = null;

function hasTTS() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function playNext() {
  if (!hasTTS()) return;
  if (speaking) return;
  const next = queue.shift();
  if (!next) return;

  const u = new SpeechSynthesisUtterance(next.text);
  u.lang = next.lang;
  u.rate = next.rate;
  u.pitch = 1;

  const done = () => {
    speaking = false;
    currentUtterance = null;
    // Odpalamy kolejną w mikrotasku, by uniknąć rekurencji w niektórych enginach
    queueMicrotask(playNext);
  };
  u.onend = done;
  u.onerror = done;

  currentUtterance = u;
  speaking = true;
  try {
    next.onStart?.(next.text);
    window.speechSynthesis.speak(u);
  } catch {
    done();
  }
}

export interface SpeakOptions {
  rate?: number;
  lang?: string;
  /** Przerwij bieżącą wypowiedź i wstaw na początek. */
  interrupt?: boolean;
  /** Wywołaj zaraz przed `speak` (np. by pokazać napis). */
  onStart?: (text: string) => void;
}

export function enqueueSpeech(text: string, opts: SpeakOptions = {}) {
  if (!hasTTS()) return;
  const clean = text.trim();
  if (!clean) return;

  const item: QueueItem = {
    text: clean,
    rate: opts.rate ?? 1,
    lang: opts.lang ?? "pl-PL",
    onStart: opts.onStart,
  };

  if (opts.interrupt) {
    // Wyrzuć wszystko i przerwij aktualną.
    queue = [item];
    if (speaking) {
      try { window.speechSynthesis.cancel(); } catch { /* noop */ }
      speaking = false;
      currentUtterance = null;
    }
  } else {
    queue.push(item);
    // Trim — zachowaj najnowsze, by nie nawarstwiać.
    if (queue.length > MAX_QUEUE) {
      queue = queue.slice(-MAX_QUEUE);
    }
  }

  playNext();
}

export function flushQueue() {
  queue = [];
  if (!hasTTS()) return;
  try { window.speechSynthesis.cancel(); } catch { /* noop */ }
  speaking = false;
  currentUtterance = null;
}

export function getQueueLength() { return queue.length + (speaking ? 1 : 0); }
