import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { AppButton, AppInput, ErrorBanner, PageHeader, StatusBadge } from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import { isValidEmail } from '@/utils/format';

export default function RegisterScreen() {
  const router = useRouter();
  const { isCloudEnabled, registerAccount } = useWedding();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Nama lengkap wajib diisi.';
    if (!isValidEmail(email)) next.email = 'Masukkan alamat email yang valid.';
    if (password.length < 6) next.password = 'Kata sandi minimal 6 karakter.';
    if (confirmPassword !== password) next.confirmPassword = 'Konfirmasi kata sandi tidak sama.';
    if (!agreed) next.agreed = 'Setujui ketentuan penyimpanan data untuk melanjutkan.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setInfoMsg('');
    setSubmitting(true);
    const res = await registerAccount(fullName, email, password);
    setSubmitting(false);

    if (!res.ok) {
      if (res.needsEmailConfirmation) {
        setErrors({});
        setInfoMsg(res.error || 'Pendaftaran berhasil! Cek email Anda untuk konfirmasi.');
        return;
      }
      setErrors({ form: res.error || 'Pendaftaran gagal.' });
      return;
    }

    router.replace('/(auth)/setup');
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Buat Akun"
        subtitle={
          isCloudEnabled
            ? 'Akun terhubung ke Supabase untuk sinkronisasi 2 HP.'
            : 'Mulai ruang kerja lokal di perangkat ini.'
        }
        onBack={() => router.replace('/(auth)/login')}
      />

      <View style={styles.badgeWrap}>
        <StatusBadge
          label={isCloudEnabled ? 'Cloud Realtime Aktif' : 'Mode Lokal'}
          tone={isCloudEnabled ? 'success' : 'sage'}
        />
      </View>

      {infoMsg ? (
        <View style={{ backgroundColor: Colors.successBg, borderColor: '#BDD0C2', borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.lg }}>
          <Text style={[Typography.caption, { color: Colors.successText }]}>{infoMsg}</Text>
        </View>
      ) : null}

      {errors.form ? (
        <ErrorBanner
          message={errors.form}
          onDismiss={() => setErrors((p) => ({ ...p, form: '' }))}
        />
      ) : null}

      <AppInput
        label="Nama Lengkap"
        placeholder="Nama Anda"
        value={fullName}
        onChangeText={(t) => {
          setFullName(t);
          if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
        }}
        error={errors.fullName}
      />

      <AppInput
        label="Alamat Email"
        placeholder="nama@email.com"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((p) => ({ ...p, email: '' }));
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
      />

      <AppInput
        label="Kata Sandi"
        placeholder="Minimal 6 karakter"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors((p) => ({ ...p, password: '' }));
        }}
        secureTextEntry
        error={errors.password}
      />

      <AppInput
        label="Konfirmasi Kata Sandi"
        placeholder="Ulangi kata sandi"
        value={confirmPassword}
        onChangeText={(t) => {
          setConfirmPassword(t);
          if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
        }}
        secureTextEntry
        error={errors.confirmPassword}
      />

      <Pressable
        onPress={() => {
          setAgreed((prev) => !prev);
          if (errors.agreed) setErrors((p) => ({ ...p, agreed: '' }));
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        style={styles.checkboxRow}
      >
        <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
          {agreed ? <Check size={14} color="#FFFFFF" strokeWidth={2.8} /> : null}
        </View>
        <Text style={styles.checkboxText}>
          {isCloudEnabled
            ? 'Saya menyetujui penyimpanan data pernikahan saya di Supabase dan cache perangkat.'
            : 'Saya memahami bahwa data akun ini disimpan secara lokal di perangkat ini.'}
        </Text>
      </Pressable>
      {errors.agreed ? (
        <Text style={styles.agreeError} accessibilityRole="alert">
          {errors.agreed}
        </Text>
      ) : null}

      <AppButton
        label="Buat Akun"
        loading={submitting}
        onPress={() => void handleSubmit()}
        style={styles.submitBtn}
      />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Sudah punya akun?</Text>
        <AppButton
          label="Masuk"
          variant="text"
          fullWidth={false}
          onPress={() => router.replace('/(auth)/login')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeWrap: {
    marginBottom: Spacing.lg,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primaryButton,
    borderColor: Colors.primaryButton,
  },
  checkboxText: {
    ...Typography.caption,
    color: Colors.textPrimary,
    flex: 1,
  },
  agreeError: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.errorText,
    marginBottom: Spacing.md,
  },
  submitBtn: {
    marginTop: Spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
  },
  footerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
