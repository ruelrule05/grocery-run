import type { ReactNode } from "react";
import { BottomTabBar } from "@/components/bottom-tab-bar";

export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">{children}</div>
      <BottomTabBar />
    </div>
  );
}