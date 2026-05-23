import { Pressable, StyleSheet, Text } from "react-native";

import { palette } from "../theme";

export function SourcePill({ active, label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, active ? styles.pillActive : styles.pillIdle]}
    >
      <Text style={[styles.text, active ? styles.textActive : styles.textIdle]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 10,
    borderWidth: 1,
  },
  pillActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  pillIdle: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderColor: "rgba(255,255,255,0.12)",
  },
  text: {
    fontWeight: "800",
    fontSize: 12,
  },
  textActive: {
    color: palette.text,
  },
  textIdle: {
    color: palette.textMuted,
  },
});

