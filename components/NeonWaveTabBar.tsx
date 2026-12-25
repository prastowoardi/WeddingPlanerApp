import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Home, ListChecks, Store, UserRound, Wallet } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { triggerHaptic, useReduceMotion } from '@/components/Motion';
import { Fonts, MAX_CONTENT_WIDTH } from '@/constants/theme';

const BAR_HEIGHT = 64;
const WAVE_HEIGHT = 13;
const PAD_TOP = WAVE_HEIGHT + 8;
const PAD_SIDE = 6;
const PAD_BOTTOM = 10;
const CORNER_R = 22;
const WAVE_HALF = 28;
const ROW_INSET = 16;

// Keeps tab 0 and tab 4 symmetric inside the capsule with zero wave clamping on phones >= 320px
const TAB_INSET = PAD_SIDE + ROW_INSET;

const BAR_FILL = '#193025';
const GLOW_COLOR = '#93D6B8';
const ACTIVE_ICON = '#C4F5DE';
const ACTIVE_TEXT = '#FFFFFF';
const INACTIVE_COLOR = 'rgba(226, 238, 231, 0.80)';

function buildWavePath(width: number, cx: number, yOffset = 0): string {
  const x0 = PAD_SIDE;
  const x1 = width - PAD_SIDE;
  const yTop = PAD_TOP + yOffset;
  const yBot = yTop + BAR_HEIGHT;
  const r = Math.min(CORNER_R, BAR_HEIGHT / 2);

  const safeMin = x0 + r + 8;
  const safeMax = x1 - r - 8;
  const clampedCx = Math.max(safeMin, Math.min(safeMax, cx));
  const availHalf = Math.min(WAVE_HALF, clampedCx - (x0 + r), x1 - r - clampedCx);

  const wL = clampedCx - availHalf;
  const wR = clampedCx + availHalf;
  const crestY = yTop - WAVE_HEIGHT;

  return [
    `M ${x0 + r} ${yTop}`,
    `L ${wL} ${yTop}`,
    `C ${wL + availHalf * 0.48} ${yTop}, ${clampedCx - availHalf * 0.42} ${crestY}, ${clampedCx} ${crestY}`,
    `C ${clampedCx + availHalf * 0.42} ${crestY}, ${wR - availHalf * 0.48} ${yTop}, ${wR} ${yTop}`,
    `L ${x1 - r} ${yTop}`,
    `A ${r} ${r} 0 0 1 ${x1} ${yTop + r}`,
    `L ${x1} ${yBot - r}`,
    `A ${r} ${r} 0 0 1 ${x1 - r} ${yBot}`,
    `L ${x0 + r} ${yBot}`,
    `A ${r} ${r} 0 0 1 ${x0} ${yBot - r}`,
    `L ${x0} ${yTop + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${yTop}`,
    'Z',
  ].join(' ');
}

function buildCrestHighlightPath(width: number, cx: number): string {
  const x0 = PAD_SIDE;
  const x1 = width - PAD_SIDE;
  const yTop = PAD_TOP;
  const r = Math.min(CORNER_R, BAR_HEIGHT / 2);

  const clampedCx = Math.max(x0 + r + 8, Math.min(x1 - r - 8, cx));
  const availHalf = Math.min(WAVE_HALF, clampedCx - (x0 + r), x1 - r - clampedCx);

  const wL = clampedCx - availHalf;
  const wR = clampedCx + availHalf;
  const crestY = yTop - WAVE_HEIGHT;

  return [
    `M ${wL} ${yTop}`,
    `C ${wL + availHalf * 0.48} ${yTop}, ${clampedCx - availHalf * 0.42} ${crestY}, ${clampedCx} ${crestY}`,
    `C ${clampedCx + availHalf * 0.42} ${crestY}, ${wR - availHalf * 0.48} ${yTop}, ${wR} ${yTop}`,
  ].join(' ');
}

function getTabIcon(routeName: string, color: string, focused: boolean) {
  const strokeWidth = focused ? 2.3 : 1.85;
  const size = focused ? 21 : 20;
  switch (routeName) {
    case 'index':
      return <Home size={size} color={color} strokeWidth={strokeWidth} />;
    case 'tasks':
      return <ListChecks size={size} color={color} strokeWidth={strokeWidth} />;
    case 'budget':
      return <Wallet size={size} color={color} strokeWidth={strokeWidth} />;
    case 'vendors':
      return <Store size={size} color={color} strokeWidth={strokeWidth} />;
    case 'profile':
      return <UserRound size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <Home size={size} color={color} strokeWidth={strokeWidth} />;
  }
}

/**
 * Isolated SVG wave layer so spring frames only re-render the SVG perimeter,
 * never the 5 tab buttons and labels.
 */
