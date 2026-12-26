import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}

const combatMedia = "(max-width: 767px), (orientation: landscape) and (max-height: 480px)";

function subscribeCombatLayout(update: () => void) {
  const media = window.matchMedia(combatMedia);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function useMobileCombat() {
  return React.useSyncExternalStore(
    subscribeCombatLayout,
    () => window.matchMedia(combatMedia).matches,
    () => false,
  );
}
