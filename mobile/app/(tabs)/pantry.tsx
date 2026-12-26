import { PantryScreen } from "@/components/screens/pantry-screen";
import { ScreenHeader } from "@/components/ui/screen";
import { View } from "react-native";

export default function PantryTab() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Pantry" description="What you keep at home and what needs restocking." />
      <PantryScreen />
    </View>
  );
}