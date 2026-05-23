import { ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { imgUrl } from "../api/API";
import { palette, spacing } from "../theme";

export function HeroBanner({ item, onPlay, onDetails }) {
  if (!item) return null;

  return (
    <ImageBackground
      source={{ uri: imgUrl(item.backdropPath || item.posterPath, "w780") }}
      style={styles.banner}
      imageStyle={styles.image}
    >
      <LinearGradient
        colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.75)", "#070707"]}
        style={styles.overlay}
      >
        <View style={styles.copyWrap}>
          <Text style={styles.kicker}>AEROSTREAM FEATURE</Text>
          <Text style={styles.title}>{item.title}</Text>
          <Text numberOfLines={3} style={styles.overview}>
            {item.overview || "Press play to jump straight into the stream."}
          </Text>
          <View style={styles.actions}>
            <Pressable onPress={onPlay} style={[styles.button, styles.playButton]}>
              <Text style={styles.playText}>Play</Text>
            </Pressable>
            <Pressable
              onPress={onDetails}
              style={[styles.button, styles.secondaryButton]}
            >
              <Text style={styles.secondaryText}>More Info</Text>
            </Pressable>
          </View>
        </View>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  banner: {
    height: 520,
    justifyContent: "flex-end",
  },
  image: {
    opacity: 0.95,
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: spacing.page,
    paddingBottom: 30,
  },
  copyWrap: {
    maxWidth: "86%",
  },
  kicker: {
    color: palette.warning,
    letterSpacing: 2.6,
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 12,
  },
  title: {
    color: palette.text,
    fontSize: 38,
    lineHeight: 42,
    fontWeight: "900",
  },
  overview: {
    color: "#ecece7",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 12,
  },
  actions: {
    flexDirection: "row",
    marginTop: 18,
  },
  button: {
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 13,
    marginRight: 12,
  },
  playButton: {
    backgroundColor: palette.text,
  },
  secondaryButton: {
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  playText: {
    color: palette.background,
    fontSize: 15,
    fontWeight: "900",
  },
  secondaryText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "800",
  },
});

