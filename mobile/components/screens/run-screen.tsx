import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { listAislesForStore } from "@/lib/db/repositories/aisles";
import { getItem } from "@/lib/db/repositories/items";
import { listItemAislesForStore } from "@/lib/db/repositories/items";
import {
  listShoppingListForStore,
  removeShoppingListEntry,
  updateShoppingListEntry,
} from "@/lib/db/repositories/shopping-list";
import { listStores } from "@/lib/db/repositories/stores";
import { syncReorderSuggestionsForStore } from "@/lib/reorder";
import {
  groupRunListByAisle,
  UNMAPPED_AISLE_ID,
  type RunListRow,
} from "@/lib/run-aisle-groups";
import { formatQuantity } from "@/lib/format-currency";
import { getSettings } from "@/lib/db/repositories/settings";
import type { ShoppingListEntry, Store } from "@/lib/db/types";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { Screen } from "@/components/ui/screen";

const STORAGE_KEY = "grocery-run-selected-store";

export function RunScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [groups, setGroups] = useState<ReturnType<typeof groupRunListByAisle>>([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("PHP");

  const loadList = useCallback(async (activeStoreId: string) => {
    await syncReorderSuggestionsForStore(activeStoreId);
    const [list, aisles, placements] = await Promise.all([
      listShoppingListForStore(activeStoreId),
      listAislesForStore(activeStoreId),
      listItemAislesForStore(activeStoreId),
    ]);
    const placementByItem = new Map(placements.map((p) => [p.itemId, p.aisleId]));
    const rows: RunListRow[] = [];
    for (const entry of list) {
      const item = await getItem(entry.itemId);
      if (!item) continue;
      rows.push({
        entry,
        item,
        aisleId: placementByItem.get(item.id) ?? UNMAPPED_AISLE_ID,
      });
    }
    setGroups(groupRunListByAisle(rows, aisles));
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      const [list, settings] = await Promise.all([listStores(), getSettings()]);
      setCurrency(settings.currency);
      setStores(list);
      if (list.length === 0) {
        setStoreId(null);
        setLoading(false);
        return;
      }
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const pick =
        saved && list.some((s) => s.id === saved) ? saved : list[0].id;
      setStoreId(pick);
      await loadList(pick);
      setLoading(false);
    })();
  }, [loadList]);

  useEffect(() => {
    if (!storeId) return;
    void AsyncStorage.setItem(STORAGE_KEY, storeId);
    void loadList(storeId);
  }, [storeId, loadList]);

  async function toggleChecked(entry: ShoppingListEntry, checked: boolean) {
    await updateShoppingListEntry(entry.id, { checked });
    if (storeId) void loadList(storeId);
  }

  if (loading) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.tint} />
      </Screen>
    );
  }

  if (stores.length === 0) {
    return (
      <Screen style={styles.pad}>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Add a store first</Text>
        <Text style={[styles.emptyBody, { color: colors.muted }]}>
          Head to Settings → Stores & aisles so Run can sort your list by aisle.
        </Text>
      </Screen>
    );
  }

  const activeStore = stores.find((s) => s.id === storeId);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={[styles.label, { color: colors.text }]}>Store for this trip</Text>
        <View style={styles.storeRow}>
          {stores.map((store) => (
            <Pressable
              key={store.id}
              onPress={() => setStoreId(store.id)}
              style={[
                styles.storeChip,
                {
                  borderColor: colors.border,
                  backgroundColor:
                    store.id === storeId ? colors.tint : colors.card,
                },
              ]}
            >
              <Text
                style={{
                  color: store.id === storeId ? "#fff" : colors.text,
                  fontFamily: "Poppins_500Medium",
                }}
              >
                {store.name}
              </Text>
            </Pressable>
          ))}
        </View>

        {groups.length === 0 ? (
          <Text style={[styles.emptyBody, { color: colors.muted }]}>
            Nothing on the list yet for {activeStore?.name ?? "this store"}. Restock
            pantry items or lower reorder levels to see suggestions here.
          </Text>
        ) : (
          groups.map((group) => (
            <View key={group.aisleId} style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.muted }]}>
                {group.label}
              </Text>
              {group.rows.map(({ entry, item }) => (
                <Pressable
                  key={entry.id}
                  onPress={() => void toggleChecked(entry, !entry.checked)}
                  style={[styles.row, { borderColor: colors.border, backgroundColor: colors.card }]}
                >
                  <Text style={{ color: colors.tint, fontSize: 18 }}>
                    {entry.checked ? "✓" : "○"}
                  </Text>
                  <View style={styles.rowBody}>
                    <Text
                      style={[
                        styles.itemName,
                        {
                          color: colors.text,
                          textDecorationLine: entry.checked ? "line-through" : "none",
                        },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 13 }}>
                      Buy {formatQuantity(entry.quantity, item.unit)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      void removeShoppingListEntry(entry.id).then(() =>
                        storeId ? loadList(storeId) : undefined,
                      );
                    }}
                  >
                    <Text style={{ color: colors.muted }}>Remove</Text>
                  </Pressable>
                </Pressable>
              ))}
            </View>
          ))
        )}
        <Text style={[styles.footerNote, { color: colors.muted }]}>
          Prices shown in {currency} when you record purchases.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 32, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: "Poppins_600SemiBold", fontSize: 15 },
  storeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  storeChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: "center",
  },
  section: { gap: 8, marginTop: 8 },
  sectionTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 52,
  },
  rowBody: { flex: 1 },
  itemName: { fontFamily: "Poppins_500Medium", fontSize: 16 },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 20 },
  emptyBody: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 22 },
  footerNote: { fontSize: 12, marginTop: 16 },
});