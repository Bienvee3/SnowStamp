import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../src/ui/theme";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.navy,
          headerTitleStyle: { fontWeight: "700" },
          headerBackTitle: "Atrás",
        }}
      >
        <Stack.Screen name="index" options={{ title: "SnowStamp" }} />
        <Stack.Screen name="pais/[code]" options={{ title: "Estaciones" }} />
      </Stack>
    </>
  );
}
