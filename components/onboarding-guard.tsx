"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useLocalData } from "@/components/local-data-provider";
import * as settings from "@/lib/db/repositories/settings";

export function OnboardingGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const localData = useLocalData();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (localData.status !== "ready") {
      return;
    }

    let cancelled = false;
    void settings.isOnboardingComplete().then((done) => {
      if (cancelled) {
        return;
      }
      if (!done && !pathname.startsWith("/setup")) {
        router.replace("/setup");
        return;
      }
      setChecked(true);
    });

    return () => {
      cancelled = true;
    };
  }, [localData.status, pathname, router]);

  if (localData.status !== "ready" || !checked) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  return children;
}