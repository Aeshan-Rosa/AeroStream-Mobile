import { FlatList, StyleSheet, Text, View } from "react-native";

import { PosterCard } from "./PosterCard";
import { palette, spacing } from "../theme";

export function ContentRow({ title, items, onSelect }) {
  if (!items?.length) return null;

  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => `${title}-${item.mediaType}-${item.id}`}
        renderItem={({ item }) => (
          <PosterCard item={item} onPress={() => onSelect(item)} />
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: spacing.section,
  },
  title: {
    color: palette.text,
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 14,
    paddingHorizontal: spacing.page,
  },
  list: {
    paddingHorizontal: spacing.page,
  },
});

