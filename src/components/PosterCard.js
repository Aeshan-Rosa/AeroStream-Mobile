import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { imgUrl } from "../api/API";
import { palette } from "../theme";

export function PosterCard({ item, onPress, width = 132, height = 198 }) {
  return (
    <Pressable onPress={onPress} style={[styles.card, { width }]}>
      {item.posterPath ? (
        <Image
          source={{ uri: imgUrl(item.posterPath) }}
          style={[styles.image, { width, height }]}
        />
      ) : (
        <View style={[styles.placeholder, { width, height }]}>
          <Text style={styles.placeholderText}>{item.title}</Text>
        </View>
      )}
      <Text numberOfLines={2} style={styles.title}>
        {item.title}
      </Text>
      <Text numberOfLines={1} style={styles.meta}>
        {item.mediaType === "tv" ? "Series" : "Movie"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginRight: 12,
  },
  image: {
    borderRadius: 12,
    backgroundColor: palette.panel,
  },
  placeholder: {
    borderRadius: 12,
    padding: 14,
    justifyContent: "flex-end",
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
  },
  placeholderText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: "700",
  },
  title: {
    color: palette.text,
    marginTop: 10,
    fontSize: 13,
    fontWeight: "700",
  },
  meta: {
    color: palette.textMuted,
    marginTop: 2,
    fontSize: 11,
  },
});

