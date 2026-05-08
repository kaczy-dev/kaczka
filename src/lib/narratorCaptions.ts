// Lekki pub/sub na napisy narratora — zasilany przez useNarrator + przycisk Test.
export interface Caption { id: number; text: string; ts: number }

const MAX = 5;
const TTL_MS = 6000;
let captions: Caption[] = [];
const listeners = new Set<(c: Caption[]) => void>();

function emit() {
  // odfiltruj stare
  const now = Date.now();
  captions = captions.filter((c) => now - c.ts < TTL_MS).slice(-MAX);
  for (const l of listeners) l(captions);
}

export function pushCaption(text: string) {
  if (!text) return;
  captions = [...captions, { id: Date.now() + Math.random(), text, ts: Date.now() }].slice(-MAX);
  emit();
  // auto-cleanup
  setTimeout(emit, TTL_MS + 50);
}

export function clearCaptions() {
  captions = [];
  emit();
}

export function subscribeCaptions(fn: (c: Caption[]) => void): () => void {
  listeners.add(fn);
  fn(captions);
  return () => { listeners.delete(fn); };
}

export function getCaptions() { return captions; }
