import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { filterShots, shotFilename, type DateRange, type Shot } from "@/game/gallery";

function downloadShot(s: Shot) {
  const a = document.createElement("a");
  a.href = s.src;
  a.download = shotFilename(s);
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function streamCaption(s: Shot, onText: (t: string) => void, signal: AbortSignal) {
  const res = await fetch("/api/caption", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: s.src, level: s.level }),
    signal,
  });
  if (!res.ok || !res.body) {
    const msg = await res.json().catch(() => null);
    throw new Error(msg?.error ?? (res.status === 402 ? "Brak kredytów AI." : res.status === 429 ? "Za dużo próśb — spróbuj za chwilę." : "Nie udało się stworzyć podpisu."));
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    onText(text);
  }
  return text.trim();
}

const KEY = "kaczygang.screenshots.v1";
const MAX = 12;
const MAX_SIDE = 900;

function load(): Shot[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/** Zmniejsza zdjęcie do JPEG, żeby zmieściło się w pamięci przeglądarki. */
function compress(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

/** Osobista galeria zrzutów ekranu w Staty (zapis tylko w tej przeglądarce). */
export function ScreenshotGallery({ level }: { level: number }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [open, setOpen] = useState<Shot | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [range, setRange] = useState<DateRange>("all");
  const [minLvl, setMinLvl] = useState("");
  const [maxLvl, setMaxLvl] = useState("");
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState("");
  const shotsRef = useRef<Shot[]>([]);
  shotsRef.current = shots;
  const num = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? null : Number(v));
  const visible = filterShots(shots, range, num(minLvl), num(maxLvl));
  const filtered = range !== "all" || minLvl !== "" || maxLvl !== "";

  useEffect(() => setShots(load()), []);

  const persist = (next: Shot[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setShots(next);
      return true;
    } catch {
      toast.error("Brak miejsca w pamięci przeglądarki — usuń starsze zdjęcia.");
      return false;
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    let next = [...shots];
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) {
        toast.error(`${f.name}: to nie jest obraz`);
        continue;
      }
      if (next.length >= MAX) {
        toast.error(`Maksymalnie ${MAX} zdjęć w galerii.`);
        break;
      }
      try {
        const src = await compress(f);
        next = [{ id: crypto.randomUUID(), src, caption: "", ts: Date.now(), level }, ...next];
      } catch {
        toast.error(`${f.name}: nie udało się wczytać`);
      }
    }
    if (persist(next)) toast.success("📸 Dodano do galerii");
    if (input.current) input.current.value = "";
  };

  const update = (id: string, caption: string) =>
    persist(shots.map((s) => (s.id === id ? { ...s, caption: caption.slice(0, 80) } : s)));
  const aiCaption = async (s: Shot) => {
    if (aiBusy) return;
    setAiBusy(s.id);
    setAiDraft("");
    const ctrl = new AbortController();
    try {
      const text = await streamCaption(s, setAiDraft, ctrl.signal);
      if (!text) throw new Error("AI nie zwróciło podpisu.");
      const next = shotsRef.current.map((x) => (x.id === s.id ? { ...x, caption: text.slice(0, 80) } : x));
      persist(next);
      setOpen((o) => (o?.id === s.id ? { ...o, caption: text.slice(0, 80) } : o));
      toast.success("✨ Kronikarz gangu podpisał zdjęcie");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setAiBusy(null);
      setAiDraft("");
    }
  };
  const remove = (id: string) => {
    persist(shots.filter((s) => s.id !== id));
    setOpen(null);
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl tracking-wide">📸 Moje chwile z bagna</h3>
        <Button size="sm" onClick={() => input.current?.click()} disabled={shots.length >= MAX}>
          Dodaj zrzut ekranu
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Wybierz zrzuty ekranu"
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>

      {shots.length > 0 && (
        <div className="flex flex-wrap items-end gap-2 text-xs" role="group" aria-label="Filtry galerii">
          <label className="space-y-1">
            <span className="block text-muted-foreground">Data</span>
            <select value={range} onChange={(e) => setRange(e.target.value as DateRange)} className="rounded bg-muted/40 px-2 py-1">
              <option value="all">Wszystkie</option>
              <option value="today">Dziś</option>
              <option value="7d">Ostatnie 7 dni</option>
              <option value="30d">Ostatnie 30 dni</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-muted-foreground">Lvl od</span>
            <input type="number" min={1} value={minLvl} onChange={(e) => setMinLvl(e.target.value)} className="w-16 rounded bg-muted/40 px-2 py-1" />
          </label>
          <label className="space-y-1">
            <span className="block text-muted-foreground">Lvl do</span>
            <input type="number" min={1} value={maxLvl} onChange={(e) => setMaxLvl(e.target.value)} className="w-16 rounded bg-muted/40 px-2 py-1" />
          </label>
          {filtered && (
            <Button size="sm" variant="ghost" onClick={() => { setRange("all"); setMinLvl(""); setMaxLvl(""); }}>Wyczyść</Button>
          )}
          <span className="ml-auto text-muted-foreground" aria-live="polite">{visible.length} z {shots.length}</span>
        </div>
      )}

      {shots.length > 0 && visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">Brak zdjęć dla tych filtrów.</p>
      ) : shots.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="w-full rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground hover:border-primary/60"
        >
          Wrzuć zrzut ekranu z ulubionej walki, legendarnego dropu albo rekordu 🦆
        </button>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {visible.map((s) => (
            <li key={s.id} className="space-y-1">
              <button
                type="button"
                onClick={() => setOpen(s)}
                className="block w-full overflow-hidden rounded-md border border-border/60 aspect-video"
                aria-label={`Powiększ zdjęcie${s.caption ? `: ${s.caption}` : ""}`}
              >
                <img src={s.src} alt={s.caption || "Zrzut ekranu gry"} className="h-full w-full object-cover transition-transform hover:scale-105" />
              </button>
              <input
                value={aiBusy === s.id ? aiDraft || "✨ Piszę…" : s.caption}
                readOnly={aiBusy === s.id}
                onChange={(e) => update(s.id, e.target.value)}
                placeholder="Dodaj podpis…"
                aria-label="Podpis zdjęcia"
                className="w-full rounded bg-muted/40 px-2 py-1 text-xs"
              />
              <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                <span>Lvl {s.level} · {new Date(s.ts).toLocaleDateString("pl-PL")}</span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => void aiCaption(s)} disabled={!!aiBusy} aria-label="Podpis AI" title="Podpis AI" className="rounded px-1 hover:bg-muted/60 disabled:opacity-40">✨</button>
                  <button type="button" onClick={() => downloadShot(s)} aria-label="Pobierz zdjęcie" title="Pobierz" className="rounded px-1 hover:bg-muted/60">⬇️</button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-[11px] text-muted-foreground">
        Do {MAX} zdjęć, zapisanych tylko w tej przeglądarce — nikt inny ich nie widzi.
      </p>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Podgląd zdjęcia"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4"
          onClick={() => setOpen(null)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(null)}
        >
          <div className="max-w-3xl w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <img src={open.src} alt={open.caption || "Zrzut ekranu gry"} className="w-full rounded-lg" />
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm">{open.caption || "Bez podpisu"} · Lvl {open.level}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!!aiBusy} onClick={() => void aiCaption(open)}>{aiBusy === open.id ? "✨ Piszę…" : "✨ Podpis AI"}</Button>
                <Button size="sm" variant="outline" onClick={() => downloadShot(open)}>⬇️ Pobierz</Button>
                <Button size="sm" variant="outline" onClick={() => remove(open.id)}>Usuń</Button>
                <Button size="sm" autoFocus onClick={() => setOpen(null)}>Zamknij</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
