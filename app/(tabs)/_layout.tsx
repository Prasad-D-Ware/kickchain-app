import { isAndroidDynamic, useBrandColors } from "@/theme/colors";
import { hapticImpact } from "@/utils/haptics";
import { Redirect, useSegments } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

export default function TabLayout() {
  const brandColors = useBrandColors();
  const segments = useSegments();
  const activeTab = (segments as string[])[1];
  const previousTab = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!activeTab || activeTab === previousTab.current) return;
    if (previousTab.current !== undefined) {
      void hapticImpact("light");
    }
    previousTab.current = activeTab;
  }, [activeTab]);

  if (Platform.OS === "web") {
    return <Redirect href="/" />;
  }

  const tintColor = Platform.select({
    ios: brandColors.accent,
    android: isAndroidDynamic ? undefined : brandColors.accent,
  });

  const isHidden = segments.some((segment) =>
    ["loading", "result"].includes(segment),
  );

  return (
    <NativeTabs
      disableTransparentOnScrollEdge
      tintColor={tintColor}
      minimizeBehavior="onScrollDown"
      hidden={isHidden}
    >
      <NativeTabs.Trigger name="matches">
        <NativeTabs.Trigger.Label>Matches</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="soccerball" md="sports_soccer" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="collection">
        <NativeTabs.Trigger.Label>Collection</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.stack.fill" md="style" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="leaderboard">
        <NativeTabs.Trigger.Label>Leaders</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="trophy.fill" md="emoji_events" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
