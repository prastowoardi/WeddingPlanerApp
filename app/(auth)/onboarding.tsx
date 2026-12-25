import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Heart, Users, Wallet } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { Screen } from '@/components/Screen';
import { AppButton, ProgressBar } from '@/components/UI';
import { Colors, Fonts, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';

const SLIDES = [
  {
    eyebrow: 'LANGKAH 1 DARI 3',
    title: 'Rencanakan Pernikahan Lebih Tenang',
    description: 'Pantau hitung mundur, checklist, jadwal fitting, dan dokumen di satu ruang yang rapi.',
    kind: 'countdown' as const,
  },
  {
    eyebrow: 'LANGKAH 2 DARI 3',
    title: 'Kendalikan Anggaran & DP Vendor',
    description: 'Pisahkan dana terbayar, komitmen DP, dan sisa anggaran agar biaya tidak membengkak.',
    kind: 'budget' as const,
  },
  {
    eyebrow: 'LANGKAH 3 DARI 3',
    title: 'Sinkron Bersama Pasangan',
    description: 'Undang pasangan memakai satu kode workspace untuk menyiapkan hari bahagia dari dua HP.',
    kind: 'collab' as const,
  },
];

function SlidePreview({ kind }: { kind: 'countdown' | 'budget' | 'collab' }) {
  if (kind === 'countdown') {
    return (
      <View style={[styles.previewHero, Shadows.hero]}>
        <View style={styles.previewHeroTop}>
          <Text style={styles.previewEyebrow}>PRATINJAU BERANDA</Text>
          <View style={styles.previewHeart}>
            <Heart size={14} color={Colors.heroAccent} fill={Colors.heroAccent} />
          </View>
        </View>
        <Text style={styles.previewBig}>Hitung Mundur</Text>
        <Text style={styles.previewSub}>Checklist · Jadwal · Undangan</Text>
        <View style={styles.previewBarWrap}>
          <ProgressBar
            percent={68}
            color={Colors.heroAccent}
            trackColor={Colors.heroTrack}
            height={8}
            accessibilityLabel="Contoh progres persiapan"
          />
        </View>
      </View>
    );
  }

  if (kind === 'budget') {
    return (
      <View style={[styles.previewLight, Shadows.card]}>
        <View style={styles.previewIconRow}>
          <View style={[styles.miniIconBadge, { backgroundColor: Colors.accentSoft }]}>
            <Wallet size={20} color={Colors.accentText} strokeWidth={2} />
          </View>
          <View>
            <Text style={Typography.h4}>Pantau Alokasi</Text>
            <Text style={Typography.caption}>Lunas · DP · Belum dibayar</Text>
          </View>
        </View>
        <ProgressBar
          percent={45}
          secondaryPercent={25}
          color={Colors.primary}
          secondaryColor={Colors.warning}
          height={12}
          accessibilityLabel="Contoh bilah anggaran"
        />
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
            <Text style={Typography.caption}>Terbayar</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.warning }]} />
            <Text style={Typography.caption}>Komitmen DP</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.previewLight, Shadows.card]}>
      <View style={styles.previewIconRow}>
        <View style={[styles.miniIconBadge, { backgroundColor: Colors.primaryLight }]}>
          <Users size={20} color={Colors.primaryDark} strokeWidth={2} />
        </View>
        <View>
          <Text style={Typography.h4}>1 Workspace Berdua</Text>
          <Text style={Typography.caption}>Perubahan langsung tersinkron</Text>
        </View>
      </View>
      <View style={styles.mockChecklist}>
        {['Checklist bersama', 'Daftar tamu & RSVP', 'Kode undangan unik'].map((item) => (
          <View key={item} style={styles.mockCheckRow}>
            <View style={styles.mockCheck}>
              <Check size={12} color="#FFFFFF" strokeWidth={2.8} />
            </View>
            <Text style={Typography.bodyMedium}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useWedding();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [step, setStep] = useState(0);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const isLast = step === SLIDES.length - 1;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      setReduceMotion(Boolean(enabled));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  const goToStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
    setStep(clamped);
    if (pagerWidth > 0) {
      scrollRef.current?.scrollTo({
        x: clamped * pagerWidth,
        animated: !reduceMotion,
      });
    }
  };

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== pagerWidth) {
      setPagerWidth(w);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ x: step * w, animated: false });
      });
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pagerWidth <= 0) return;
    const index = Math.round(e.nativeEvent.contentOffset.x / pagerWidth);
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, index));
    setStep(clamped);
  };

  const goRegister = () => {
    completeOnboarding();
    router.replace('/(auth)/register');
  };

  const goLogin = () => {
    completeOnboarding();
    router.replace('/(auth)/login');
  };

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.topRow}>
          {step > 0 ? (
            <Pressable
              onPress={() => goToStep(step - 1)}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke slide sebelumnya"
              style={styles.backBtn}
            >
              <ArrowLeft size={20} color={Colors.textPrimary} strokeWidth={2.2} />
            </Pressable>
          ) : (
            <View style={styles.brandRow}>
              <View style={styles.brandDot}>
                <Heart size={14} color="#FFFFFF" fill="#FFFFFF" />
              </View>
              <Text style={styles.brandMark}>Wedding Planner</Text>
            </View>
          )}
          <Pressable
            onPress={goLogin}
            accessibilityRole="button"
            accessibilityLabel="Lewati ke halaman masuk"
            style={styles.skipBtn}
          >
            <Text style={styles.skipText}>Masuk</Text>
          </Pressable>
        </View>

        <View style={styles.pagerWrap} onLayout={handleLayout}>
          {pagerWidth > 0 ? (
            <Animated.ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              scrollEventThrottle={16}
              onMomentumScrollEnd={handleMomentumEnd}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                { useNativeDriver: true }
              )}
            >
              {SLIDES.map((slide, idx) => {
                const inputRange = [
                  (idx - 1) * pagerWidth,
                  idx * pagerWidth,
                  (idx + 1) * pagerWidth,
                ];

                const cardAnimStyle = reduceMotion
                  ? undefined
                  : {
                      opacity: scrollX.interpolate({
                        inputRange,
                        outputRange: [0.35, 1, 0.35],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        {
                          translateX: scrollX.interpolate({
                            inputRange,
                            outputRange: [pagerWidth * 0.16, 0, -pagerWidth * 0.16],
                            extrapolate: 'clamp',
                          }),
                        },
                        {
                          scale: scrollX.interpolate({
                            inputRange,
                            outputRange: [0.9, 1, 0.9],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                    };

                const textAnimStyle = reduceMotion
                  ? undefined
                  : {
                      opacity: scrollX.interpolate({
                        inputRange,
                        outputRange: [0.15, 1, 0.15],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        {
                          translateY: scrollX.interpolate({
                            inputRange,
                            outputRange: [20, 0, -10],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                    };

                return (
                  <View key={slide.title} style={[styles.slide, { width: pagerWidth }]}>
                    <Animated.View style={[styles.previewOuter, cardAnimStyle]}>
                      <SlidePreview kind={slide.kind} />
                    </Animated.View>
                    <Animated.View style={[styles.copyBlock, textAnimStyle]}>
                      <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                      <Text style={styles.title}>{slide.title}</Text>
                      <Text style={styles.description}>{slide.description}</Text>
                    </Animated.View>
                  </View>
                );
              })}
            </Animated.ScrollView>
          ) : null}

          <View style={styles.dots} accessibilityLabel={`Slide ${step + 1} dari ${SLIDES.length}`}>
            {SLIDES.map((s, idx) => {
              const dotInput =
                pagerWidth > 0
                  ? [(idx - 1) * pagerWidth, idx * pagerWidth, (idx + 1) * pagerWidth]
                  : [0, 1, 2];

              const dotAnimStyle =
                pagerWidth > 0 && !reduceMotion
                  ? {
                      opacity: scrollX.interpolate({
                        inputRange: dotInput,
                        outputRange: [0.35, 1, 0.35],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        {
                          scaleX: scrollX.interpolate({
                            inputRange: dotInput,
                            outputRange: [1, 2.6, 1],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                    }
                  : undefined;

              return (
                <Pressable
                  key={s.title}
                  onPress={() => goToStep(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ke slide ${idx + 1}`}
                  accessibilityState={{ selected: idx === step }}
                  style={styles.dotHit}
                >
                  <Animated.View
                    style={[
                      styles.dot,
                      idx === step && styles.dotActive,
                      reduceMotion && idx === step && styles.dotActiveReduced,
                      dotAnimStyle,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.footer}>
          <AppButton
            label={isLast ? 'Mulai Buat Akun' : 'Lanjut'}
            onPress={() => (isLast ? goRegister() : goToStep(step + 1))}
          />
          <View style={styles.loginLinkWrap}>
            <AppButton
              label="Sudah punya akun? Masuk"
              variant="text"
              fullWidth={false}
              onPress={goLogin}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: Spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandDot: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: Colors.heroBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMark: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  backBtn: {
    width: 44,
    height: 44,
    marginLeft: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    minHeight: 44,
    minWidth: 64,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.primaryDark,
  },
  pagerWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  previewOuter: {
    width: '100%',
    alignItems: 'center',
  },
  previewHero: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.heroBg,
    borderRadius: Radius.xxl,
    padding: Spacing.xxl,
    marginBottom: Spacing.xxl,
  },
  previewHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  previewEyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 0.9,
    color: Colors.heroTextMuted,
  },
  previewHeart: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.heroSubBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBig: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.heroText,
    marginBottom: 4,
  },
  previewSub: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.heroAccent,
    marginBottom: Spacing.lg,
  },
  previewBarWrap: {
    marginTop: Spacing.xs,
  },
  previewLight: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  previewIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  miniIconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  mockChecklist: {
    gap: Spacing.sm,
  },
  mockCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  mockCheck: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 0.9,
    color: Colors.accentText,
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.h2,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 22,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  dotHit: {
    minWidth: 32,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.borderStrong,
  },
  dotActive: {
    backgroundColor: Colors.primaryButton,
  },
  dotActiveReduced: {
    width: 24,
  },
  footer: {
    gap: Spacing.xs,
  },
  loginLinkWrap: {
    alignItems: 'center',
  },
});
