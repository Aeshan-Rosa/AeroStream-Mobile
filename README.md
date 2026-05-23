# AeroStream Mobile

Android-focused Expo app with a Netflix-inspired UI that:

- asks for a TMDB read access token on first launch
- uses TMDB for artwork, browsing, search, and title metadata
- opens the media hosts defined in your provided `API.js`
- supports movies, TV shows, episode browsing, and source switching

## Stack

- Expo / React Native
- React Navigation
- AsyncStorage
- React Native WebView

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the Expo dev server:

```bash
npm run start
```

3. Press `a` in the Expo terminal or run:

```bash
npm run android
```

Expo SDK 55 currently targets React Native `0.83` and React `19.2`, so use a current Node 20 runtime when installing and running the app.

## TMDB token

When the app starts, paste a TMDB v4 read access token into the onboarding screen.

## Notes about the provided source config

- `VidSrc` and `2Embed` are used directly inside `react-native-webview`.
- `AllManga` is preserved exactly as it appeared in your snippet, which means it opens `https://allmanga.to` rather than a title-specific deep link.
- The original snippet mentions request interception for some sources. That desktop behavior is not available in Expo WebView, so source reliability can vary by host.
