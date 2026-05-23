import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StatusBar, StyleSheet, View } from "react-native";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { clearTmdbCache, setApiErrorHandlers } from "./api/API";
import { AppContext } from "./context/AppContext";
import { DetailsScreen } from "./screens/DetailsScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PlayerScreen } from "./screens/PlayerScreen";
import { TokenScreen } from "./screens/TokenScreen";
import { clearTmdbToken, getTmdbToken, setTmdbToken } from "./storage/settings";
import { palette } from "./theme";

const Stack = createNativeStackNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.background,
    card: palette.background,
    border: palette.background,
    text: palette.text,
    primary: palette.accent,
  },
};

export default function App() {
  const [token, setTokenState] = useState("");
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const boot = async () => {
      const storedToken = await getTmdbToken();
      setTokenState(storedToken);
      setBooting(false);
    };
    boot();
  }, []);

  useEffect(() => {
    setApiErrorHandlers(
      async () => {
        await clearTmdbToken();
        await clearTmdbCache();
        setTokenState("");
        Alert.alert(
          "TMDB authorization failed",
          "Your TMDB token was rejected. Add a fresh token to keep using AeroStream.",
        );
      },
      () => {
        Alert.alert(
          "Network issue",
          "AeroStream could not reach TMDB or one of the media sources just now.",
        );
      },
    );
  }, []);

  const setToken = async (nextToken) => {
    await setTmdbToken(nextToken);
    await clearTmdbCache();
    setTokenState(nextToken);
  };

  const signOut = async () => {
    await clearTmdbToken();
    await clearTmdbCache();
    setTokenState("");
  };

  if (booting) {
    return (
      <View style={styles.bootScreen}>
        <StatusBar barStyle="light-content" backgroundColor={palette.background} />
        <ActivityIndicator color={palette.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppContext.Provider value={{ token, setToken, signOut }}>
        <StatusBar barStyle="light-content" backgroundColor={palette.background} />
        <NavigationContainer theme={navTheme}>
          <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
            {!token ? (
              <Stack.Screen name="Token" component={TokenScreen} />
            ) : (
              <>
                <Stack.Screen name="Home" component={HomeScreen} />
                <Stack.Screen name="Details" component={DetailsScreen} />
                <Stack.Screen
                  name="Player"
                  component={PlayerScreen}
                  options={{ animation: "slide_from_bottom" }}
                />
                <Stack.Screen name="Token" component={TokenScreen} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </AppContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.background,
  },
});

