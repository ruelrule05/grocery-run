import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  createAisle,
  listAislesForStore,
  updateAisle,
} from "@/lib/db/repositories/aisles";
import {
  createStore,
  deleteStore,
  listStores,
} from "@/lib/db/repositories/stores";
import { getSettings } from "@/lib/db/repositories/settings";
import type { Aisle, Store } from "@/lib/db/types";
import {
  createBackup,
  downloadBackupFile,
  pickAndRestoreBackup,
  recordSuccessfulBackup,
} from "@/lib/backup";
import {
  isGoogleDriveConfigured,
  isOneDriveConfigured,
  providerConfigurationLabel,
} from "@/lib/backup/cloud-config";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { Screen } from "@/components/ui/screen";

export function SettingsScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [aislesByStore, setAislesByStore] = useState<Record<string, Aisle[]>>({});
  const [newStoreName, setNewStoreName] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const list = await listStores();
    setStores(list);
    const map: Record<string, Aisle[]> = {};
    for (const store of list) {
      map[store.id] = await listAislesForStore(store.id);
    }
    setAislesByStore(map);
    const settings = await getSettings();
    setLastBackup(settings.lastBackupAt);
  }, []);

  useEffect(() => {
    void refresh().then(() => setLoading(false));
  }, [refresh]);

  if (loading) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.tint} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Stores & aisles</Text>
          <View style={styles.row}>
            <TextInput
              value={newStoreName}
              onChangeText={setNewStoreName}
              placeholder="New store name"
              placeholderTextColor={colors.muted}
              style={[styles.input, { flex: 1, borderColor: colors.border, color: colors.text }]}
            />
            <Pressable
              style={[styles.btn, { backgroundColor: colors.tint }]}
              onPress={() => {
                void (async () => {
                  const name = newStoreName.trim();
                  if (!name) return;
                  await createStore({ name, sortOrder: stores.length });
                  setNewStoreName("");
                  await refresh();
                })();
              }}
            >
              <Text style={styles.btnText}>Add</Text>
            </Pressable>
          </View>
          {stores.map((store) => (
            <View key={store.id} style={styles.storeBlock}>
              <Text style={[styles.storeName, { color: colors.text }]}>{store.name}</Text>
              {(aislesByStore[store.id] ?? []).map((aisle, index) => (
                <TextInput
                  key={aisle.id}
                  defaultValue={aisle.label}
                  onEndEditing={(e) => {
                    void updateAisle(aisle.id, { label: e.nativeEvent.text.trim() }).then(refresh);
                  }}
                  style={[styles.input, { borderColor: colors.border, color: colors.text }]}
                  placeholder={`Aisle ${index + 1}`}
                  placeholderTextColor={colors.muted}
                />
              ))}
              <View style={styles.row}>
                <Pressable
                  style={[styles.btnOutline, { borderColor: colors.border }]}
                  onPress={() => {
                    void (async () => {
                      const existing = aislesByStore[store.id] ?? [];
                      await createAisle({
                        storeId: store.id,
                        label: `Aisle ${existing.length + 1}`,
                        sortOrder: existing.length,
                      });
                      await refresh();
                    })();
                  }}
                >
                  <Text style={{ color: colors.text }}>Add aisle</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    Alert.alert("Delete store?", store.name, [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: () => void deleteStore(store.id).then(refresh),
                      },
                    ]);
                  }}
                >
                  <Text style={{ color: colors.destructive }}>Delete store</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Backup & restore</Text>
          <Text style={{ color: colors.muted, marginBottom: 8 }}>
            Last backup: {lastBackup ? new Date(lastBackup).toLocaleString() : "Never"}
          </Text>
          <Pressable
            disabled={backupBusy}
            style={[styles.btn, { backgroundColor: colors.tint }]}
            onPress={() => {
              void (async () => {
                try {
                  setBackupBusy(true);
                  const backup = await createBackup();
                  await downloadBackupFile(backup);
                  await recordSuccessfulBackup(backup.exportedAt);
                  await refresh();
                } catch (e) {
                  Alert.alert("Export failed", e instanceof Error ? e.message : "Unknown error");
                } finally {
                  setBackupBusy(false);
                }
              })();
            }}
          >
            <Text style={styles.btnText}>Export backup file</Text>
          </Pressable>
          <Pressable
            style={[styles.btnOutline, { borderColor: colors.border, marginTop: 8 }]}
            onPress={() => {
              void pickAndRestoreBackup()
                .then(refresh)
                .catch((e) =>
                  Alert.alert("Restore failed", e instanceof Error ? e.message : "Unknown error"),
                );
            }}
          >
            <Text style={{ color: colors.text, textAlign: "center" }}>Restore from file</Text>
          </Pressable>
          <Text style={[styles.cloudNote, { color: colors.muted }]}>
            Google Drive: {isGoogleDriveConfigured() ? "Configured" : "Not configured"} —{" "}
            {providerConfigurationLabel("google")}
          </Text>
          <Text style={[styles.cloudNote, { color: colors.muted }]}>
            OneDrive: {isOneDriveConfigured() ? "Configured" : "Not configured"} —{" "}
            {providerConfigurationLabel("onedrive")}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 14, paddingBottom: 32 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  cardTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 17 },
  row: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: "Poppins_400Regular",
    minHeight: 48,
  },
  btn: {
    paddingHorizontal: 16,
    minHeight: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  btnText: { color: "#fff", fontFamily: "Poppins_600SemiBold" },
  btnOutline: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    justifyContent: "center",
  },
  storeBlock: { gap: 8, marginTop: 8 },
  storeName: { fontFamily: "Poppins_600SemiBold", fontSize: 16 },
  cloudNote: { fontSize: 12, lineHeight: 18, marginTop: 6 },
});