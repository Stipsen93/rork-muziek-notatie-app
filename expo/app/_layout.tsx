import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/hooks/useAuthContext";
import { SongsProvider } from "@/hooks/useSongsContext";
import { LanguageProvider } from "@/hooks/useLanguageContext";
import Colors from "@/constants/colors";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { isAuthenticated, isInitialized } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthScreen = segments[0] === "auth";

    if (!isAuthenticated && !inAuthScreen) {
      router.replace("/auth");
    } else if (isAuthenticated && inAuthScreen) {
      router.replace("/");
    }
  }, [isAuthenticated, isInitialized, segments, router]);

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
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      <Stack.Screen name="add-song" options={{ title: "Add Song", presentation: "modal" }} />
      <Stack.Screen name="create-folder" options={{ title: "Create Folder", presentation: "modal" }} />
      <Stack.Screen name="song/[id]" options={{ title: "Song" }} />
      <Stack.Screen name="folder/[id]" options={{ title: "Folder" }} />
      <Stack.Screen name="explore-user/[id]" options={{ title: "User" }} />
      <Stack.Screen name="language" options={{ title: "Language", presentation: "modal" }} />
      <Stack.Screen name="account-details" options={{ title: "Account", presentation: "modal" }} />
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
        <LanguageProvider>
          <AuthProvider>
            <SongsProvider>
              <RootLayoutNav />
            </SongsProvider>
          </AuthProvider>
        </LanguageProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
