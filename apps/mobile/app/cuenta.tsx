import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "../src/presentation/errors";
import { accounts } from "../src/services";
import { useSession } from "../src/ui/session";
import { shared } from "../src/ui/theme";

/** The signed-in account: who it is and how to sign out. */
export default function AccountScreen() {
  const { account } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await accounts.signOut();
      router.back();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[shared.screen, shared.form]}>
      <Text style={shared.label}>Has entrado como</Text>
      <Text style={shared.message}>{account?.email ?? "nadie"}</Text>
      {error !== null && <Text style={shared.error}>{error}</Text>}
      {account !== null && (
        <Pressable
          style={[shared.button, { alignItems: "center" }, busy && shared.buttonDisabled]}
          onPress={signOut}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={shared.buttonText}>Cerrar sesión</Text>
        </Pressable>
      )}
      <Text style={shared.help}>Tus estaciones visitadas siguen guardadas y vuelven al entrar de nuevo.</Text>
    </View>
  );
}
