import { useRouter } from 'expo-router';
import { Eye, EyeOff, Heart } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { AppButton, AppInput, ErrorBanner, StatusBadge } from '@/components/UI';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import { isValidEmail } from '@/utils/format';

export default function LoginScreen() {
  const router = useRouter();
  const { state, isCloudEnabled, loginAccount } = useWedding();
  const [email, setEmail] = useState(state.user?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const handleLogin = async () => {
    const next: typeof errors = {};
    if (!isValidEmail(email)) next.email = 'Masukkan alamat email yang valid.';
    if (password.length < 6) next.password = 'Kata sandi minimal 6 karakter.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSubmitting(true);
    const res = await loginAccount(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }

    setErrors({});
    if (state.wedding) router.replace('/(tabs)');
    else router.replace('/(auth)/setup');
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxl}>
      <View style={styles.hero}>
        <View style={styles.logoBox}>
          <Heart size={28} color="#FFFFFF" fill={Colors.heroAccent} strokeWidth={1.6} />
        </View>
        <Text style={Typography.h1}>Selamat Datang</Text>
        <Text style={[Typography.body, styles.subtitle]}>
          Masuk untuk melanjutkan rencana hari bahagia Anda.
        </Text>
        <View style={styles.modePill}>
          <StatusBadge
            label={isCloudEnabled ? 'Sinkronisasi Cloud Aktif' : 'Penyimpanan Lokal Perangkat'}
            tone={isCloudEnabled ? 'success' : 'sage'}
          />
        </View>
      </View>

      {errors.form ? (
        <ErrorBanner
          message={errors.form}
          onDismiss={() => setErrors((p) => ({ ...p, form: undefined }))}
        />
      ) : null}

      <AppInput
        label="Alamat Email"
        placeholder="nama@email.com"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
      />

      <View style={styles.passwordWrap}>
        <AppInput
          label="Kata Sandi"
          placeholder="Masukkan kata sandi"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
          }}
          secureTextEntry={!showPassword}
          error={errors.password}
        />
        <Pressable
          onPress={() => setShowPassword((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          style={styles.eyeBtn}
        >
          {showPassword ? (
            <EyeOff size={20} color={Colors.textSecondary} strokeWidth={2} />
          ) : (
            <Eye size={20} color={Colors.textSecondary} strokeWidth={2} />
          )}
        </Pressable>
      </View>

      <AppButton
        label="Masuk ke Wedding Planner"
        loading={submitting}
        onPress={() => void handleLogin()}
        style={styles.submitBtn}
      />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Belum punya akun?</Text>
        <AppButton
          label="Daftar Sekarang"
          variant="text"
          fullWidth={false}
          onPress={() => router.replace('/(auth)/register')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.xxl,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    backgroundColor: Colors.heroBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  subtitle: {
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
  },
  modePill: {
    marginTop: Spacing.md,
  },
  passwordWrap: {
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: 6,
    top: 28,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    marginTop: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    gap: 2,
  },
  footerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
