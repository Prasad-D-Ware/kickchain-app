import "@/solanaLib/polyfills";
import { BORDER_RADIUS, DURATION } from "@/constants/designTokens";
import { AuthProvider } from "@/context/AuthContext";
import { AccentColorProvider } from "@/hooks/useAccentColor";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useLazyFonts } from "@/hooks/useLazyFonts";
import "@/i18n/i18next";
import { getNavigationTheme, getSystemColor, useBrandColors } from "@/theme/colors";
import { ThemeProvider } from "expo-router/react-navigation";
import { hapticSelection } from "@/utils/haptics";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { PressablesConfig } from "pressto";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from "react-native-reanimated";
import { Toaster } from "sonner-native";

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

SplashScreen.setOptions({
  duration: DURATION.SPLASH,
  fade: true,
});
SplashScreen.preventAutoHideAsync();

function AppContent() {
  const colorScheme = useColorScheme();
  const { fontsLoaded: loaded } = useLazyFonts();
  const brandColors = useBrandColors();

  const dark = colorScheme === "dark";
  const navigationTheme = getNavigationTheme(dark, brandColors.accent);

  const onLayoutRootView = async () => {
    if (loaded) {
      await SplashScreen.hideAsync();
    }
  };

  if (!loaded) {
    return null;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: navigationTheme.colors.background,
      }}
      onLayout={onLayoutRootView}
    >
      <ThemeProvider value={navigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <Toaster
          style={{
            backgroundColor: getSystemColor("secondaryBackground") as string,
            borderRadius: BORDER_RADIUS.MD,
          }}
        />
        <StatusBar style={dark ? "light" : "dark"} />
      </ThemeProvider>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <PressablesConfig
          globalHandlers={{
            onPress: () => {
              void hapticSelection();
            },
          }}
          config={{ minScale: 0.97 }}
        >
          <AuthProvider>
            <AccentColorProvider>
              <AppContent />
            </AccentColorProvider>
          </AuthProvider>
        </PressablesConfig>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
