import { StyleSheet, Text, View, type ViewProps } from "react-native";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";

export function ScreenHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];
  return (
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>
      ) : null}
    </View>
  );
}

export function Screen({ children, style, ...props }: ViewProps) {
  const scheme = useColorScheme() ?? "light";
  return (
    <View
      style={[styles.screen, { backgroundColor: Colors[scheme].background }, style]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 26, fontFamily: "Poppins_600SemiBold" },
  description: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Poppins_400Regular",
  },
});