import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import type { ResortShapeDto } from "@snowstamp/application";
import { filterByName, resortCountLabel } from "../../src/presentation/catalog";
import { stampButton } from "../../src/presentation/stamps";
import { catalog } from "../../src/services";
import { ResortMap } from "../../src/ui/ResortMap";
import { Attribution, Empty, ErrorState, Loading } from "../../src/ui/States";
import { colors, shared } from "../../src/ui/theme";
import { useQuery } from "../../src/ui/useQuery";
import { useStamps } from "../../src/ui/useStamps";

export default function CountryResortsScreen() {
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  const { state, retry } = useQuery(() => catalog.countryMap(String(code)));
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const list = useRef<FlatList<ResortShapeDto>>(null);
  const { visited, pending, toggle } = useStamps();

  const resorts = useMemo(
    () => (state.status === "ready" ? filterByName(state.data.resorts, query) : []),
    [state, query],
  );
  const title = name ?? String(code).toUpperCase();

  const selectFromMap = (key: string) => {
    setSelectedKey(key);
    const index = resorts.findIndex((r) => r.key === key);
    if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: 0.5 });
  };

  return (
    <View style={shared.screen}>
      <Stack.Screen options={{ title }} />
      {state.status === "loading" && <Loading />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={retry} />}
      {state.status === "ready" && (
        <>
          <View style={{ height: "45%" }}>
            <ResortMap map={state.data} selectedKey={selectedKey} visited={visited} onSelect={selectFromMap} />
          </View>
          <TextInput
            style={shared.search}
            value={query}
            onChangeText={setQuery}
            placeholder={`Buscar en ${resortCountLabel(state.data.resorts.length)}`}
            placeholderTextColor={colors.muted}
            accessibilityLabel="Buscar estación"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          <FlatList
            ref={list}
            data={[...resorts]}
            keyExtractor={(item) => item.key}
            extraData={[selectedKey, visited, pending]}
            renderItem={({ item }) => {
              const isVisited = visited.has(item.key);
              const stamp = stampButton(item.name, isVisited);
              const saving = pending.has(item.key);
              return (
                <View style={[shared.row, item.key === selectedKey && { backgroundColor: colors.tint }]}>
                  <Pressable
                    style={shared.rowMain}
                    onPress={() => setSelectedKey(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.key === selectedKey }}
                    accessibilityHint="Muestra la estación en el mapa"
                  >
                    <Text style={shared.rowTitle}>{item.name}</Text>
                  </Pressable>
                  <Pressable
                    style={[shared.stamp, isVisited && shared.stampOn, saving && shared.buttonDisabled]}
                    onPress={() => toggle(item.key)}
                    disabled={saving}
                    hitSlop={6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isVisited, busy: saving }}
                    accessibilityLabel={stamp.accessibilityLabel}
                  >
                    <Text style={[shared.stampText, isVisited && shared.stampTextOn]}>{stamp.label}</Text>
                  </Pressable>
                </View>
              );
            }}
            onScrollToIndexFailed={({ index }) =>
              list.current?.scrollToOffset({ offset: index * MIN_ROW_HEIGHT, animated: true })
            }
            ListEmptyComponent={
              <Empty
                message={
                  state.data.resorts.length === 0
                    ? `Aún no hay estaciones en ${title}.`
                    : `Ninguna estación coincide con "${query}".`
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

/** Rows are at least this tall (see `shared.row`); used to estimate a scroll position. */
const MIN_ROW_HEIGHT = 48;
