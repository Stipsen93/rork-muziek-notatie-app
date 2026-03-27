import { Stack } from "expo-router";
import React from "react";
import Colors from "@/constants/colors";
import { useLanguage } from "@/hooks/useLanguageContext";

export default function ExploreLayout() {
  const { t } = useLanguage();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.text,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: t.tabExplore }}
      />
    </Stack>
  );
}
