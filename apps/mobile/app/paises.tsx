import { useMemo, useState } from "react";
import { Pressable, SectionList, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { filterByName, groupByContinent, resortCountLabel } from "../src/presentation/catalog";
import { catalog } from "../src/services";
import { Attribution, Empty, ErrorState, Loading } from "../src/ui/States";
import { colors, shared } from "../src/ui/theme";
import { useQuery } from "../src/ui/useQuery";

/** All countries with resorts as a searchable list, for those who prefer it to the map. */
export default function CountriesScreen() {
  const { state, retry } = useQuery(() => catalog.listCountries());
  const [query, setQuery] = useState("");

  const sections = useMemo(
    () => (state.status === "ready" ? groupByContinent(filterByName(state.data, query)) : []),
    [state, query],
  );

  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;

  return (
    <View style={shared.screen}>
      <TextInput
        style={shared.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar país"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Buscar país"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
      <SectionList
        sections={sections.map((s) => ({ title: s.title, data: [...s.data] }))}
        keyExtractor={(item) => item.code}
        renderSectionHeader={({ section }) => <Text style={shared.sectionHeader}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [shared.row, pressed && { backgroundColor: colors.tint }]}
            onPress={() => router.push({ pathname: "/pais/[code]", params: { code: item.code, name: item.name } })}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${resortCountLabel(item.resortCount)}`}
          >
            <Text style={shared.rowTitle}>{item.name}</Text>
            <Text style={shared.rowDetail}>{resortCountLabel(item.resortCount)}</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Empty message={`Ningún país coincide con "${query}".`} />}
        ListFooterComponent={<Attribution />}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}
