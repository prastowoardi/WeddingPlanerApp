import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

// Shared module-level reduce-motion state so mounting 20+ controls uses one OS listener.
let cachedReduceMotion = false;
let listenerInitialized = false;
let receivedLiveEvent = false;
let removeListenerSub: { remove?: () => void } | null = null;
const subscribers = new Set<(val: boolean) => void>();

function ensureReduceMotionListener() {
  if (listenerInitialized) return;
  listenerInitialized = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then((enabled) => {
      if (receivedLiveEvent) return;
      cachedReduceMotion = Boolean(enabled);
      subscribers.forEach((cb) => cb(cachedReduceMotion));
    })
    .catch(() => {});
  removeListenerSub?.remove?.();
  removeListenerSub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
    receivedLiveEvent = true;
    cachedReduceMotion = Boolean(enabled);
    subscribers.forEach((cb) => cb(cachedReduceMotion));
  }) ?? null;
}

export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(cachedReduceMotion);

  useEffect(() => {
    ensureReduceMotionListener();
    setReduceMotion(cachedReduceMotion);
    subscribers.add(setReduceMotion);
    return () => {
      subscribers.delete(setReduceMotion);
    };
  }, []);

  return reduceMotion;
}

export function triggerHaptic(kind: 'light' | 'selection' | 'success' = 'selection') {
  if (Platform.OS === 'web') return;
  if (kind === 'selection') {
    void Haptics.selectionAsync().catch(() => {});
  } else if (kind === 'success') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

/**
 * Calm editorial entrance animation (subtle fade + short rise).
 * Runs once on mount and stops cleanly when reduce-motion is enabled.
 */
export function AnimatedEntrance({
  children,
  delay = 0,
  offsetY = 10,
  duration = 260,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  offsetY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [delay, duration, progress, reduceMotion]);

  const animStyle = reduceMotion
    ? undefined
    : {
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [offsetY, 0],
            }),
          },
        ],
      };

  return <Animated.View style={[style, animStyle]}>{children}</Animated.View>;
}

/**
 * Tactile spring-scaled pressable for cards and tiles.
 * Pass outer flex/width/margin layout via `containerStyle` so grid/row sizing applies to the Pressable.
 */
export function PressableScale({
  children,
  style,
  containerStyle,
  scaleTo = 0.97,
  haptic,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableProps & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'light' | 'selection' | 'success' | false;
}) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const activeAnim = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      activeAnim.current?.stop();
      scale.setValue(1);
    }
    return () => {
      activeAnim.current?.stop();
    };
  }, [reduceMotion, scale]);

  const handleIn: PressableProps['onPressIn'] = (e) => {
    if (!disabled && !reduceMotion) {
      activeAnim.current?.stop();
      activeAnim.current = Animated.spring(scale, {
        toValue: scaleTo,
        speed: 40,
        bounciness: 0,
        useNativeDriver: true,
      });
      activeAnim.current.start();
    }
    onPressIn?.(e);
  };

  const handleOut: PressableProps['onPressOut'] = (e) => {
    if (!reduceMotion) {
      activeAnim.current?.stop();
      activeAnim.current = Animated.spring(scale, {
        toValue: 1,
        speed: 28,
        bounciness: 5,
        useNativeDriver: true,
      });
      activeAnim.current.start();
    }
    onPressOut?.(e);
  };

  const handlePress: PressableProps['onPress'] = (e) => {
    if (haptic) triggerHaptic(haptic);
    onPress?.(e);
  };

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={handleIn}
      onPressOut={handleOut}
      onPress={handlePress}
      style={containerStyle}
    >
      <Animated.View style={[style, !reduceMotion && { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Subtle pop feedback when a task/checkbox/favorite state toggles.
 */
export function AnimatedCheckPop({
  checked,
  children,
  style,
}: {
  checked: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.76);
    const anim = Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 180,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [checked, reduceMotion, scale]);

  return <Animated.View style={[style, !reduceMotion && { transform: [{ scale }] }]}>{children}</Animated.View>;
}
