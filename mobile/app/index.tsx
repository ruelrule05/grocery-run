import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";
import { useLocalData } from "@/contexts/local-data-context";
import { isOnboardingComplete } from "@/lib/db/repositories/settings";
import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";

export default function Index() {
  const router = useRouter();
  const data = useLocalData();
  const scheme = useColorScheme() ?? "light";

  useEffect(() => {
    if (data.status !== "ready") return;
    void isOnboardingComplete().then((done) => {
      router.replace(done ? "/(tabs)/run" : "/setup");
    });
  }, [data.status, router]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors[scheme].background,
      }}
    >
      <ActivityIndicator color={Colors[scheme].tint} />
    </View>
  );
}