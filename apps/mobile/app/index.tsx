import { Text, View } from "react-native";
import { router } from "expo-router";
import { catalog } from "../src/services";
import { ErrorState, Loading } from "../src/ui/States";
import { WorldMap } from "../src/ui/WorldMap";
import { shared } from "../src/ui/theme";
import { useQuery } from "../src/ui/useQuery";

/** Home: the world map. Tapping a tinted country opens its resorts. */
export default function WorldScreen() {
  const { state, retry } = useQuery(() => catalog.listCountries());

  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;

  const openCountry = (code: string) => {
    const country = state.data.find((c) => c.code === code);
    router.push({ pathname: "/pais/[code]", params: { code, name: country?.name ?? code.toUpperCase() } });
  };

  return (
    <View style={shared.screen}>
      <Text style={shared.hint}>Toca un país marcado para ver sus estaciones</Text>
      <WorldMap countries={state.data} onSelect={openCountry} />
    </View>
  );
}
