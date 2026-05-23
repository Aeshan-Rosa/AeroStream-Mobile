import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import {
  NEEDS_INTERCEPT,
  PLAYER_SOURCES,
  getSourceUrl,
  sourceIsAsync,
} from "../api/API";
import { SourcePill } from "../components/SourcePill";
import {
  getAdBlockerInjectedScript,
  isBlockedUrl,
} from "../player/adblock";
import { palette } from "../theme";

export function PlayerScreen({ route, navigation }) {
  const { item, sourceId: initialSourceId, season, episode } = route.params;
  const [sourceId, setSourceId] = useState(initialSourceId || PLAYER_SOURCES[0].id);
  const [loading, setLoading] = useState(true);

  const mediaType = item.mediaType || "movie";
  const streamUrl = getSourceUrl(sourceId, mediaType, item.id, season, episode);
  const injectedJavaScript = getAdBlockerInjectedScript();

  const showAllMangaHint = sourceId === "allmanga";
  const showCompatibilityHint = NEEDS_INTERCEPT.includes(sourceId);
  const handleShouldStartLoad = (request) => {
    if (isBlockedUrl(request?.url)) {
      return false;
    }

    if (request?.url?.startsWith("intent:")) {
      return false;
    }

    return true;
  };

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={["top"]} style={styles.safeTop}>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <View style={styles.titleWrap}>
            <Text numberOfLines={1} style={styles.title}>
              {item.title}
            </Text>
            <Text style={styles.meta}>
              {mediaType === "tv" ? `Season ${season || 1} • Episode ${episode || 1}` : "Movie"}
            </Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sourceRow}
        >
          {PLAYER_SOURCES.map((source) => (
            <SourcePill
              key={source.id}
              active={sourceId === source.id}
              label={source.label}
              onPress={() => {
                setLoading(true);
                setSourceId(source.id);
              }}
            />
          ))}
        </ScrollView>

        {showAllMangaHint ? (
          <Text style={styles.notice}>
            The provided `API.js` maps AllManga to its homepage, so this source opens
            the site rather than a deep-linked episode page.
          </Text>
        ) : null}

        {showCompatibilityHint ? (
          <Text style={styles.notice}>
            This source may behave differently across Android WebViews because the
            original desktop app expected a request intercept layer.
          </Text>
        ) : null}

        {sourceIsAsync(sourceId) ? (
          <Text style={styles.notice}>
            This source is marked async in your API config, so it can take longer to
            finish loading.
          </Text>
        ) : null}
      </SafeAreaView>

      <View style={styles.playerFrame}>
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color={palette.accent} size="large" />
          </View>
        )}
        <WebView
          source={{ uri: streamUrl }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          originWhitelist={["*"]}
          mixedContentMode="always"
          thirdPartyCookiesEnabled
          setSupportMultipleWindows={false}
          injectedJavaScriptBeforeContentLoaded={injectedJavaScript}
          injectedJavaScript={injectedJavaScript}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  safeTop: {
    backgroundColor: palette.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  backButton: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  backText: {
    color: palette.text,
    fontWeight: "800",
  },
  titleWrap: {
    flex: 1,
    marginLeft: 14,
  },
  title: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "800",
  },
  meta: {
    color: palette.textMuted,
    marginTop: 4,
    fontSize: 12,
  },
  sourceRow: {
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  notice: {
    color: palette.textMuted,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  playerFrame: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    backgroundColor: "rgba(0,0,0,0.26)",
  },
  webview: {
    flex: 1,
    backgroundColor: palette.background,
  },
});
