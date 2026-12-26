"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useLocalData } from "@/components/local-data-provider";
import * as settings from "@/lib/db/repositories/settings";

export function OnboardingRedirectIfDone({ children }: { children: ReactNode }) {
  const router = useRouter();
  const localData = useLocalData();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (localData.status !== "ready") {
      return;
    }

    let cancelled = false;
    void settings.isOnboardingComplete().then((done) => {
      if (cancelled) {
        return;
      }
      if (done) {
        router.replace("/run");
        return;
      }
      setAllowed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [localData.status, router]);

  if (localData.status !== "ready" || !allowed) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">Loading setup…</p>
      </div>
    );
  }

  return children;
}