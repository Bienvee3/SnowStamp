import { Pressable, Text } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors, shared } from "../src/ui/theme";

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
        <Stack.Screen
          name="index"
          options={{
            title: "SnowStamp",
            headerRight: () => (
              <Pressable
                onPress={() => router.push("/paises")}
                accessibilityRole="button"
                accessibilityLabel="Ver la lista de países"
                hitSlop={8}
              >
                <Text style={shared.headerButton}>Lista</Text>
              </Pressable>
            ),
          }}
        />
        <Stack.Screen name="paises" options={{ title: "Países" }} />
        <Stack.Screen name="pais/[code]" options={{ title: "Estaciones" }} />
      </Stack>
    </>
  );
}
