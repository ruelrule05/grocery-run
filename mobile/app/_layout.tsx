import { useEffect } from "react";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "@/components/useColorScheme";
import { LocalDataProvider, useLocalData } from "@/contexts/local-data-context";
import { isOnboardingComplete } from "@/lib/db/repositories/settings";
import Colors from "@/constants/Colors";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

function NavThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme() ?? "light";
  const palette = Colors[scheme];
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.tint,
      background: palette.background,
      card: palette.card,
      text: palette.text,
      border: palette.border,
    },
  };
  return <ThemeProvider value={theme}>{children}</ThemeProvider>;
}

function OnboardingGate({ children }: { children: React.ReactNode }) {
  const data = useLocalData();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (data.status !== "ready") return;
    void isOnboardingComplete().then((done) => {
      const inSetup = segments[0] === "setup";
      if (!done && !inSetup) {
        router.replace("/setup");
      } else if (done && inSetup) {
        router.replace("/(tabs)/run");
      }
    });
  }, [data.status, router, segments]);

  return children;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (loaded || error) {
      void SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <LocalDataProvider>
      <NavThemeProvider>
        <OnboardingGate>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="setup" options={{ headerShown: false }} />
            <Stack.Screen name="index" options={{ headerShown: false }} />
          </Stack>
        </OnboardingGate>
        <StatusBar style="auto" />
      </NavThemeProvider>
    </LocalDataProvider>
  );
}