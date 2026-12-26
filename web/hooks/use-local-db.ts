"use client";

import { useEffect, useState } from "react";
import { initLocalData, isBrowserDbAvailable } from "@/lib/db";

export type LocalDbStatus = "idle" | "loading" | "ready" | "unavailable" | "error";

export function useLocalDb(): { status: LocalDbStatus; error: string | null } {
  const [status, setStatus] = useState<LocalDbStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isBrowserDbAvailable()) {
      setStatus("unavailable");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    initLocalData()
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStatus("error");
          setError(err instanceof Error ? err.message : "Could not open local storage");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { status, error };
}