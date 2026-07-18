import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export type HapticImpactStyle =
  | "light"
  | "medium"
  | "heavy"
  | "rigid"
  | "soft";

const IMPACT_STYLE_MAP: Record<
  HapticImpactStyle,
  Haptics.ImpactFeedbackStyle
> = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
  rigid: Haptics.ImpactFeedbackStyle.Rigid,
  soft: Haptics.ImpactFeedbackStyle.Soft,
};

function isHapticsSupported() {
  return Platform.OS === "ios" || Platform.OS === "android";
}

export async function hapticSelection() {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Simulator or unavailable hardware
  }
}

export async function hapticImpact(style: HapticImpactStyle = "light") {
  if (!isHapticsSupported()) return;
  try {
    await Haptics.impactAsync(IMPACT_STYLE_MAP[style]);
  } catch {
    // Simulator or unavailable hardware
  }
}

export async function hapticNotification(
  type: "success" | "warning" | "error" = "success",
) {
  if (!isHapticsSupported()) return;
  try {
    const typeMap = {
      success: Haptics.NotificationFeedbackType.Success,
      warning: Haptics.NotificationFeedbackType.Warning,
      error: Haptics.NotificationFeedbackType.Error,
    };
    await Haptics.notificationAsync(typeMap[type]);
  } catch {
    // Simulator or unavailable hardware
  }
}

export function withHaptic(onPress: () => void): () => void {
  return () => {
    void hapticSelection();
    onPress();
  };
}
