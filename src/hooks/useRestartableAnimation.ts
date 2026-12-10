import { useCallback, useEffect, useRef, useState } from "react";

export function useRestartableAnimation() {
  const [active, setActive] = useState(false);
  const frame = useRef<number | null>(null);
  const timer = useRef<number | null>(null);

  const clear = useCallback(() => {
    if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    if (timer.current !== null) window.clearTimeout(timer.current);
    frame.current = timer.current = null;
  }, []);

  useEffect(() => clear, [clear]);

  function restart(duration: number) {
    clear();
    setActive(false);
    frame.current = window.requestAnimationFrame(() => {
      frame.current = null;
      setActive(true);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setActive(false);
      }, duration);
    });
  }

  return [active, restart] as const;
}
