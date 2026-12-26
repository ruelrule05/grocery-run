import type { CloudProviderId } from "./types";

/** Public OAuth client IDs only — never put secrets in NEXT_PUBLIC vars. */
export function isGoogleDriveConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID?.trim());
}

export function getGoogleDriveClientId(): string | null {
  const id = process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID?.trim();
  return id || null;
}

export function isOneDriveConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID?.trim());
}

export function getOneDriveClientId(): string | null {
  const id = process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID?.trim();
  return id || null;
}

export function providerConfigurationLabel(provider: CloudProviderId): string {
  if (provider === "google") {
    return isGoogleDriveConfigured()
      ? "API credentials are set for this app."
      : "Google Drive API credentials are not set for this app. Use file backup below, or ask whoever deploys Grocery Run to set NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID.";
  }
  return isOneDriveConfigured()
    ? "API credentials are set for this app."
    : "OneDrive API credentials are not set for this app. Use file backup below, or ask whoever deploys Grocery Run to set NEXT_PUBLIC_ONEDRIVE_CLIENT_ID.";
}