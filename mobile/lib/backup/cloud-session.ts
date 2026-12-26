import type { CloudProviderId } from "./types";

const STORAGE_PREFIX = "grocery-run-cloud";

export interface CloudSession {
  provider: CloudProviderId;
  accountLabel: string;
  accessToken: string;
  expiresAt: number;
}

function storageKey(provider: CloudProviderId): string {
  return `${STORAGE_PREFIX}:${provider}`;
}

export function loadCloudSession(
  provider: CloudProviderId
): CloudSession | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(storageKey(provider));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CloudSession;
    if (
      parsed.provider !== provider ||
      !parsed.accessToken ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(storageKey(provider));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCloudSession(session: CloudSession): void {
  localStorage.setItem(storageKey(session.provider), JSON.stringify(session));
}

export function clearCloudSession(provider: CloudProviderId): void {
  localStorage.removeItem(storageKey(provider));
}