import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OtaUpdatePrompt } from '@/components/OtaUpdatePrompt';
import { Colors } from '@/constants/theme';
import { WeddingProvider } from '@/context/WeddingContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <WeddingProvider>
          <StatusBar style="dark" backgroundColor={Colors.background} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="guests" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="calendar" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="inspiration" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="invitation" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="seating" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="documents" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="notifications" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="collaboration" options={{ animation: 'slide_from_right' }} />
          </Stack>
          <OtaUpdatePrompt />
        </WeddingProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
