import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "streambert_tmdbToken";
const LANGUAGE_KEY = "streambert_tmdbLang";

export async function getTmdbToken() {
  try {
    return (await AsyncStorage.getItem(TOKEN_KEY)) || "";
  } catch {
    return "";
  }
}

export async function setTmdbToken(token) {
  await AsyncStorage.setItem(TOKEN_KEY, token.trim());
}

export async function clearTmdbToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function getTmdbLanguage() {
  try {
    return (await AsyncStorage.getItem(LANGUAGE_KEY)) || "en-US";
  } catch {
    return "en-US";
  }
}

export async function setTmdbLanguage(language) {
  await AsyncStorage.setItem(LANGUAGE_KEY, language);
}

