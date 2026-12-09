import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "../src/presentation/errors";
import { accounts } from "../src/services";
import { colors, shared } from "../src/ui/theme";

type Step = "email" | "code";

/** Sign in with an emailed code. Signing in with a new address creates the account. */
export default function SignInScreen() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await accounts.sendCode(email);
      setCode("");
      setStep("code");
    });

  const verify = () =>
    run(async () => {
      await accounts.verifyCode(email, code);
      router.back();
    });

  return (
    <KeyboardAvoidingView style={shared.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={shared.form} keyboardShouldPersistTaps="handled">
        {step === "email" ? (
          <>
            <Text style={shared.help}>
              Entra con tu correo para guardar las estaciones en las que has estado. Te enviaremos un código; no hace
              falta contraseña.
            </Text>
            <Text style={shared.label} nativeID="email-label">
              Correo electrónico
            </Text>
            <TextInput
              style={shared.input}
              value={email}
              onChangeText={setEmail}
              accessibilityLabelledBy="email-label"
              placeholder="nombre@correo.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={sendCode}
              editable={!busy}
            />
            {error !== null && (
              <Text style={shared.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}
            <PrimaryButton label="Enviar código" busy={busy} onPress={sendCode} />
          </>
        ) : (
          <>
            <Text style={shared.help}>Te hemos enviado un código a {email.trim()}. Puede tardar un minuto en llegar.</Text>
            <Text style={shared.label} nativeID="code-label">
              Código del correo
            </Text>
            <TextInput
              style={shared.input}
              value={code}
              onChangeText={setCode}
              accessibilityLabelledBy="code-label"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={12}
              returnKeyType="done"
              onSubmitEditing={verify}
              editable={!busy}
              autoFocus
            />
            {error !== null && (
              <Text style={shared.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}
            <PrimaryButton label="Entrar" busy={busy} onPress={verify} />
            <View>
              <Pressable style={shared.linkButton} onPress={sendCode} disabled={busy} accessibilityRole="button">
                <Text style={shared.linkText}>Reenviar el código</Text>
              </Pressable>
              <Pressable
                style={shared.linkButton}
                onPress={() => {
                  setError(null);
                  setStep("email");
                }}
                disabled={busy}
                accessibilityRole="button"
              >
                <Text style={shared.linkText}>Usar otro correo</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PrimaryButton({ label, busy, onPress }: { readonly label: string; readonly busy: boolean; readonly onPress: () => void }) {
  return (
    <Pressable
      style={[shared.button, { alignItems: "center" }, busy && shared.buttonDisabled]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: busy, busy }}
    >
      <Text style={shared.buttonText}>{busy ? "Un momento…" : label}</Text>
    </Pressable>
  );
}
