import { SettingsScreen } from "@/components/screens/settings-screen";
import { ScreenHeader } from "@/components/ui/screen";
import { View } from "react-native";

export default function SettingsTab() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        title="Settings"
        description="Stores, aisles, currency (PHP default), and backup."
      />
      <SettingsScreen />
    </View>
  );
}