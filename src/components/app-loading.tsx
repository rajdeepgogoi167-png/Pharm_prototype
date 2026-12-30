import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { PageLoader } from "@/components/page-loader";
import { ShopSkeleton } from "@/components/shop-skeleton";
import { usePharmacy } from "@/lib/pharmacy-store";

const KEY = "sharma-booted";
const SPLASH_MS = 1100;
const SKELETON_MS = 700;

type Phase = "splash" | "skeleton" | "ready";

export function AppLoading({ children }: { children: ReactNode }) {
  const ready = usePharmacy((s) => s.ready);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const skipSkeleton = pathname.startsWith("/owner") || pathname.startsWith("/login");
  const [phase, setPhase] = useState<Phase>("splash");

  useEffect(() => {
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(KEY) === "1") {
      setPhase(skipSkeleton ? "ready" : "skeleton");
      return;
    }
    const splash = window.setTimeout(() => setPhase(skipSkeleton ? "ready" : "skeleton"), SPLASH_MS);
    return () => window.clearTimeout(splash);
  }, [skipSkeleton]);

  useEffect(() => {
    if (phase === "splash") return;
    if (skipSkeleton) {
      if (!ready) return;
      sessionStorage.setItem(KEY, "1");
      setPhase("ready");
      return;
    }
    if (phase !== "skeleton" || !ready) return;
    const done = window.setTimeout(() => {
      sessionStorage.setItem(KEY, "1");
      setPhase("ready");
    }, SKELETON_MS);
    return () => window.clearTimeout(done);
  }, [phase, ready, skipSkeleton]);

  if (phase === "splash") return <PageLoader stock={skipSkeleton && pathname.startsWith("/owner")} />;
  if (!skipSkeleton && (phase === "skeleton" || !ready)) return <ShopSkeleton />;
  return children;
}
