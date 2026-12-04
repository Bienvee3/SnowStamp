import { StyleSheet } from "react-native";

/** Brand colours, shared with the public web (docs/BRAND.md). */
export const colors = {
  blue: "#2699db",
  navy: "#0c467a",
  ink: "#0b2540",
  muted: "#4a6580",
  tint: "#eaf5fc",
  line: "#cfe3f1",
  background: "#ffffff",
  sea: "#d6e9f7",
  border: "#8fb8d8",
} as const;

export const shared = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  search: {
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    fontSize: 16,
    color: colors.ink,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 48,
  },
  rowTitle: { fontSize: 16, color: colors.ink, flexShrink: 1, paddingRight: 12 },
  rowDetail: { fontSize: 14, color: colors.muted },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.tint,
    color: colors.navy,
    fontWeight: "700",
    fontSize: 14,
  },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 },
  message: { fontSize: 16, color: colors.ink, textAlign: "center" },
  button: { backgroundColor: colors.blue, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  buttonText: { color: "#ffffff", fontWeight: "700", fontSize: 16 },
  hint: { fontSize: 14, color: colors.muted, textAlign: "center", paddingVertical: 8, paddingHorizontal: 16 },
  headerButton: { color: colors.blue, fontSize: 16, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 6 },
  attribution: { fontSize: 12, color: colors.muted, textAlign: "center", padding: 16 },
});
