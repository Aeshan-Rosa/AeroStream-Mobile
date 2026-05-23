import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import {
  buildAnilistSeasons,
  cleanAnilistDescription,
  fetchAnilistData,
  fetchSeasonDetails,
  fetchTitleDetails,
  getDefaultSourceForItem,
  imgUrl,
  isAnimeContent,
  normalizeTmdbItem,
} from "../api/API";
import { ContentRow } from "../components/ContentRow";
import { useAppContext } from "../context/AppContext";
import { palette, spacing } from "../theme";

function formatFacts(details, mediaType) {
  const year = (details.release_date || details.first_air_date || "").slice(0, 4);
  const rating = details.vote_average ? details.vote_average.toFixed(1) : null;
  const runtime =
    mediaType === "movie"
      ? details.runtime
        ? `${details.runtime} min`
        : null
      : details.number_of_seasons
        ? `${details.number_of_seasons} seasons`
        : null;

  return [year, runtime, rating ? `${rating} rating` : null].filter(Boolean).join(" • ");
}

export function DetailsScreen({ route, navigation }) {
  const { token } = useAppContext();
  const seedItem = route.params.item;
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [seasonData, setSeasonData] = useState(null);
  const [animeMeta, setAnimeMeta] = useState(null);

  const mediaType = seedItem.mediaType || "movie";

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const full = await fetchTitleDetails(mediaType, seedItem.id, token);
        if (!active) return;
        setDetails(full);

        if (mediaType === "tv") {
          const firstSeason = (full.seasons || []).find(
            (season) => season.season_number > 0,
          );
          setSelectedSeason(firstSeason?.season_number || null);
        }

        if (isAnimeContent(full.normalized, full)) {
          const anilist = await fetchAnilistData(full.normalized.title, "ANIME", full.id);
          if (!active) return;
          setAnimeMeta(anilist);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [mediaType, seedItem.id, token]);

  useEffect(() => {
    if (!selectedSeason || mediaType !== "tv") {
      setSeasonData(null);
      return;
    }

    let active = true;
    const loadSeason = async () => {
      const data = await fetchSeasonDetails(seedItem.id, selectedSeason, token);
      if (active) setSeasonData(data);
    };

    loadSeason();

    return () => {
      active = false;
    };
  }, [mediaType, seedItem.id, selectedSeason, token]);

  const handlePlay = (episode) => {
    const item = details?.normalized || seedItem;
    const sourceId = getDefaultSourceForItem(item, details);
    navigation.push("Player", {
      item,
      sourceId,
      season: episode?.season_number || selectedSeason || 1,
      episode: episode?.episode_number || 1,
    });
  };

  if (loading || !details) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={palette.accent} size="large" />
      </View>
    );
  }

  const seasons = details.seasons?.filter((item) => item.season_number > 0) || [];
  const seasonsFromAniList = buildAnilistSeasons(animeMeta);
  const similarItems =
    details.similar?.results?.map(normalizeTmdbItem).filter(Boolean) || [];
  const genreText = (details.genres || []).map((genre) => genre.name).join(" • ");
  const description =
    cleanAnilistDescription(animeMeta?.description) || details.overview || seedItem.overview;
  const heroImage = imgUrl(
    details.backdrop_path || details.poster_path || seedItem.backdropPath,
    "w780",
  );
  const posterImage = imgUrl(details.poster_path || seedItem.posterPath);

  return (
    <View style={styles.screen}>
      <ScrollView>
        <ImageBackground
          source={heroImage ? { uri: heroImage } : undefined}
          style={[styles.hero, !heroImage && styles.heroFallback]}
        >
          <LinearGradient
            colors={["rgba(0,0,0,0.1)", "rgba(0,0,0,0.85)", "#070707"]}
            style={styles.heroOverlay}
          >
            <SafeAreaView edges={["top"]}>
              <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
                <Text style={styles.backText}>Back</Text>
              </Pressable>
            </SafeAreaView>
          </LinearGradient>
        </ImageBackground>

        <View style={styles.content}>
          <View style={styles.headlineRow}>
            {posterImage ? (
              <Image source={{ uri: posterImage }} style={styles.poster} />
            ) : (
              <View style={[styles.poster, styles.posterFallback]}>
                <Text style={styles.posterFallbackText}>
                  {details.title || details.name || seedItem.title}
                </Text>
              </View>
            )}
            <View style={styles.headlineCopy}>
              <Text style={styles.title}>
                {details.title || details.name || seedItem.title}
              </Text>
              <Text style={styles.facts}>{formatFacts(details, mediaType)}</Text>
              {!!genreText && <Text style={styles.genre}>{genreText}</Text>}
              {isAnimeContent(details.normalized, details) && (
                <View style={styles.animeBadge}>
                  <Text style={styles.animeBadgeText}>Anime Detected</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable onPress={() => handlePlay()} style={styles.playButton}>
              <Text style={styles.playButtonText}>
                {mediaType === "movie" ? "Play Movie" : "Play Series"}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.overview}>{description}</Text>

          {animeMeta?.studios?.nodes?.length ? (
            <Text style={styles.metaLine}>
              Studio: {animeMeta.studios.nodes.map((studio) => studio.name).join(", ")}
            </Text>
          ) : null}

          {animeMeta?.averageScore ? (
            <Text style={styles.metaLine}>AniList Score: {animeMeta.averageScore}</Text>
          ) : null}

          {!!seasonsFromAniList?.length && (
            <View style={styles.infoPanel}>
              <Text style={styles.panelTitle}>AniList Season Chain</Text>
              <Text style={styles.panelText}>
                {seasonsFromAniList
                  .map(
                    (season) =>
                      `S${season.seasonNum}: ${season.title || "Untitled"}${season.episodes ? ` (${season.episodes} eps)` : ""}`,
                  )
                  .join(" • ")}
              </Text>
            </View>
          )}

          {mediaType === "tv" && seasons.length > 0 && (
            <View style={styles.episodesSection}>
              <Text style={styles.sectionTitle}>Episodes</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.seasonTabs}
              >
                {seasons.map((season) => {
                  const active = selectedSeason === season.season_number;
                  return (
                    <Pressable
                      key={season.id || season.season_number}
                      onPress={() => setSelectedSeason(season.season_number)}
                      style={[styles.seasonPill, active && styles.seasonPillActive]}
                    >
                      <Text
                        style={[
                          styles.seasonPillText,
                          active && styles.seasonPillTextActive,
                        ]}
                      >
                        {season.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {seasonData ? (
                <View style={styles.episodeList}>
                  {seasonData.episodes?.map((episode) => (
                    <Pressable
                      key={episode.id}
                      onPress={() => handlePlay(episode)}
                      style={styles.episodeCard}
                    >
                      <Text style={styles.episodeTitle}>
                        {episode.episode_number}. {episode.name}
                      </Text>
                      <Text numberOfLines={3} style={styles.episodeOverview}>
                        {episode.overview || "Open this episode in the embedded player."}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <ActivityIndicator color={palette.accent} />
              )}
            </View>
          )}

          <ContentRow
            title="More Like This"
            items={similarItems}
            onSelect={(item) => navigation.push("Details", { item })}
          />
        </View>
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
    backgroundColor: palette.background,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    height: 360,
    justifyContent: "space-between",
  },
  heroFallback: {
    backgroundColor: palette.panel,
  },
  heroOverlay: {
    flex: 1,
    paddingHorizontal: spacing.page,
  },
  backButton: {
    marginTop: 8,
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.42)",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backText: {
    color: palette.text,
    fontWeight: "800",
  },
  content: {
    paddingHorizontal: spacing.page,
    marginTop: -110,
    paddingBottom: 36,
  },
  headlineRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  poster: {
    width: 126,
    height: 188,
    borderRadius: 16,
    backgroundColor: palette.panel,
  },
  posterFallback: {
    padding: 14,
    justifyContent: "flex-end",
    borderWidth: 1,
    borderColor: palette.border,
  },
  posterFallbackText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "800",
  },
  headlineCopy: {
    flex: 1,
    paddingLeft: 16,
    paddingBottom: 10,
  },
  title: {
    color: palette.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "900",
  },
  facts: {
    color: palette.textMuted,
    marginTop: 10,
    fontSize: 13,
  },
  genre: {
    color: palette.text,
    marginTop: 8,
    fontSize: 13,
  },
  animeBadge: {
    alignSelf: "flex-start",
    marginTop: 12,
    backgroundColor: "rgba(229,9,20,0.18)",
    borderColor: "rgba(229,9,20,0.4)",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  animeBadgeText: {
    color: palette.text,
    fontSize: 11,
    fontWeight: "800",
  },
  actionRow: {
    marginTop: 22,
  },
  playButton: {
    backgroundColor: palette.accent,
    borderRadius: 999,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  playButtonText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "900",
  },
  overview: {
    color: palette.text,
    marginTop: 18,
    fontSize: 15,
    lineHeight: 23,
  },
  metaLine: {
    color: palette.textMuted,
    marginTop: 10,
    fontSize: 13,
  },
  infoPanel: {
    marginTop: 18,
    padding: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 18,
  },
  panelTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 8,
  },
  panelText: {
    color: palette.textMuted,
    lineHeight: 20,
  },
  episodesSection: {
    marginTop: 26,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 14,
  },
  seasonTabs: {
    paddingBottom: 16,
  },
  seasonPill: {
    marginRight: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  seasonPillActive: {
    backgroundColor: palette.text,
    borderColor: palette.text,
  },
  seasonPillText: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  seasonPillTextActive: {
    color: palette.background,
  },
  episodeList: {
    gap: 12,
  },
  episodeCard: {
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 18,
    padding: 16,
  },
  episodeTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 8,
  },
  episodeOverview: {
    color: palette.textMuted,
    lineHeight: 20,
  },
});
