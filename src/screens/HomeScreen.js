import { startTransition, useDeferredValue, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  fetchHomeData,
  getDefaultSourceForItem,
  searchCatalog,
} from "../api/API";
import { ContentRow } from "../components/ContentRow";
import { HeroBanner } from "../components/HeroBanner";
import { PosterCard } from "../components/PosterCard";
import { useAppContext } from "../context/AppContext";
import { palette, spacing } from "../theme";

export function HomeScreen({ navigation }) {
  const { token } = useAppContext();
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const deferredQuery = useDeferredValue(query.trim());

  const loadHome = async (force = false) => {
    try {
      if (!force) setLoading(true);
      const data = await fetchHomeData(token, { force });
      setHome(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadHome();
  }, [token]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (deferredQuery.length < 2) {
        setSearchResults([]);
        setSearching(false);
        return;
      }

      try {
        setSearching(true);
        const results = await searchCatalog(deferredQuery, token);
        if (!active) return;
        startTransition(() => setSearchResults(results));
      } finally {
        if (active) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [deferredQuery, token]);

  const handleOpen = (item) => {
    navigation.push("Details", { item });
  };

  const handlePlayFeatured = () => {
    if (!home?.featured) return;
    const sourceId = getDefaultSourceForItem(home.featured);
    navigation.push("Player", { item: home.featured, sourceId });
  };

  if (loading && !home) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={palette.accent} size="large" />
        <Text style={styles.loadingText}>Loading the catalog...</Text>
      </View>
    );
  }

  const isSearching = deferredQuery.length >= 2;

  return (
    <View style={styles.screen}>
      <ScrollView
        refreshControl={
          <RefreshControl
            tintColor={palette.accent}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHome(true);
            }}
          />
        }
      >
        <SafeAreaView edges={["top"]} style={styles.topSafe}>
          <View style={styles.topBar}>
            <View>
              <Text style={styles.brand}>AEROSTREAM</Text>
              <Text style={styles.kicker}>STREAM LIKE IT'S PREMIERE NIGHT</Text>
            </View>
            <Pressable
              onPress={() => navigation.push("Token", { editMode: true })}
              style={styles.tokenButton}
            >
              <Text style={styles.tokenButtonText}>TMDB Token</Text>
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search movies and series"
            placeholderTextColor="#6f6f69"
            style={styles.search}
          />
        </SafeAreaView>

        {!isSearching && (
          <HeroBanner
            item={home?.featured}
            onPlay={handlePlayFeatured}
            onDetails={() => handleOpen(home?.featured)}
          />
        )}

        {isSearching ? (
          <View style={styles.searchSection}>
            <Text style={styles.sectionTitle}>Search Results</Text>
            {searching ? (
              <ActivityIndicator color={palette.accent} />
            ) : searchResults.length ? (
              <View style={styles.searchGrid}>
                {searchResults.map((item) => (
                  <PosterCard
                    key={`${item.mediaType}-${item.id}`}
                    item={item}
                    width={154}
                    height={231}
                    onPress={() => handleOpen(item)}
                  />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No titles matched that search yet.</Text>
            )}
          </View>
        ) : (
          <View style={styles.rows}>
            {home?.rows?.map((row) => (
              <ContentRow
                key={row.id}
                title={row.title}
                items={row.items}
                onSelect={handleOpen}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.background,
  },
  loadingText: {
    color: palette.textMuted,
    marginTop: 14,
    fontSize: 14,
  },
  topSafe: {
    paddingHorizontal: spacing.page,
    paddingBottom: 18,
    backgroundColor: palette.background,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    color: palette.accent,
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 4,
  },
  kicker: {
    color: palette.textMuted,
    marginTop: 4,
    fontSize: 11,
    letterSpacing: 1.3,
    fontWeight: "700",
  },
  tokenButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  tokenButtonText: {
    color: palette.text,
    fontWeight: "800",
    fontSize: 12,
  },
  search: {
    marginTop: 18,
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: palette.border,
    color: palette.text,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  rows: {
    paddingBottom: 34,
  },
  searchSection: {
    paddingHorizontal: spacing.page,
    paddingTop: 12,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 18,
  },
  searchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 18,
  },
  emptyText: {
    color: palette.textMuted,
    fontSize: 15,
  },
});
