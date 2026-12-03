import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { colors, shared } from "./theme";

export function Loading() {
  return (
    <View style={shared.centered}>
      <ActivityIndicator size="large" color={colors.blue} accessibilityLabel="Cargando" />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { readonly message: string; readonly onRetry: () => void }) {
  return (
    <View style={shared.centered}>
      <Text style={shared.message}>{message}</Text>
      <Pressable style={shared.button} onPress={onRetry} accessibilityRole="button">
        <Text style={shared.buttonText}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

export function Empty({ message }: { readonly message: string }) {
  return (
    <View style={shared.centered}>
      <Text style={shared.message}>{message}</Text>
    </View>
  );
}

/** OpenStreetMap attribution, required by the ODbL wherever resort data is shown. */
export function Attribution() {
  return <Text style={shared.attribution}>Datos de estaciones © colaboradores de OpenStreetMap (ODbL)</Text>;
}
