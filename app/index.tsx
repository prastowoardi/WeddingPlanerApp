import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/UI';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';

export default function IndexGate() {
  const { state, isHydrated, storageError, retryLoad } = useWedding();

  if (!isHydrated) {
    return (
      <SafeAreaView style={styles.splash}>
        <View style={styles.center}>
          <Image
            source={require('../assets/images/splash-icon.png')}
            style={styles.emblem}
            resizeMode="contain"
            accessibilityLabel="Logo Wedding Planner"
          />
          <Text style={styles.brand}>Wedding Planner</Text>
          <Text style={styles.tagline}>Your Wedding Journey, Beautifully Organized.</Text>
          <ActivityIndicator style={styles.spinner} color={Colors.primaryButton} size="small" />
          <Text style={styles.loadingText}>Memuat data lokal...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (storageError && !state.user && !state.hasCompletedOnboarding) {
    return (
      <SafeAreaView style={styles.splash}>
        <View style={styles.errorWrap}>
          <ErrorBanner message={storageError} onRetry={() => void retryLoad()} />
        </View>
      </SafeAreaView>
    );
  }

  if (!state.hasCompletedOnboarding) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  if (!state.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!state.wedding) {
    return <Redirect href="/(auth)/setup" />;
  }

  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#F5F1E6',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  emblem: {
    width: 180,
    height: 180,
    marginBottom: Spacing.md,
  },
  brand: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  tagline: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  spinner: {
    marginTop: Spacing.xxxl,
  },
  loadingText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
});
