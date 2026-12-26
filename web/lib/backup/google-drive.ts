import { getGoogleDriveClientId } from "./cloud-config";
import {
  clearCloudSession,
  loadCloudSession,
  saveCloudSession,
  type CloudSession,
} from "./cloud-session";
import { BACKUP_DRIVE_FILENAME } from "./types";
import type { GroceryRunBackup } from "./types";
import { backupToJson, parseBackupJson } from "./export-import";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const GSI_SCRIPT = "https://accounts.google.com/gsi/client";

type TokenClient = {
  requestAccessToken: (options?: { prompt?: string }) => void;
};

type TokenResponse = {
  access_token: string;
  expires_in: number;
  error?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

let gsiLoadPromise: Promise<void> | undefined;

function loadGsiScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google sign-in runs in the browser only."));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Could not load Google sign-in.")),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = GSI_SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google sign-in."));
    document.head.appendChild(script);
  });
  return gsiLoadPromise;
}

async function fetchGoogleAccountLabel(accessToken: string): Promise<string> {
  const res = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    return "Google account";
  }
  const data = (await res.json()) as { email?: string; name?: string };
  return data.email ?? data.name ?? "Google account";
}

export async function connectGoogleDrive(): Promise<CloudSession> {
  const clientId = getGoogleDriveClientId();
  if (!clientId) {
    throw new Error("Google Drive is not configured for this deployment.");
  }
  await loadGsiScript();

  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: async (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(response.error ?? "Google sign-in did not return a token.")
          );
          return;
        }
        const accountLabel = await fetchGoogleAccountLabel(
          response.access_token
        );
        const session: CloudSession = {
          provider: "google",
          accountLabel,
          accessToken: response.access_token,
          expiresAt: Date.now() + response.expires_in * 1000 - 60_000,
        };
        saveCloudSession(session);
        resolve(session);
      },
    });
    client.requestAccessToken({ prompt: "consent" });
  });
}

export function getGoogleDriveSession(): CloudSession | null {
  return loadCloudSession("google");
}

export function disconnectGoogleDrive(): void {
  clearCloudSession("google");
}

async function findBackupFileId(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent(
    `name='${BACKUP_DRIVE_FILENAME}' and trashed=false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&spaces=drive&fields=files(id)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Drive search failed (${res.status}): ${body}`);
  }
  const data = (await res.json()) as { files?: { id: string }[] };
  return data.files?.[0]?.id ?? null;
}

export async function uploadBackupToGoogleDrive(
  backup: GroceryRunBackup,
  accessToken: string
): Promise<void> {
  const json = backupToJson(backup, false);
  const fileId = await findBackupFileId(accessToken);

  if (fileId) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: json,
      }
    );
    if (!res.ok) {
      throw new Error(`Google Drive upload failed (${res.status}).`);
    }
    return;
  }

  const metadata = {
    name: BACKUP_DRIVE_FILENAME,
    mimeType: "application/json",
  };
  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" })
  );
  form.append(
    "file",
    new Blob([json], { type: "application/json" }),
    BACKUP_DRIVE_FILENAME
  );

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error(`Google Drive upload failed (${res.status}).`);
  }
}

export async function downloadBackupFromGoogleDrive(
  accessToken: string
): Promise<GroceryRunBackup> {
  const fileId = await findBackupFileId(accessToken);
  if (!fileId) {
    throw new Error(
      `No ${BACKUP_DRIVE_FILENAME} found in Google Drive. Upload a backup first.`
    );
  }
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error(`Google Drive download failed (${res.status}).`);
  }
  const text = await res.text();
  return parseBackupJson(text);
}