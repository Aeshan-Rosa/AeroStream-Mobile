import AsyncStorage from "@react-native-async-storage/async-storage";

import { getTmdbLanguage } from "../storage/settings";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";
const ANILIST_API = "https://graphql.anilist.co";

const HOME_CACHE_KEY = "streambert_trendingCache";
const ANILIST_CACHE_KEY = "streambert_anilistCache";
const EG_CACHE_KEY = "streambert_episodeGroupCache";

const TMDB_CACHE_TTL = 5 * 60 * 1000;
const HOME_CACHE_TTL = 10 * 60 * 1000;
const ANILIST_CACHE_TTL = 1000 * 60 * 60 * 24 * 7;
const EG_CACHE_TTL = 1000 * 60 * 60 * 24 * 7;

export const imgUrl = (path, size = "w500") =>
  path ? `${IMG_BASE}/${size}${path}` : null;

let _onAuthError = null;
let _onUnreachable = null;
export const setApiErrorHandlers = (onAuth, onUnreachable) => {
  _onAuthError = onAuth;
  _onUnreachable = onUnreachable;
};

const _tmdbCache = new Map();
let _homeCache = null;
let _anilistCache = null;
let _egCache = null;

let _inflight = 0;
const MAX_INFLIGHT = 4;
const _waiters = [];

function _acquireSlot() {
  if (_inflight < MAX_INFLIGHT) {
    _inflight += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => _waiters.push(resolve));
}

function _releaseSlot() {
  _inflight -= 1;
  if (_waiters.length > 0) {
    _inflight += 1;
    _waiters.shift()();
  }
}

async function withLanguage(path) {
  const language = await getTmdbLanguage();
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}language=${language}`;
}

async function readJsonCache(key, fallback = {}) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJsonCache(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export async function clearTmdbCache() {
  _tmdbCache.clear();
  _homeCache = null;
  _anilistCache = null;
  _egCache = null;
  try {
    await AsyncStorage.multiRemove([
      HOME_CACHE_KEY,
      ANILIST_CACHE_KEY,
      EG_CACHE_KEY,
    ]);
  } catch {}
}

export const tmdbFetch = async (path, apiKey) => {
  const localizedPath = await withLanguage(path);
  const cacheKey = `${apiKey}|${localizedPath}`;
  const cached = _tmdbCache.get(cacheKey);

  if (cached && Date.now() < cached.expiresAt) return cached.data;

  await _acquireSlot();

  let res;
  try {
    res = await fetch(`${TMDB_BASE}${localizedPath}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  } catch {
    _releaseSlot();
    _onUnreachable?.();
    throw new Error("TMDB unreachable");
  }

  _releaseSlot();

  if (res.status === 401 || res.status === 403) {
    _onAuthError?.();
    throw new Error(`TMDB ${res.status}`);
  }

  if (!res.ok) throw new Error(`TMDB ${res.status}`);

  const data = await res.json();
  _tmdbCache.set(cacheKey, { data, expiresAt: Date.now() + TMDB_CACHE_TTL });

  if (_tmdbCache.size > 80) {
    const now = Date.now();
    for (const [key, value] of _tmdbCache) {
      if (now >= value.expiresAt) _tmdbCache.delete(key);
    }
  }

  return data;
};

export async function validateTmdbToken(apiKey) {
  const res = await fetch(`${TMDB_BASE}/configuration`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error("Invalid TMDB access token");
  }

  if (!res.ok) {
    throw new Error(`TMDB validation failed (${res.status})`);
  }

  return true;
}

export const PLAYER_SOURCES = [
  {
    id: "videasy",
    label: "Videasy",
    tag: null,
    note: null,
    supportsProgress: true,
    movieUrl: (id) => `https://player.videasy.net/movie/${id}`,
    tvUrl: (id, season, ep) =>
      `https://player.videasy.net/tv/${id}/${season}/${ep}`,
  },
  {
    id: "vidsrc",
    label: "VidSrc",
    tag: null,
    note: null,
    supportsProgress: true,
    progressViaFrames: true,
    movieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    tvUrl: (id, season, ep) =>
      `https://vidsrc.to/embed/tv/${id}/${season}/${ep}`,
  },
  {
    id: "2embed",
    label: "2Embed",
    tag: null,
    note: "unstable",
    supportsProgress: true,
    progressViaFrames: true,
    movieUrl: (id) => `https://www.2embed.online/embed/movie/${id}`,
    tvUrl: (id, season, ep) =>
      `https://www.2embed.online/embed/tv/${id}/${season}/${ep}`,
  },
  {
    id: "allmanga",
    label: "AllManga",
    tag: "ANIME",
    note: null,
    supportsProgress: true,
    async: true,
    movieUrl: () => "https://allmanga.to",
    tvUrl: () => "https://allmanga.to",
  },
];

export const NEEDS_INTERCEPT = ["vidsrc", "2embed"];

