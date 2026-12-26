import type { ReactNode } from "react";
import { OnboardingRedirectIfDone } from "@/components/setup/onboarding-redirect-if-done";

export default function SetupLayout({ children }: { children: ReactNode }) {
  return <OnboardingRedirectIfDone>{children}</OnboardingRedirectIfDone>;
}