import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  createItem,
  listItems,
  searchItemsByName,
} from "@/lib/db/repositories/items";
import { getLatestPriceForItem } from "@/lib/db/repositories/prices";
import { getSettings } from "@/lib/db/repositories/settings";
import type { Item } from "@/lib/db/types";
import { formatMoney, formatQuantity } from "@/lib/format-currency";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { Screen } from "@/components/ui/screen";

export function PantryScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [prices, setPrices] = useState<Map<string, number>>(new Map());
  const [currency, setCurrency] = useState("PHP");
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");

  const refresh = useCallback(async (q: string) => {
    const list = q.trim() ? await searchItemsByName(q) : await listItems();
    setItems(list);
    const map = new Map<string, number>();
    for (const item of list) {
      const latest = await getLatestPriceForItem(item.id);
      if (latest) map.set(item.id, latest.unitPrice);
    }
    setPrices(map);
  }, []);

  useEffect(() => {
    void (async () => {
      const settings = await getSettings();
      setCurrency(settings.currency);
      await refresh("");
      setLoading(false);
    })();
  }, [refresh]);

  useEffect(() => {
    const t = setTimeout(() => void refresh(query), 200);
    return () => clearTimeout(t);
  }, [query, refresh]);

  async function addItem() {
    const name = newName.trim();
    if (!name) return;
    await createItem({
      name,
      unit: "pcs",
      usualQuantity: 1,
      reorderLevel: 0,
      pantryQuantity: 0,
    });
    setNewName("");
    await refresh(query);
  }

  if (loading) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.tint} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.flex}>
      <View style={styles.pad}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search pantry"
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            { borderColor: colors.border, color: colors.text, backgroundColor: colors.card },
          ]}
        />
        <View style={styles.addRow}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="New item name"
            placeholderTextColor={colors.muted}
            style={[
              styles.input,
              { flex: 1, borderColor: colors.border, color: colors.text, backgroundColor: colors.card },
            ]}
          />
          <Pressable
            onPress={() => void addItem()}
            style={[styles.addBtn, { backgroundColor: colors.tint }]}
          >
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.muted }]}>
            Your shelf is empty. Add what you keep at home so Run knows what to restock.
          </Text>
        }
        renderItem={({ item }) => {
          const needs = item.pantryQuantity <= item.reorderLevel;
          const price = prices.get(item.id);
          return (
            <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
              <Text style={{ color: colors.muted }}>
                On hand {formatQuantity(item.pantryQuantity, item.unit)}
                {needs ? " · Reorder" : ""}
              </Text>
              {price != null ? (
                <Text style={{ color: colors.text, marginTop: 4 }}>
                  Last {formatMoney(price, currency)} / {item.unit}
                </Text>
              ) : null}
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 10 },
  listPad: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Poppins_400Regular",
    fontSize: 16,
    minHeight: 48,
  },
  addRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  addBtn: {
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: 12,
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontFamily: "Poppins_600SemiBold" },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  itemName: { fontFamily: "Poppins_600SemiBold", fontSize: 17 },
  empty: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 22 },
});