export const getSourceUrl = (sourceId, type, id, season, ep) => {
  const source =
    PLAYER_SOURCES.find((item) => item.id === sourceId) ?? PLAYER_SOURCES[0];
  return type === "movie"
    ? source.movieUrl(id)
    : source.tvUrl(id, season || 1, ep || 1);
};

export const sourceIsAsync = (sourceId) =>
  PLAYER_SOURCES.find((item) => item.id === sourceId)?.async ?? false;

export const isAnimeContent = (item, details) => {
  const target = details || item || {};
  const language = target.original_language;
  const countries = target.origin_country || [];
  const genreIds = target.genre_ids || (target.genres || []).map((g) => g.id);
  const hasAnimation = genreIds.includes(16);
  return hasAnimation && (language === "ja" || countries.includes("JP"));
};

export const ANIME_DEFAULT_SOURCE = "allmanga";
export const NON_ANIME_DEFAULT_SOURCE = "vidsrc";

export const getDefaultSourceForItem = (item, details) => {
  if (isAnimeContent(item, details)) {
    // Keep AllManga available, but default mobile playback to a title-specific source.
    return "vidsrc";
  }
  return NON_ANIME_DEFAULT_SOURCE;
};

export function normalizeTmdbItem(item) {
  if (!item) return null;
  return {
    id: item.id,
    title: item.title || item.name || item.original_title || item.original_name,
    overview: item.overview || "",
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    mediaType:
      item.media_type ||
      (item.first_air_date || item.name ? "tv" : "movie"),
    releaseDate: item.release_date || item.first_air_date || "",
    voteAverage: item.vote_average || 0,
    genreIds: item.genre_ids || (item.genres || []).map((g) => g.id),
    original_language: item.original_language,
    origin_country: item.origin_country || [],
    raw: item,
  };
}

async function getHomeCache() {
  if (_homeCache) return _homeCache;
  _homeCache = await readJsonCache(HOME_CACHE_KEY, {});
  return _homeCache;
}

async function getAnilistCache() {
  if (_anilistCache) return _anilistCache;
  _anilistCache = await readJsonCache(ANILIST_CACHE_KEY, {});
  const now = Date.now();
  for (const key of Object.keys(_anilistCache)) {
    if (now - _anilistCache[key].ts > ANILIST_CACHE_TTL) {
      delete _anilistCache[key];
    }
  }
  return _anilistCache;
}

async function getEgCache() {
  if (_egCache) return _egCache;
  _egCache = await readJsonCache(EG_CACHE_KEY, {});
  const now = Date.now();
  for (const key of Object.keys(_egCache)) {
    if (now - _egCache[key].ts > EG_CACHE_TTL) {
      delete _egCache[key];
    }
  }
  return _egCache;
}

export async function fetchHomeData(apiKey, { force = false } = {}) {
  const language = await getTmdbLanguage();
  const cache = await getHomeCache();

  if (
    !force &&
    cache[language] &&
    Date.now() - cache[language].ts <= HOME_CACHE_TTL
  ) {
    return cache[language].data;
  }

  const [
    trending,
    popularMovies,
    popularShows,
    topMovies,
    anime,
    newReleases,
  ] = await Promise.all([
    tmdbFetch("/trending/all/week", apiKey),
    tmdbFetch("/movie/popular", apiKey),
    tmdbFetch("/tv/popular", apiKey),
    tmdbFetch("/movie/top_rated", apiKey),
    tmdbFetch(
      "/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc",
      apiKey,
    ),
    tmdbFetch("/movie/now_playing", apiKey),
  ]);

  const rows = [
    { id: "trending", title: "Trending Now", items: trending.results || [] },
    {
      id: "blockbusters",
      title: "Blockbuster Movies",
      items: popularMovies.results || [],
    },
    {
      id: "binge",
      title: "Binge Worthy Series",
      items: popularShows.results || [],
    },
    { id: "top10", title: "Top Rated Movies", items: topMovies.results || [] },
    { id: "anime", title: "Anime Spotlight", items: anime.results || [] },
    {
      id: "new",
      title: "New Releases",
      items: newReleases.results || [],
    },
  ].map((row) => ({
    ...row,
    items: row.items
      .map(normalizeTmdbItem)
      .filter((item) => item?.posterPath || item?.backdropPath),
  }));

  const featured =
    rows[0].items.find((item) => item?.backdropPath) ||
    rows[1].items.find((item) => item?.backdropPath) ||
    null;

  const data = { featured, rows };
  cache[language] = { data, ts: Date.now() };
  await writeJsonCache(HOME_CACHE_KEY, cache);
  return data;
}

export async function searchCatalog(query, apiKey) {
  const encoded = encodeURIComponent(query.trim());
  const data = await tmdbFetch(
    `/search/multi?query=${encoded}&include_adult=false`,
    apiKey,
  );
  return (data.results || [])
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .map(normalizeTmdbItem);
}

