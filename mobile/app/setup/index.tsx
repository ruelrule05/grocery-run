import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { completeOnboarding } from "@/lib/db/repositories/settings";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { Screen, ScreenHeader } from "@/components/ui/screen";

export default function SetupScreen() {
  const router = useRouter();
  const scheme = useColorScheme() ?? "light";
  const colors = Colors[scheme];

  async function finish(skip: boolean) {
    await completeOnboarding();
    router.replace("/(tabs)/run");
    if (!skip) {
      // Receipt OCR on native will hook into the camera here in a future pass.
    }
  }

  return (
    <Screen>
      <ScreenHeader
        title="Welcome to Grocery Run"
        description="Optional receipt setup seeds your pantry. You can skip and add items manually anytime."
      />
      <View style={styles.body}>
        <Text style={[styles.copy, { color: colors.muted }]}>
          On-device receipt scanning for iOS and Android uses the camera and will
          land here next. For now, skip to explore Pantry, Run, Reports, and backup.
        </Text>
        <Pressable
          style={[styles.primary, { backgroundColor: colors.tint }]}
          onPress={() => void finish(false)}
        >
          <Text style={styles.primaryText}>Continue (manual setup)</Text>
        </Pressable>
        <Pressable
          style={[styles.secondary, { borderColor: colors.border }]}
          onPress={() => void finish(true)}
        >
          <Text style={[styles.secondaryText, { color: colors.text }]}>Skip for now</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  copy: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 22 },
  primary: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryText: { color: "#fff", fontFamily: "Poppins_600SemiBold", fontSize: 16 },
  secondary: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontFamily: "Poppins_500Medium", fontSize: 16 },
});