function AnimatedWaveBackdrop({
  svgWidth,
  svgHeight,
  animX,
  initialX,
}: {
  svgWidth: number;
  svgHeight: number;
  animX: Animated.Value;
  initialX: number;
}) {
  const [cx, setCx] = useState(initialX);
  const lastCxRef = useRef(initialX);

  // Sync only when bar width initializes or resizes; tab switches animate smoothly via animX
  useEffect(() => {
    lastCxRef.current = initialX;
    setCx(initialX);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svgWidth]);

  useEffect(() => {
    const id = animX.addListener(({ value }) => {
      // Skip sub-pixel spring tail frames to avoid redundant SVG path rebuilds on JS thread.
      if (Math.abs(value - lastCxRef.current) < 0.6) return;
      lastCxRef.current = value;
      setCx(value);
    });
    return () => {
      animX.removeListener(id);
    };
  }, [animX]);

  if (svgWidth <= 0) return null;

  const wavePath = buildWavePath(svgWidth, cx);
  const shadowPath = buildWavePath(svgWidth, cx, 5);
  const crestPath = buildCrestHighlightPath(svgWidth, cx);
  const glowCenterX = Math.max(
    PAD_SIDE + CORNER_R + 8,
    Math.min(svgWidth - PAD_SIDE - CORNER_R - 8, cx)
  );

  return (
    <Svg
      width={svgWidth}
      height={svgHeight}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient
          id="waveAura"
          cx={`${glowCenterX}`}
          cy={`${PAD_TOP + 2}`}
          r="38"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor={GLOW_COLOR} stopOpacity="0.28" />
          <Stop offset="1" stopColor={GLOW_COLOR} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Contour-hugging drop shadow (clean on both Android & iOS, zero box artifact) */}
      <Path d={shadowPath} fill="#0B1913" fillOpacity={0.28} />

      {/* Main capsule fill + soft outer glow */}
      <Path
        d={wavePath}
        fill={BAR_FILL}
        fillOpacity={0.97}
        stroke={GLOW_COLOR}
        strokeOpacity={0.22}
        strokeWidth={6}
        strokeLinejoin="round"
      />

      {/* Soft aura under the active wave crest */}
      <Path d={wavePath} fill="url(#waveAura)" />

      {/* Crisp thin perimeter line */}
      <Path
        d={wavePath}
        fill="none"
        stroke={GLOW_COLOR}
        strokeOpacity={0.55}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />

      {/* Luminous active crest highlight */}
      <Path
        d={crestPath}
        fill="none"
        stroke={ACTIVE_ICON}
        strokeOpacity={0.96}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function NeonWaveTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [svgWidth, setSvgWidth] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const reduceMotion = useReduceMotion();

  const animX = useRef(new Animated.Value(0)).current;
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const count = state.routes.length;
  const innerWidth = Math.max(0, svgWidth - TAB_INSET * 2);
  const tabWidth = count > 0 ? innerWidth / count : 0;
  const targetX = tabWidth > 0 ? TAB_INSET + tabWidth * state.index + tabWidth / 2 : 0;

  useEffect(() => {
    if (targetX <= 0) return;
    if (!hasInitializedRef.current || reduceMotion) {
      hasInitializedRef.current = true;
      animX.setValue(targetX);
      return;
    }
    const spring = Animated.spring(animX, {
      toValue: targetX,
      damping: 18,
      stiffness: 190,
      mass: 0.78,
      useNativeDriver: false,
    });
    spring.start();
    return () => {
      spring.stop();
    };
  }, [targetX, reduceMotion, animX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextW = Math.round(e.nativeEvent.layout.width);
    if (nextW > 0 && nextW !== svgWidth) {
      const iw = Math.max(0, nextW - TAB_INSET * 2);
      const tw = count > 0 ? iw / count : 0;
      const initX = TAB_INSET + tw * state.index + tw / 2;
      animX.setValue(initX);
      setSvgWidth(nextW);
    }
  };

  if (keyboardOpen) return null;

  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 10);
  const svgHeight = PAD_TOP + BAR_HEIGHT + PAD_BOTTOM;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.outerWrap, { paddingBottom: bottomOffset }]}
    >
      <View
        style={[styles.barContainer, { height: svgHeight, opacity: svgWidth > 0 ? 1 : 0 }]}
        onLayout={handleLayout}
      >
        <AnimatedWaveBackdrop
          svgWidth={svgWidth}
          svgHeight={svgHeight}
          animX={animX}
          initialX={targetX || svgWidth / 2}
        />

        <View style={[styles.tabsRow, { top: PAD_TOP, height: BAR_HEIGHT }]}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const { options } = descriptors[route.key];
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                triggerHaptic('selection');
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                style={({ pressed }) => [styles.tabItem, pressed && styles.tabPressed]}
              >
                <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
                  {getTabIcon(route.name, focused ? ACTIVE_ICON : INACTIVE_COLOR, focused)}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    { color: focused ? ACTIVE_TEXT : INACTIVE_COLOR },
                    focused && styles.tabLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  barContainer: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH - 12,
    position: 'relative',
  },
  tabsRow: {
    position: 'absolute',
    left: TAB_INSET,
    right: TAB_INSET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    height: '100%',
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabPressed: {
    opacity: 0.72,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 26,
  },
  iconBoxActive: {
    transform: [{ translateY: -6 }],
  },
  tabLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 13,
  },
  tabLabelActive: {
    fontFamily: Fonts.bold,
    transform: [{ translateY: -2 }],
  },
});