export async function fetchTitleDetails(mediaType, id, apiKey) {
  const path =
    mediaType === "movie"
      ? `/movie/${id}?append_to_response=credits,similar,videos`
      : `/tv/${id}?append_to_response=credits,similar,videos`;
  const details = await tmdbFetch(path, apiKey);
  return {
    ...details,
    normalized: normalizeTmdbItem({ ...details, media_type: mediaType }),
  };
}

export async function fetchSeasonDetails(showId, seasonNumber, apiKey) {
  return tmdbFetch(`/tv/${showId}/season/${seasonNumber}`, apiKey);
}

export async function fetchEpisodeGroup(groupId, apiKey) {
  const cache = await getEgCache();
  const language = await getTmdbLanguage();
  const cacheKey = `${language}:${groupId}`;
  const entry = cache[cacheKey];
  if (entry && Date.now() - entry.ts <= EG_CACHE_TTL) return entry.data;

  const data = await tmdbFetch(`/tv/episode_group/${groupId}`, apiKey);
  cache[cacheKey] = { data, ts: Date.now() };
  await writeJsonCache(EG_CACHE_KEY, cache);
  return data;
}

export const cleanAnilistDescription = (desc) => {
  if (!desc) return desc;
  let clean = desc
    .split("<")
    .map((chunk, index) =>
      index === 0 ? chunk : chunk.slice(chunk.indexOf(">") + 1),
    )
    .join("")
    .replace(/>/g, "");

  clean = clean.replace(/\(Source:[^)]*\)/gi, "");
  clean = clean.replace(/\bNote:[^\n]*/gi, "");
  clean = clean.replace(/[\s\n]+$/, "").trim();
  return clean;
};

const ANILIST_QUERY = `
query ($search: String, $type: MediaType) {
  Media(search: $search, type: $type, sort: SEARCH_MATCH) {
    id
    idMal
    title { romaji english native }
    description(asHtml: false)
    coverImage { extraLarge large }
    bannerImage
    genres
    averageScore
    episodes
    status
    season
    seasonYear
    studios(isMain: true) { nodes { name } }
    startDate { year month }
    relations {
      edges {
        relationType
        node {
          id
          type
          format
          title { romaji english }
          episodes
          startDate { year month }
          seasonYear
        }
      }
    }
  }
}`;

export async function fetchAnilistData(title, type = "ANIME", tmdbId = null) {
  const cacheKey = tmdbId
    ? `${type}__tmdb_${tmdbId}`
    : `${type}__${title.toLowerCase().trim()}`;

  const cache = await getAnilistCache();
  const entry = cache[cacheKey];
  if (entry && Date.now() - entry.ts <= ANILIST_CACHE_TTL) {
    const cachedTitles = [
      entry.data?.title?.romaji,
      entry.data?.title?.english,
      entry.data?.title?.native,
    ]
      .filter(Boolean)
      .map((item) => item.toLowerCase());

    const searchTitle = title.toLowerCase();
    const isMismatch =
      entry.data !== null &&
      cachedTitles.length > 0 &&
      !cachedTitles.some(
        (item) => item.includes(searchTitle) || searchTitle.includes(item),
      );

    if (!isMismatch) return entry.data;

    delete cache[cacheKey];
    await writeJsonCache(ANILIST_CACHE_KEY, cache);
  }

  try {
    const res = await fetch(ANILIST_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: ANILIST_QUERY,
        variables: { search: title, type },
      }),
    });

    if (!res.ok) throw new Error(`AniList ${res.status}`);
    const json = await res.json();
    if (json.errors) throw new Error("AniList GraphQL error");

    const data = json?.data?.Media || null;
    cache[cacheKey] = { data, ts: Date.now() };
    await writeJsonCache(ANILIST_CACHE_KEY, cache);
    return data;
  } catch {
    if (entry) return entry.data;
    return null;
  }
}

export const buildAnilistSeasons = (anilistData) => {
  if (!anilistData) return null;

  const main = {
    id: anilistData.id,
    title:
      anilistData.title?.english ||
      anilistData.title?.romaji ||
      anilistData.title?.native,
    episodes: anilistData.episodes || null,
    year: anilistData.startDate?.year || anilistData.seasonYear || 9999,
    month: anilistData.startDate?.month || 0,
  };

  const sequels = (anilistData.relations?.edges || [])
    .filter(
      (edge) =>
        edge.relationType === "SEQUEL" &&
        edge.node.type === "ANIME" &&
        (edge.node.format === "TV" || edge.node.format === "TV_SHORT"),
    )
    .map((edge) => ({
      id: edge.node.id,
      title: edge.node.title?.english || edge.node.title?.romaji,
      episodes: edge.node.episodes || null,
      year: edge.node.startDate?.year || edge.node.seasonYear || 9999,
      month: edge.node.startDate?.month || 0,
    }));

  const all = [main, ...sequels].sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month,
  );

  return all.map((season, index) => ({ seasonNum: index + 1, ...season }));
};
