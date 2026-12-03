import { useMemo, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { filterByName, resortCountLabel } from "../../src/presentation/catalog";
import { catalog } from "../../src/services";
import { Attribution, Empty, ErrorState, Loading } from "../../src/ui/States";
import { colors, shared } from "../../src/ui/theme";
import { useQuery } from "../../src/ui/useQuery";

export default function CountryResortsScreen() {
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  const { state, retry } = useQuery(() => catalog.listResorts(String(code)));
  const [query, setQuery] = useState("");

  const resorts = useMemo(() => (state.status === "ready" ? filterByName(state.data, query) : []), [state, query]);
  const title = name ?? String(code).toUpperCase();

  return (
    <View style={shared.screen}>
      <Stack.Screen options={{ title }} />
      {state.status === "loading" && <Loading />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={retry} />}
      {state.status === "ready" && (
        <>
          <TextInput
            style={shared.search}
            value={query}
            onChangeText={setQuery}
            placeholder={`Buscar en ${resortCountLabel(state.data.length)}`}
            placeholderTextColor={colors.muted}
            accessibilityLabel="Buscar estación"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          <FlatList
            data={[...resorts]}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <View style={shared.row}>
                <Text style={shared.rowTitle}>{item.name}</Text>
              </View>
            )}
            ListEmptyComponent={
              <Empty
                message={
                  state.data.length === 0 ? `Aún no hay estaciones en ${title}.` : `Ninguna estación coincide con "${query}".`
                }
              />
            }
            ListFooterComponent={<Attribution />}
            keyboardShouldPersistTaps="handled"
          />
        </>
      )}
    </View>
  );
}
