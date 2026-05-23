import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { validateTmdbToken } from "../api/API";
import { useAppContext } from "../context/AppContext";
import { palette, spacing } from "../theme";

export function TokenScreen({ route, navigation }) {
  const { setToken, token } = useAppContext();
  const [draft, setDraft] = useState(token);
  const [saving, setSaving] = useState(false);
  const editMode = route?.params?.editMode;

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      Alert.alert("TMDB token required", "Paste your TMDB read access token.");
      return;
    }

    try {
      setSaving(true);
      await validateTmdbToken(trimmed);
      await setToken(trimmed);
      if (editMode) navigation.goBack();
    } catch (error) {
      Alert.alert(
        "Could not validate token",
        error.message || "Double-check the access token and try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <LinearGradient
      colors={["#180204", "#070707", "#070707"]}
      style={styles.screen}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.heroCard}>
            <Text style={styles.brand}>AEROSTREAM</Text>
            <Text style={styles.title}>Bring your TMDB token and start streaming.</Text>
            <Text style={styles.subtitle}>
              This app uses TMDB for discovery artwork and metadata, then opens the
              media sources defined in your `API.js`.
            </Text>
          </View>

          <View style={styles.panel}>
            <Text style={styles.label}>TMDB Read Access Token</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Paste your TMDB v4 read access token"
              placeholderTextColor="#73736f"
              multiline
              style={styles.input}
            />
            <Text style={styles.helper}>
              Use the long bearer token from your TMDB account settings. You can
              change it later from the home screen.
            </Text>

            <Pressable onPress={handleSave} style={styles.button} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={palette.text} />
              ) : (
                <Text style={styles.buttonText}>Enter AeroStream</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.page,
    paddingVertical: 28,
  },
  heroCard: {
    marginBottom: 22,
  },
  brand: {
    color: palette.accent,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 5,
    marginBottom: 14,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  title: {
    color: palette.text,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "900",
    marginBottom: 12,
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 22,
    padding: 18,
  },
  label: {
    color: palette.text,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 10,
  },
  input: {
    minHeight: 144,
    borderRadius: 18,
    backgroundColor: "#101010",
    borderWidth: 1,
    borderColor: palette.border,
    color: palette.text,
    fontSize: 15,
    padding: 14,
    textAlignVertical: "top",
  },
  helper: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  button: {
    marginTop: 18,
    backgroundColor: palette.accent,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  buttonText: {
    color: palette.text,
    fontWeight: "900",
    fontSize: 15,
  },
});

