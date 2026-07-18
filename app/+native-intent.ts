/**
 * Handles incoming system paths (deep links, share intents).
 * https://docs.expo.dev/router/advanced/native-intent/
 */
export async function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    const url = new URL(path);
    if (url.hostname === "expo-sharing") {
      return "/(tabs)/collection";
    }
    return path;
  } catch {
    return "/";
  }
}
