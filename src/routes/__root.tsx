import { Outlet, Link, createRootRoute, HeadContent, Scripts, useRouterState } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import appCss from "../styles.css?url";
import { useA11ySettings } from "@/hooks/useA11ySettings";
import { Toaster } from "@/components/ui/sonner";
import { A11ySvgFilters } from "@/components/A11ySvgFilters";
import { SwampAtmosphere } from "@/components/SwampAtmosphere";
import { StatsAchievementsToasts } from "@/components/StatsAchievementsToasts";
import { ChallengeReminders } from "@/components/ChallengeReminders";
import { ChallengeProgressToasts } from "@/components/ChallengeProgressToasts";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/publicConfig";
import { SoundManager } from "@/components/SoundManager";
import { useSessionTracker } from "@/hooks/useSessionTracker";

const CloudSync = lazy(() => import("@/components/CloudSync").then(module => ({ default: module.CloudSync })));

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Kaczygang" },
      { name: "description", content: "Kaczygang is an RPG where you level up, battle mobs, and upgrade items." },
      { property: "og:title", content: "Kaczygang" },
      { property: "og:description", content: "Kaczygang is an RPG where you level up, battle mobs, and upgrade items." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Kaczygang" },
      { name: "twitter:description", content: "Kaczygang is an RPG where you level up, battle mobs, and upgrade items." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Lilita+One&family=Outfit:wght@400;500;600;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  // Initialize a11y classes on <html> as early as possible
  useA11ySettings();
  const isPlaying = useRouterState({
    select: ({ resolvedLocation }) =>
      resolvedLocation?.pathname === "/" || resolvedLocation?.pathname === "/battle",
  });
  useSessionTracker(isPlaying);
  return (
    <>
      <a href="#main-content" className="skip-link">Przejdź do treści</a>
      <A11ySvgFilters />
      <SwampAtmosphere />
      <StatsAchievementsToasts />
      <ChallengeReminders />
      <ChallengeProgressToasts />
      {hasPublicSupabaseConfig() && <Suspense fallback={null}><CloudSync /></Suspense>}
      <SoundManager />
      <Outlet />
      <Toaster position="top-center" richColors />
    </>
  );
}
