import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/hooks/useAuthContext";
import { SongsProvider } from "@/hooks/useSongsContext";
import Colors from "@/constants/colors";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function useProtectedRoute() {
  const { isAuthenticated, isInitialized } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthScreen = segments[0] === 'auth';

    if (!isAuthenticated && !inAuthScreen) {
      console.log('[Nav] Not authenticated, redirecting to auth');
      router.replace('/auth');
    } else if (isAuthenticated && inAuthScreen) {
      console.log('[Nav] Authenticated, redirecting to home');
      router.replace('/');
    }
  }, [isAuthenticated, isInitialized, segments, router]);
}

function RootLayoutNav() {
  useProtectedRoute();

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.text,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="auth" options={{ headerShown: false }} />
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
      <Stack.Screen
        name="explore-user/[id]"
        options={{ title: "Gebruiker" }}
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
        <AuthProvider>
          <SongsProvider>
            <RootLayoutNav />
          </SongsProvider>
        </AuthProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
