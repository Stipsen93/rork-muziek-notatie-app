import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SongsProvider } from "@/hooks/useSongsContext";
import Colors from "@/constants/colors";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.text,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="add-song"
        options={{ presentation: "modal", title: "New Song" }}
      />
      <Stack.Screen
        name="create-folder"
        options={{ presentation: "modal", title: "New Folder" }}
      />
      <Stack.Screen
        name="song/[id]"
        options={{ title: "Song" }}
      />
      <Stack.Screen
        name="folder/[id]"
        options={{ title: "Folder" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SongsProvider>
          <RootLayoutNav />
        </SongsProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
