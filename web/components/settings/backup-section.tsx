"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Cloud,
  CloudOff,
  Download,
  HardDriveUpload,
  Loader2,
  Upload,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSettings } from "@/lib/db/repositories/settings";
import {
  createBackup,
  downloadBackupFile,
  parseBackupJson,
  isGoogleDriveConfigured,
  isOneDriveConfigured,
  providerConfigurationLabel,
  recordSuccessfulBackup,
  restoreBackup,
  connectGoogleDrive,
  connectOneDrive,
  disconnectGoogleDrive,
  disconnectOneDrive,
  downloadBackupFromGoogleDrive,
  downloadBackupFromOneDrive,
  getGoogleDriveSession,
  getOneDriveSession,
  uploadBackupToGoogleDrive,
  uploadBackupToOneDrive,
  type GroceryRunBackup,
} from "@/lib/backup";
import { initLocalData } from "@/lib/db";

function formatBackupTime(iso: string | null): string {
  if (!iso) return "Never";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

type ProviderUiState = "not_configured" | "disconnected" | "connected";

function providerBadge(
  configured: boolean,
  connected: boolean
): { label: string; state: ProviderUiState } {
  if (!configured) {
    return { label: "Not configured", state: "not_configured" };
  }
  if (connected) {
    return { label: "Connected", state: "connected" };
  }
  return { label: "Disconnected", state: "disconnected" };
}

export function BackupSection() {
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<GroceryRunBackup | null>(
    null
  );
  const [googleAccount, setGoogleAccount] = useState<string | null>(null);
  const [oneDriveAccount, setOneDriveAccount] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshSettings = useCallback(async () => {
    await initLocalData();
    const settings = await getSettings();
    setLastBackupAt(settings.lastBackupAt);
  }, []);

  const refreshCloudSessions = useCallback(() => {
    const google = getGoogleDriveSession();
    const oneDrive = getOneDriveSession();
    setGoogleAccount(google?.accountLabel ?? null);
    setOneDriveAccount(oneDrive?.accountLabel ?? null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshSettings();
        refreshCloudSessions();
      } finally {
        if (!cancelled) setLoadingSettings(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshSettings, refreshCloudSessions]);

  const afterBackup = async (backup: GroceryRunBackup) => {
    await recordSuccessfulBackup(backup.exportedAt);
    await refreshSettings();
    setMessage({
      type: "success",
      text: `Backup saved at ${formatBackupTime(backup.exportedAt)}.`,
    });
  };

  const runFileExport = async () => {
    setBusy("file-export");
    setMessage(null);
    try {
      const backup = await createBackup();
      downloadBackupFile(backup);
      await afterBackup(backup);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Export failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const runCloudExport = async (provider: "google" | "onedrive") => {
    setBusy(`${provider}-export`);
    setMessage(null);
    try {
      const backup = await createBackup();
      if (provider === "google") {
        const session = getGoogleDriveSession();
        if (!session) throw new Error("Connect Google Drive first.");
        await uploadBackupToGoogleDrive(backup, session.accessToken);
      } else {
        await uploadBackupToOneDrive(backup);
      }
      await afterBackup(backup);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Cloud upload failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const runCloudRestore = async (provider: "google" | "onedrive") => {
    setBusy(`${provider}-restore`);
    setMessage(null);
    try {
      const backup =
        provider === "google"
          ? await downloadBackupFromGoogleDrive(
              getGoogleDriveSession()!.accessToken
            )
          : await downloadBackupFromOneDrive();
      setPendingRestore(backup);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Cloud restore failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const onFilePick = async (file: File | undefined) => {
    if (!file) return;
    setBusy("file-restore");
    setMessage(null);
    try {
      const text = await file.text();
      const backup = parseBackupJson(text);
      setPendingRestore(backup);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not read backup file.",
      });
    } finally {
      setBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    setBusy("restore");
    setMessage(null);
    try {
      await restoreBackup(pendingRestore);
      await refreshSettings();
      setMessage({
        type: "success",
        text: "Your grocery data was restored from the backup.",
      });
      setPendingRestore(null);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Restore failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const googleConfigured = isGoogleDriveConfigured();
  const oneDriveConfigured = isOneDriveConfigured();
  const googleStatus = providerBadge(googleConfigured, Boolean(googleAccount));
  const oneDriveStatus = providerBadge(
    oneDriveConfigured,
    Boolean(oneDriveAccount)
  );

  return (
    <>
      <Card className="ring-foreground/10">
        <CardHeader>
          <CardTitle>Backup &amp; restore</CardTitle>
          <CardDescription>
            Save a copy of your stores, pantry, prices, and lists. Restore
            replaces everything on this device with the backup file.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <p className="text-sm text-muted-foreground">
            Last backup:{" "}
            <span className="font-medium text-foreground">
              {loadingSettings ? "…" : formatBackupTime(lastBackupAt)}
            </span>
          </p>

          {message ? (
            <Alert variant={message.type === "error" ? "destructive" : "default"}>
              <AlertTitle>
                {message.type === "error" ? "Something went wrong" : "Done"}
              </AlertTitle>
              <AlertDescription>{message.text}</AlertDescription>
            </Alert>
          ) : null}

          <section className="flex flex-col gap-3" aria-labelledby="file-backup-heading">
            <h3
              id="file-backup-heading"
              className="text-sm font-medium text-foreground"
            >
              File on this device
            </h3>
            <p className="text-sm text-muted-foreground">
              Export a JSON file you can keep in Files, iCloud, or any drive app.
              No account is required.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="lg"
                className="min-h-11"
                disabled={Boolean(busy)}
                onClick={() => void runFileExport()}
              >
                {busy === "file-export" ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Download aria-hidden />
                )}
                Export backup file
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-11"
                disabled={Boolean(busy)}
                onClick={() => fileInputRef.current?.click()}
              >
                {busy === "file-restore" ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Upload aria-hidden />
                )}
                Restore from file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void onFilePick(e.target.files?.[0])}
              />
            </div>
          </section>

          <section
            className="flex flex-col gap-4 border-t pt-5"
            aria-labelledby="cloud-backup-heading"
          >
            <h3
              id="cloud-backup-heading"
              className="text-sm font-medium text-foreground"
            >
              Cloud backup (optional)
            </h3>
            <p className="text-sm text-muted-foreground">
              When API credentials are set for this deployment, you can connect
              your own Google Drive or OneDrive to upload the same backup file.
            </p>

            <CloudProviderCard
              name="Google Drive"
              status={googleStatus}
              account={googleAccount}
              configNote={providerConfigurationLabel("google")}
              busy={busy}
              onConnect={async () => {
                setBusy("google-connect");
                try {
                  const session = await connectGoogleDrive();
                  setGoogleAccount(session.accountLabel);
                  setMessage({
                    type: "success",
                    text: `Connected to ${session.accountLabel}.`,
                  });
                } catch (err) {
                  setMessage({
                    type: "error",
                    text:
                      err instanceof Error
                        ? err.message
                        : "Google Drive connection failed.",
                  });
                } finally {
                  setBusy(null);
                }
              }}
              onDisconnect={() => {
                disconnectGoogleDrive();
                setGoogleAccount(null);
              }}
              onUpload={() => void runCloudExport("google")}
              onRestore={() => void runCloudRestore("google")}
              connectBusy={busy === "google-connect"}
              uploadBusy={busy === "google-export"}
              restoreBusy={busy === "google-restore"}
            />

            <CloudProviderCard
              name="OneDrive"
              status={oneDriveStatus}
              account={oneDriveAccount}
              configNote={providerConfigurationLabel("onedrive")}
              busy={busy}
              onConnect={async () => {
                setBusy("onedrive-connect");
                try {
                  const session = await connectOneDrive();
                  setOneDriveAccount(session.accountLabel);
                  setMessage({
                    type: "success",
                    text: `Connected to ${session.accountLabel}.`,
                  });
                } catch (err) {
                  setMessage({
                    type: "error",
                    text:
                      err instanceof Error
                        ? err.message
                        : "OneDrive connection failed.",
                  });
                } finally {
                  setBusy(null);
                }
              }}
              onDisconnect={() => {
                disconnectOneDrive();
                setOneDriveAccount(null);
              }}
              onUpload={() => void runCloudExport("onedrive")}
              onRestore={() => void runCloudRestore("onedrive")}
              connectBusy={busy === "onedrive-connect"}
              uploadBusy={busy === "onedrive-export"}
              restoreBusy={busy === "onedrive-restore"}
            />
          </section>
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace data on this device?</AlertDialogTitle>
            <AlertDialogDescription>
              Restore will delete your current grocery data on this phone or
              browser and load the backup
              {pendingRestore
                ? ` from ${formatBackupTime(pendingRestore.exportedAt)}`
                : ""}
              . This cannot be undone unless you keep another backup file.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy === "restore"}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy === "restore"}
              onClick={() => void confirmRestore()}
            >
              {busy === "restore" ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : null}
              Restore backup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type CloudProviderCardProps = {
  name: string;
  status: { label: string; state: ProviderUiState };
  account: string | null;
  configNote: string;
  busy: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onUpload: () => void;
  onRestore: () => void;
  connectBusy: boolean;
  uploadBusy: boolean;
  restoreBusy: boolean;
};

function CloudProviderCard({
  name,
  status,
  account,
  configNote,
  busy,
  onConnect,
  onDisconnect,
  onUpload,
  onRestore,
  connectBusy,
  uploadBusy,
  restoreBusy,
}: CloudProviderCardProps) {
  const canConnect = status.state === "disconnected";
  const isConnected = status.state === "connected";

  return (
    <div
      className="rounded-xl border border-border bg-muted/30 p-4"
      aria-label={name}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{name}</span>
        <StatusBadge status={status} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{configNote}</p>
      {account ? (
        <p className="mt-1 text-sm text-foreground">
          Signed in as <span className="font-medium">{account}</span>
        </p>
      ) : status.state === "not_configured" ? (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <CloudOff className="size-4 shrink-0" aria-hidden />
          Sample / disconnected — connect is unavailable until credentials are
          set.
        </p>
      ) : (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Cloud className="size-4 shrink-0" aria-hidden />
          Not signed in. File backup above still works.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {canConnect ? (
          <Button
            type="button"
            size="lg"
            className="min-h-11"
            disabled={Boolean(busy) || connectBusy}
            onClick={onConnect}
          >
            {connectBusy ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Cloud aria-hidden />
            )}
            Connect {name}
          </Button>
        ) : null}
        {isConnected ? (
          <>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="min-h-11"
              disabled={Boolean(busy) || uploadBusy}
              onClick={onUpload}
            >
              {uploadBusy ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <HardDriveUpload aria-hidden />
              )}
              Upload backup
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-h-11"
              disabled={Boolean(busy) || restoreBusy}
              onClick={onRestore}
            >
              {restoreBusy ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Download aria-hidden />
              )}
              Restore from cloud
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="min-h-11"
              disabled={Boolean(busy)}
              onClick={onDisconnect}
            >
              Disconnect
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: { label: string; state: ProviderUiState };
}) {
  if (status.state === "connected") {
    return <Badge variant="default">{status.label}</Badge>;
  }
  if (status.state === "not_configured") {
    return <Badge variant="secondary">{status.label}</Badge>;
  }
  return <Badge variant="outline">{status.label}</Badge>;
}