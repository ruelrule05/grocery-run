import { getDb, ensureDefaultSettings } from "../database";
import type { AppSettings, SettingsUpdate } from "../types";

export async function getSettings(): Promise<AppSettings> {
  const db = getDb();
  return ensureDefaultSettings(db);
}

export async function updateSettings(patch: SettingsUpdate): Promise<AppSettings> {
  const db = getDb();
  const current = await ensureDefaultSettings(db);
  const updated: AppSettings = { ...current, ...patch };
  await db.settings.put(updated);
  return updated;
}