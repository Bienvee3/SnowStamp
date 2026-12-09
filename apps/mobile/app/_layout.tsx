import { Pressable, Text, View } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "../src/ui/session";
import { colors, shared } from "../src/ui/theme";

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.navy,
          headerTitleStyle: { fontWeight: "700" },
          headerBackTitle: "Atrás",
        }}
      >
        <Stack.Screen name="index" options={{ title: "SnowStamp", headerRight: () => <HomeHeaderButtons /> }} />
        <Stack.Screen name="paises" options={{ title: "Países" }} />
        <Stack.Screen name="pais/[code]" options={{ title: "Estaciones" }} />
        <Stack.Screen name="entrar" options={{ title: "Entrar", presentation: "modal" }} />
        <Stack.Screen name="cuenta" options={{ title: "Tu cuenta" }} />
      </Stack>
    </SessionProvider>
  );
}

function HomeHeaderButtons() {
  const { ready, account } = useSession();
  return (
    <View style={shared.headerButtons}>
      <HeaderButton label="Lista" a11y="Ver la lista de países" onPress={() => router.push("/paises")} />
      {ready &&
        (account === null ? (
          <HeaderButton label="Entrar" a11y="Entrar con tu correo" onPress={() => router.push("/entrar")} />
        ) : (
          <HeaderButton label="Cuenta" a11y="Ver tu cuenta" onPress={() => router.push("/cuenta")} />
        ))}
    </View>
  );
}

function HeaderButton({ label, a11y, onPress }: { readonly label: string; readonly a11y: string; readonly onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={8}>
      <Text style={shared.headerButton}>{label}</Text>
    </Pressable>
  );
}
