import { AlertCircle, ArrowLeft, Plus, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { triggerHaptic, useReduceMotion } from '@/components/Motion';

import {
  Colors,
  Fonts,
  MIN_TOUCH_TARGET,
  Radius,
  Shadows,
  Spacing,
  Typography,
} from '@/constants/theme';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger' | 'hero';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  containerStyle?: ViewStyle;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  containerStyle,
  icon,
  fullWidth = true,
  accessibilityLabel,
}: AppButtonProps) {
  const isDisabled = disabled || loading;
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

  const animateTo = (val: number, bounciness: number) => {
    if (reduceMotion) return;
    activeAnim.current?.stop();
    activeAnim.current = Animated.spring(scale, {
      toValue: val,
      speed: val < 1 ? 42 : 28,
      bounciness,
      useNativeDriver: true,
    });
    activeAnim.current.start();
  };

  return (
    <Animated.View
      style={[
        fullWidth ? styles.fullWidth : styles.inlineWidth,
        containerStyle,
        !reduceMotion && { transform: [{ scale }] },
      ]}
    >
      <Pressable
        onPress={() => {
          if (!isDisabled) triggerHaptic('light');
          onPress();
        }}
        onPressIn={() => {
          if (!isDisabled) animateTo(0.965, 0);
        }}
        onPressOut={() => animateTo(1, 5)}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={({ pressed }) => [
          styles.buttonBase,
          fullWidth ? styles.fullWidth : styles.inlineWidth,
          variant === 'primary' && styles.btnPrimary,
          variant === 'secondary' && styles.btnSecondary,
          variant === 'text' && styles.btnText,
          variant === 'danger' && styles.btnDanger,
          variant === 'hero' && styles.btnHero,
          pressed && !isDisabled && variant === 'primary' && styles.btnPrimaryPressed,
          pressed && !isDisabled && variant !== 'primary' && styles.btnOtherPressed,
          isDisabled && variant !== 'text' && styles.btnDisabled,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={
              variant === 'primary' || variant === 'danger'
                ? '#FFFFFF'
                : variant === 'hero'
                  ? Colors.heroBg
                  : Colors.primaryDark
            }
          />
        ) : (
          <View style={styles.buttonContent}>
            {icon}
            <Text
              style={[
                styles.buttonLabel,
                variant === 'primary' && styles.labelOnDark,
                variant === 'danger' && styles.labelOnDark,
                variant === 'secondary' && styles.labelSecondary,
                variant === 'text' && styles.labelText,
                variant === 'hero' && styles.labelHero,
                isDisabled && styles.labelDisabled,
              ]}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

interface AppInputProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  containerStyle?: ViewStyle;
}

export function AppInput({
  label,
  error,
  hint,
  containerStyle,
  multiline,
  editable = true,
  style,
  ...rest
}: AppInputProps) {
  const [focused, setFocused] = React.useState(false);

  return (
    <View style={[styles.inputGroup, containerStyle]}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        {...rest}
        editable={editable}
        multiline={multiline}
        placeholderTextColor={Colors.textSecondary}
        accessibilityLabel={label}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          focused && styles.inputFocused,
          Boolean(error) && styles.inputError,
          !editable && styles.inputDisabled,
          style,
        ]}
      />
      {error ? (
        <Text style={styles.errorText} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hintText}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  elevated = true,
  tone = 'surface',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  tone?: 'surface' | 'hero' | 'sage' | 'rose' | 'muted';
}) {
  return (
    <View
      style={[
        styles.card,
        tone === 'hero' && styles.cardHero,
        tone === 'sage' && styles.cardSage,
        tone === 'rose' && styles.cardRose,
        tone === 'muted' && styles.cardMuted,
        elevated && tone === 'surface' && Shadows.card,
        elevated && tone === 'hero' && Shadows.hero,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'error' | 'info' | 'sage' | 'rose' | 'neutral' | 'hero';
}) {
  const bgMap = {
    success: Colors.successBg,
    warning: Colors.warningBg,
    error: Colors.errorBg,
    info: Colors.infoBg,
    sage: Colors.primaryLight,
    rose: Colors.accentSoft,
    neutral: Colors.surfaceMuted,
    hero: Colors.heroSubBg,
  };
  const fgMap = {
    success: Colors.successText,
    warning: Colors.warningText,
    error: Colors.errorText,
    info: Colors.infoText,
    sage: Colors.primaryLightText,
    rose: Colors.accentText,
    neutral: Colors.textSecondary,
    hero: Colors.heroAccent,
  };

  return (
    <View style={[styles.badge, { backgroundColor: bgMap[tone] }]}>
      <Text style={[styles.badgeText, { color: fgMap[tone] }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({
  percent,
  secondaryPercent = 0,
  color = Colors.primary,
  secondaryColor = Colors.warning,
  trackColor = Colors.progressTrack,
  height = 8,
  accessibilityLabel,
}: {
  percent: number;
  secondaryPercent?: number;
  color?: string;
  secondaryColor?: string;
  trackColor?: string;
  height?: number;
  accessibilityLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const clampedSecondary = Math.max(0, Math.min(100 - clamped, Math.round(secondaryPercent)));
  const reduceMotion = useReduceMotion();
  const animPrimary = useRef(new Animated.Value(clamped)).current;
  const animSecondary = useRef(new Animated.Value(clampedSecondary)).current;

  useEffect(() => {
    if (reduceMotion) {
      animPrimary.setValue(clamped);
      animSecondary.setValue(clampedSecondary);
      return;
    }
    const anim = Animated.parallel([
      Animated.timing(animPrimary, {
        toValue: clamped,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(animSecondary, {
        toValue: clampedSecondary,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [clamped, clampedSecondary, reduceMotion, animPrimary, animSecondary]);

  const primaryWidth = animPrimary.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });
  const secondaryWidth = animSecondary.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[styles.progressTrack, { height, backgroundColor: trackColor }]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? `Progres ${clamped} persen`}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
    >
      <View style={styles.progressRow}>
        <Animated.View style={[styles.progressFill, { width: primaryWidth, backgroundColor: color }]} />
        {clampedSecondary > 0 ? (
          <Animated.View
            style={[
              styles.progressFill,
              { width: secondaryWidth, backgroundColor: secondaryColor },
            ]}
          />
        ) : null}
      </View>
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      onPress={() => {
        triggerHaptic('selection');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && (reduceMotion ? styles.btnOtherPressed : styles.chipPressed),
      ]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function FAB({
  label,
  onPress,
  accessibilityLabel,
  aboveTabBar = false,
}: {
  label?: string;
  onPress: () => void;
  accessibilityLabel: string;
  aboveTabBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      animRef.current?.stop();
      scale.setValue(1);
    }
    return () => {
      animRef.current?.stop();
    };
  }, [reduceMotion, scale]);

  const animateFab = (toValue: number, speed: number, bounciness: number) => {
    if (reduceMotion) return;
    animRef.current?.stop();
    animRef.current = Animated.spring(scale, {
      toValue,
      speed,
      bounciness,
      useNativeDriver: true,
    });
    animRef.current.start();
  };

  const bottom = aboveTabBar
    ? Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 12) + 96
    : Math.max(insets.bottom, Spacing.lg);
  return (
    <Animated.View style={[styles.fabWrap, { bottom }, !reduceMotion && { transform: [{ scale }] }]}>
      <Pressable
        onPress={() => {
          triggerHaptic('light');
          onPress();
        }}
        onPressIn={() => animateFab(0.92, 44, 0)}
        onPressOut={() => animateFab(1, 26, 7)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.fab,
          label ? styles.fabExtended : styles.fabCircle,
          Shadows.floating,
          pressed && styles.btnPrimaryPressed,
        ]}
      >
        <Plus size={20} color="#FFFFFF" strokeWidth={2.4} />
        {label ? <Text style={styles.fabLabel}>{label}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}) {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIcon}>{icon}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {actionLabel && onAction ? (
        <AppButton
          label={actionLabel}
          onPress={onAction}
          fullWidth={false}
          containerStyle={styles.emptyBtn}
        />
      ) : null}
      {secondaryActionLabel && onSecondaryAction ? (
        <AppButton
          label={secondaryActionLabel}
          variant="secondary"
          onPress={onSecondaryAction}
          fullWidth={false}
          containerStyle={styles.emptySecondaryBtn}
        />
      ) : null}
    </View>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  onDismiss,
}: {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}) {
  return (
    <View style={styles.errorBanner} accessibilityRole="alert">
      <View style={styles.errorBannerRow}>
        <View style={styles.errorIconWrap}>
          <AlertCircle size={18} color={Colors.errorText} strokeWidth={2.2} />
        </View>
        <Text style={styles.errorBannerText}>{message}</Text>
        {onDismiss ? (
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel="Tutup pesan error"
            style={({ pressed }) => [styles.errorCloseBtn, pressed && styles.btnOtherPressed]}
          >
            <X size={16} color={Colors.errorText} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>
      {onRetry ? (
        <View style={styles.errorBannerActions}>
          <Pressable onPress={onRetry} accessibilityRole="button" style={styles.errorActionBtn}>
            <Text style={styles.errorActionText}>Coba lagi</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={({ pressed }) => [styles.iconBtn, styles.backBtn, pressed && styles.btnOtherPressed]}
          >
            <ArrowLeft size={20} color={Colors.textPrimary} strokeWidth={2.2} />
          </Pressable>
        ) : null}
        <View style={styles.headerTitles}>
          <Text style={Typography.h2} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[Typography.caption, styles.headerSubtitle]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function SectionLabel({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionLabelRow}>
      <Text style={styles.sectionLabelText}>{title}</Text>
      {action}
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  badgeCount,
  style,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  badgeCount?: number;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.btnOtherPressed, style]}
    >
      {icon}
      {badgeCount && badgeCount > 0 ? (
        <View style={styles.iconBadge}>
          <Text style={styles.iconBadgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function BottomSheet({
  visible,
  onClose,
  title,
  footer,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [rendered, setRendered] = useState(visible);
  const renderedRef = useRef(visible);
  const [sheetHeight, setSheetHeight] = useState(() => Math.round(Dimensions.get('window').height * 0.75));
  const [measured, setMeasured] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    if (visible) {
      renderedRef.current = true;
      setRendered(true);
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }
      progress.setValue(0);
      anim = Animated.timing(progress, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      anim.start();
    } else if (renderedRef.current) {
      if (reduceMotion) {
        renderedRef.current = false;
        setRendered(false);
        return;
      }
      anim = Animated.timing(progress, {
        toValue: 0,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      });
      anim.start(({ finished }) => {
        if (finished) {
          renderedRef.current = false;
          setRendered(false);
        }
      });
    }
    return () => anim?.stop();
  }, [visible, reduceMotion, progress]);

  if (!rendered) return null;

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [sheetHeight, 0],
    extrapolate: 'clamp',
  });

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Tutup panel"
          />
        </Animated.View>
        <Animated.View
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 100 && (!measured || Math.abs(h - sheetHeight) > 8)) {
              setSheetHeight(h);
              setMeasured(true);
            }
          }}
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom, Spacing.lg), opacity: measured || reduceMotion ? 1 : 0 },
            !reduceMotion && { transform: [{ translateY }] },
          ]}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={Typography.h3}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              style={({ pressed }) => [styles.sheetCloseBtn, pressed && styles.btnOtherPressed]}
            >
              <X size={20} color={Colors.textPrimary} strokeWidth={2.2} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetBody}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  danger = true,
  confirmLoading = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  confirmLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const [rendered, setRendered] = useState(visible);
  const renderedRef = useRef(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    if (visible) {
      renderedRef.current = true;
      setRendered(true);
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }
      progress.setValue(0);
      anim = Animated.spring(progress, {
        toValue: 1,
        damping: 22,
        stiffness: 260,
        mass: 0.75,
        useNativeDriver: true,
      });
      anim.start();
    } else if (renderedRef.current) {
      if (reduceMotion) {
        renderedRef.current = false;
        setRendered(false);
        return;
      }
      anim = Animated.timing(progress, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      });
      anim.start(({ finished }) => {
        if (finished) {
          renderedRef.current = false;
          setRendered(false);
        }
      });
    }
    return () => anim?.stop();
  }, [visible, reduceMotion, progress]);

  if (!rendered) return null;

  const boxScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (!confirmLoading) onCancel();
      }}
      statusBarTranslucent
    >
      <View style={styles.dialogOverlay}>
        <Animated.View style={[styles.modalBackdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!confirmLoading) onCancel();
            }}
            accessibilityRole="button"
            accessibilityLabel="Tutup dialog"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.dialogBox,
            !reduceMotion && { opacity: progress, transform: [{ scale: boxScale }] },
          ]}
        >
          <Text style={Typography.h3}>{title}</Text>
          <Text style={[Typography.body, styles.dialogMsg]}>{message}</Text>
          <View style={styles.dialogActions}>
            <AppButton
              label={cancelLabel}
              variant="secondary"
              disabled={confirmLoading}
              onPress={onCancel}
              fullWidth={false}
              style={styles.dialogBtn}
            />
            <AppButton
              label={confirmLabel}
              variant={danger ? 'danger' : 'primary'}
              loading={confirmLoading}
              onPress={onConfirm}
              fullWidth={false}
              style={styles.dialogBtn}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    minHeight: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  fullWidth: {
    width: '100%',
  },
  inlineWidth: {
    alignSelf: 'flex-start',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  btnPrimary: {
    backgroundColor: Colors.primaryButton,
  },
  btnPrimaryPressed: {
    backgroundColor: Colors.primaryButtonPressed,
  },
  btnSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1.25,
    borderColor: Colors.borderStrong,
  },
  btnText: {
    backgroundColor: 'transparent',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.sm,
  },
  btnDanger: {
    backgroundColor: Colors.error,
  },
  btnHero: {
    backgroundColor: '#FFFFFF',
  },
  btnOtherPressed: {
    opacity: 0.72,
  },
  btnDisabled: {
    backgroundColor: Colors.disabledBg,
    borderColor: Colors.disabledBg,
  },
  buttonLabel: {
    ...Typography.button,
  },
  labelOnDark: {
    color: '#FFFFFF',
  },
  labelSecondary: {
    color: Colors.primaryDark,
  },
  labelText: {
    color: Colors.primaryButton,
  },
  labelHero: {
    color: Colors.heroBg,
  },
  labelDisabled: {
    color: Colors.disabledText,
  },

  inputGroup: {
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  input: {
    minHeight: 50,
    backgroundColor: Colors.surface,
    borderWidth: 1.25,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  inputFocused: {
    borderColor: Colors.primaryButton,
    borderWidth: 2,
  },
  inputError: {
    borderColor: Colors.error,
    borderWidth: 1.5,
  },
  inputDisabled: {
    backgroundColor: Colors.surfaceMuted,
    color: Colors.textSecondary,
  },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.errorText,
    marginTop: 6,
  },
  hintText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.textSecondary,
    marginTop: 6,
  },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHero: {
    backgroundColor: Colors.heroBg,
    borderColor: Colors.heroBg,
    borderRadius: Radius.xl,
  },
  cardSage: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#BDD0C2',
  },
  cardRose: {
    backgroundColor: Colors.accentSoft,
    borderColor: '#E5BFB8',
  },
  cardMuted: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
  },

  progressTrack: {
    width: '100%',
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressRow: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
  },
  progressFill: {
    height: '100%',
  },

  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.25,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.primaryButton,
    borderColor: Colors.primaryButton,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
  },

  chipPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  fabWrap: {
    position: 'absolute',
    right: Spacing.xl,
  },
  fab: {
    backgroundColor: Colors.primaryButton,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fabCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  fabExtended: {
    height: 52,
    paddingHorizontal: Spacing.xl,
    borderRadius: 26,
  },
  fabLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: '#FFFFFF',
  },

  emptyWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#BDD0C2',
  },
  emptyTitle: {
    ...Typography.h4,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyDesc: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: Spacing.lg,
  },
  emptyBtn: {
    alignSelf: 'center',
  },
  emptySecondaryBtn: {
    alignSelf: 'center',
    marginTop: Spacing.sm,
  },

  errorBanner: {
    backgroundColor: Colors.errorBg,
    borderColor: '#E7BDBD',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F7D2D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBannerText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.errorText,
  },
  errorCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBannerActions: {
    flexDirection: 'row',
    paddingLeft: 36,
    marginTop: 2,
  },
  errorActionBtn: {
    minHeight: 36,
    justifyContent: 'center',
  },
  errorActionText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.errorText,
    textDecorationLine: 'underline',
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  headerSubtitle: {
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backBtn: {
    marginLeft: -8,
  },
  iconBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: '#FFFFFF',
  },

  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  sectionLabelText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 0.6,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(22, 30, 26, 0.5)',
  },
  sheetContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    maxHeight: '90%',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sheetCloseBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  sheetBody: {
    paddingBottom: Spacing.lg,
  },
  sheetFooter: {
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },

  dialogOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  dialogBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    zIndex: 1,
    ...Shadows.floating,
  },
  dialogMsg: {
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  dialogBtn: {
    minWidth: 96,
  },
});
