import { nowIso } from "../id";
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

export async function isOnboardingComplete(): Promise<boolean> {
  const settings = await getSettings();
  return settings.onboardingCompletedAt !== null;
}

export async function completeOnboarding(): Promise<AppSettings> {
  const current = await getSettings();
  if (current.onboardingCompletedAt) {
    return current;
  }
  return updateSettings({ onboardingCompletedAt: nowIso() });
}