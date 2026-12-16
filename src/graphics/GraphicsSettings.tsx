import { useEffect, useState } from "react";
import { profiles, qualityKey, readQuality, type GraphicsQuality } from "./scenes";

export function GraphicsSettings() {
  const [quality, setQuality] = useState<GraphicsQuality>("ultra");
  useEffect(() => setQuality(readQuality()), []);
  return (
    <label className="flex items-center justify-between gap-2 text-sm font-semibold">
      Jakość grafiki
      <select
        className="rounded-lg border border-white/25 bg-slate-900 p-2 text-white"
        value={quality}
        onChange={(e) => {
          const q = e.target.value as GraphicsQuality;
          setQuality(q);
          try {
            localStorage.setItem(qualityKey, q);
          } catch {
            /* Session only. */
          }
          window.dispatchEvent(new CustomEvent(qualityKey, { detail: q }));
        }}
      >
        {Object.entries(profiles).map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
