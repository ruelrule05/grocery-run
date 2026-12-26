import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import * as reports from "@/lib/db/repositories/reports";
import { getItem } from "@/lib/db/repositories/items";
import { listStores } from "@/lib/db/repositories/stores";
import { getSettings } from "@/lib/db/repositories/settings";
import { formatMoney } from "@/lib/format-currency";
import { priceChangeLabel } from "@/lib/pricing/price-change";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { Screen } from "@/components/ui/screen";

export function ReportsScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("PHP");
  const [fast, setFast] = useState<reports.FastMovingRow[]>([]);
  const [expensive, setExpensive] = useState<reports.ExpensiveItemRow[]>([]);
  const [changes, setChanges] = useState<reports.RecentPriceChangeRow[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [storeNames, setStoreNames] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    void (async () => {
      const [settings, stores, fastRows, expRows, changeRows] = await Promise.all([
        getSettings(),
        listStores(),
        reports.listFastMovingItems(8),
        reports.listMostExpensiveItems(8),
        reports.listRecentPriceChanges(8),
      ]);
      setCurrency(settings.currency);
      setFast(fastRows);
      setExpensive(expRows);
      setChanges(changeRows);
      setStoreNames(new Map(stores.map((s) => [s.id, s.name])));
      const ids = new Set<string>();
      for (const r of [...fastRows, ...expRows, ...changeRows]) ids.add(r.itemId);
      const map = new Map<string, string>();
      for (const id of ids) {
        const item = await getItem(id);
        if (item) map.set(id, item.name);
      }
      setNames(map);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.tint} />
      </Screen>
    );
  }

  function Section({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) {
    return (
      <View style={[styles.section, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
        {children}
      </View>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.pad}>
        <Section title="Fast-moving items">
          {fast.length === 0 ? (
            <Text style={{ color: colors.muted }}>No purchase history in the last 90 days yet.</Text>
          ) : (
            fast.map((row) => (
              <Text key={row.itemId} style={{ color: colors.text, marginBottom: 6 }}>
                {names.get(row.itemId) ?? "Item"} · {row.purchaseCount} buys
              </Text>
            ))
          )}
        </Section>
        <Section title="Most expensive items">
          {expensive.length === 0 ? (
            <Text style={{ color: colors.muted }}>Record prices on a Run to see standouts here.</Text>
          ) : (
            expensive.map((row) => (
              <Text key={`${row.itemId}-${row.storeId}`} style={{ color: colors.text, marginBottom: 6 }}>
                {names.get(row.itemId) ?? "Item"} ·{" "}
                {formatMoney(row.unitPrice, currency)} at{" "}
                {storeNames.get(row.storeId) ?? "Store"}
              </Text>
            ))
          )}
        </Section>
        <Section title="Recent price changes">
          {changes.length === 0 ? (
            <Text style={{ color: colors.muted }}>No increases or decreases recorded yet.</Text>
          ) : (
            changes.map((row) => (
              <Text
                key={`${row.itemId}-${row.storeId}-${row.recordedAt}`}
                style={{ color: colors.text, marginBottom: 6 }}
              >
                {priceChangeLabel(row.direction)} · {names.get(row.itemId) ?? "Item"} ·{" "}
                {formatMoney(row.previousUnitPrice, currency)} →{" "}
                {formatMoney(row.currentUnitPrice, currency)}
              </Text>
            ))
          )}
        </Section>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 14, paddingBottom: 32 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  section: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 16, marginBottom: 4 },
});