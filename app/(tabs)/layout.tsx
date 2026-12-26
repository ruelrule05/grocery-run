import type { ReactNode } from "react";
import { BottomTabBar } from "@/components/bottom-tab-bar";
import { OnboardingGuard } from "@/components/onboarding-guard";

export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
        <OnboardingGuard>{children}</OnboardingGuard>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-lg">
        <BottomTabBar />
      </div>
    </div>
  );
}