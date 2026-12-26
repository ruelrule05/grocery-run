import { RunScreen } from "@/components/screens/run-screen";
import { ScreenHeader } from "@/components/ui/screen";
import { View } from "react-native";

export default function RunTab() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        title="Run"
        description="Pick a store and walk the aisles in order."
      />
      <RunScreen />
    </View>
  );
}