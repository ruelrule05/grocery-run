import { ReportsScreen } from "@/components/screens/reports-screen";
import { ScreenHeader } from "@/components/ui/screen";
import { View } from "react-native";

export default function ReportsTab() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Reports" description="Fast movers, expensive items, and price changes." />
      <ReportsScreen />
    </View>
  );
}