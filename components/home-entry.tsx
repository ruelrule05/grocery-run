"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useLocalData } from "@/components/local-data-provider";
import * as settings from "@/lib/db/repositories/settings";

export function HomeEntry() {
  const router = useRouter();
  const localData = useLocalData();

  useEffect(() => {
    if (localData.status !== "ready") {
      return;
    }

    let cancelled = false;
    void settings.isOnboardingComplete().then((done) => {
      if (cancelled) {
        return;
      }
      router.replace(done ? "/run" : "/setup");
    });

    return () => {
      cancelled = true;
    };
  }, [localData.status, router]);

  if (localData.status === "unavailable" || localData.status === "error") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 px-4">
        <h1 className="text-xl font-semibold">Grocery Run</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {localData.message}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-3 px-4">
      <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground">Opening your grocery data…</p>
    </main>
  );
}