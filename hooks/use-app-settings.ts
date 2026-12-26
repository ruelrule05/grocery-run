"use client";

import { useCallback, useEffect, useState } from "react";
import type { AppSettings } from "@/lib/db/types";
import { getSettings } from "@/lib/db/repositories/settings";
import type { LocalDbStatus } from "@/hooks/use-local-db";

export function useAppSettings(dbStatus: LocalDbStatus) {
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const refresh = useCallback(async () => {
    if (dbStatus !== "ready") return;
    const next = await getSettings();
    setSettings(next);
  }, [dbStatus]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { settings, refreshSettings: refresh };
}