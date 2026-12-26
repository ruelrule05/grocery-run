import { PublicClientApplication } from "@azure/msal-browser";
import { getOneDriveClientId } from "./cloud-config";
import {
  clearCloudSession,
  loadCloudSession,
  saveCloudSession,
  type CloudSession,
} from "./cloud-session";
import { BACKUP_DRIVE_FILENAME } from "./types";
import type { GroceryRunBackup } from "./types";
import { backupToJson, parseBackupJson } from "./export-import";

const GRAPH_SCOPES = ["Files.ReadWrite.AppFolder", "User.Read"];
const BACKUP_PATH = `/me/drive/special/approot:/${BACKUP_DRIVE_FILENAME}`;

let msalInstance: PublicClientApplication | null = null;

function getMsal(): PublicClientApplication {
  const clientId = getOneDriveClientId();
  if (!clientId) {
    throw new Error("OneDrive is not configured for this deployment.");
  }
  if (!msalInstance) {
    msalInstance = new PublicClientApplication({
      auth: {
        clientId,
        authority: "https://login.microsoftonline.com/common",
        redirectUri: typeof window !== "undefined" ? window.location.origin : undefined,
      },
      cache: {
        cacheLocation: "localStorage",
        storeAuthStateInCookie: false,
      },
    });
  }
  return msalInstance;
}

async function accountLabelFromToken(accessToken: string): Promise<string> {
  const res = await fetch("https://graph.microsoft.com/v1.0/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return "Microsoft account";
  const data = (await res.json()) as {
    mail?: string;
    userPrincipalName?: string;
    displayName?: string;
  };
  return data.mail ?? data.userPrincipalName ?? data.displayName ?? "Microsoft account";
}

export async function connectOneDrive(): Promise<CloudSession> {
  const msal = getMsal();
  await msal.initialize();
  const result = await msal.loginPopup({ scopes: GRAPH_SCOPES });
  if (!result.accessToken) {
    throw new Error("OneDrive sign-in did not return a token.");
  }
  const accountLabel = await accountLabelFromToken(result.accessToken);
  const expiresAt = result.expiresOn?.getTime() ?? Date.now() + 3_600_000;
  const session: CloudSession = {
    provider: "onedrive",
    accountLabel,
    accessToken: result.accessToken,
    expiresAt: expiresAt - 60_000,
  };
  saveCloudSession(session);
  return session;
}

export function getOneDriveSession(): CloudSession | null {
  return loadCloudSession("onedrive");
}

export function disconnectOneDrive(): void {
  clearCloudSession("onedrive");
  if (!getOneDriveClientId()) return;
  const msal = getMsal();
  void msal.initialize().then(() => {
    void msal.logoutPopup().catch(() => undefined);
  });
}

async function acquireToken(): Promise<string> {
  const existing = loadCloudSession("onedrive");
  if (existing && existing.expiresAt > Date.now()) {
    return existing.accessToken;
  }
  const msal = getMsal();
  await msal.initialize();
  const accounts = msal.getAllAccounts();
  if (accounts.length === 0) {
    throw new Error("OneDrive is disconnected. Connect again.");
  }
  const silent = await msal.acquireTokenSilent({
    scopes: GRAPH_SCOPES,
    account: accounts[0],
  });
  const accountLabel = await accountLabelFromToken(silent.accessToken);
  const session: CloudSession = {
    provider: "onedrive",
    accountLabel,
    accessToken: silent.accessToken,
    expiresAt: (silent.expiresOn?.getTime() ?? Date.now() + 3_600_000) - 60_000,
  };
  saveCloudSession(session);
  return silent.accessToken;
}

export async function uploadBackupToOneDrive(
  backup: GroceryRunBackup
): Promise<void> {
  const token = await acquireToken();
  const json = backupToJson(backup, false);
  const res = await fetch(`${BACKUP_PATH}:/content`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: json,
  });
  if (!res.ok) {
    throw new Error(`OneDrive upload failed (${res.status}).`);
  }
}

export async function downloadBackupFromOneDrive(): Promise<GroceryRunBackup> {
  const token = await acquireToken();
  const res = await fetch(`${BACKUP_PATH}:/content`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) {
    throw new Error(
      `No ${BACKUP_DRIVE_FILENAME} found in OneDrive app folder. Upload a backup first.`
    );
  }
  if (!res.ok) {
    throw new Error(`OneDrive download failed (${res.status}).`);
  }
  const text = await res.text();
  return parseBackupJson(text);
}