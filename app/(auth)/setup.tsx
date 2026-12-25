import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, Check, Users } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { AppButton, AppInput, Card, Chip, ErrorBanner, PageHeader } from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { WeddingType } from '@/types/wedding';
import { addDaysIso, formatNumberInput, isValidIsoDate, parseCurrencyInput, toIsoDate } from '@/utils/format';

const WEDDING_TYPES: WeddingType[] = ['Intimate', 'Modern', 'Tradisional', 'Outdoor', 'Resepsi Besar'];

export default function WeddingSetupScreen() {
  const router = useRouter();
  const { state, isCloudEnabled, saveWeddingSetup, joinWorkspaceByCode } = useWedding();
  const isEditing = Boolean(state.wedding);

  const defaultDate = state.wedding?.weddingDate ?? addDaysIso(toIsoDate(new Date()), 180);
  const [brideName, setBrideName] = useState(state.wedding?.brideName ?? '');
  const [groomName, setGroomName] = useState(state.wedding?.groomName ?? '');
  const [weddingDate, setWeddingDate] = useState(defaultDate);
  const [location, setLocation] = useState(state.wedding?.location ?? '');
  const [budgetRaw, setBudgetRaw] = useState(
    state.wedding ? formatNumberInput(String(state.wedding.estimatedBudget)) : ''
  );
  const [weddingType, setWeddingType] = useState<WeddingType>(state.wedding?.weddingType ?? 'Modern');
  const [couplePhotoUri, setCouplePhotoUri] = useState<string | undefined>(
    state.wedding?.couplePhotoUri
  );
  const [loadChecklist, setLoadChecklist] = useState(!isEditing);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [saving, setSaving] = useState(false);
  const [joinError, setJoinError] = useState('');

  const pickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setCouplePhotoUri(res.assets[0].uri);
      }
    } catch {
      setErrors((p) => ({ ...p, photo: 'Gagal membuka galeri perangkat.' }));
    }
  };

  const handleJoin = async () => {
    if (joining || saving) return;
    setJoinError('');
    setJoining(true);
    const res = await joinWorkspaceByCode(joinCode);
    setJoining(false);
    if (!res.ok) {
      setJoinError(res.error || 'Gagal bergabung ke workspace.');
      return;
    }
    if (res.hasWedding) router.replace('/(tabs)');
    else setJoinError('Berhasil bergabung, silakan lengkapi detail pernikahan Anda.');
  };

  const handleSave = async () => {
    if (saving || joining) return;
    const next: Record<string, string> = {};
    if (!brideName.trim()) next.brideName = 'Nama calon pengantin wanita wajib diisi.';
    if (!groomName.trim()) next.groomName = 'Nama calon pengantin pria wajib diisi.';
    if (!isValidIsoDate(weddingDate)) next.weddingDate = 'Gunakan format tanggal YYYY-MM-DD yang valid.';
    if (!location.trim()) next.location = 'Lokasi acara wajib diisi.';
    const budget = parseCurrencyInput(budgetRaw);
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSaving(true);
    const res = await saveWeddingSetup(
      {
        brideName: brideName.trim(),
        groomName: groomName.trim(),
        weddingDate: weddingDate.trim(),
        location: location.trim(),
        estimatedBudget: budget,
        weddingType,
        couplePhotoUri,
      },
      loadChecklist
    );
    setSaving(false);

    if (!res.ok) {
      setErrors({ photo: res.error || 'Gagal menyimpan detail pernikahan.' });
      return;
    }

    if (isEditing) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title={isEditing ? 'Info Pernikahan' : 'Atur Pernikahan Anda'}
        subtitle="Detail ini dipakai untuk hitung mundur, anggaran, dan undangan digital."
        onBack={isEditing ? () => router.back() : undefined}
      />

      {!isEditing && isCloudEnabled ? (
        <Card tone="sage" elevated={false} style={styles.joinCard}>
          <View style={styles.joinHeader}>
            <Users size={18} color={Colors.primaryDark} strokeWidth={2.2} />
            <Text style={Typography.bodyMedium}>Punya kode undangan dari pasangan?</Text>
          </View>
          <AppInput
            label="Kode Undangan Workspace"
            placeholder="WP-XXXXXX"
            value={joinCode}
            onChangeText={(t) => {
              setJoinCode(t.toUpperCase());
              if (joinError) setJoinError('');
            }}
            autoCapitalize="characters"
            error={joinError || undefined}
            containerStyle={styles.joinInput}
          />
          <AppButton
            label="Gabung Workspace Pasangan"
            loading={joining}
            onPress={() => void handleJoin()}
            variant="secondary"
          />
        </Card>
      ) : null}

      {errors.photo ? (
        <ErrorBanner
          message={errors.photo}
          onDismiss={() => setErrors((p) => ({ ...p, photo: '' }))}
        />
      ) : null}

      <Pressable
        onPress={() => void pickPhoto()}
        accessibilityRole="button"
        accessibilityLabel="Pilih foto pasangan"
        style={styles.photoPicker}
      >
        {couplePhotoUri ? (
          <Image source={{ uri: couplePhotoUri }} style={styles.photoImg} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Camera size={24} color={Colors.primaryDark} strokeWidth={1.9} />
          </View>
        )}
        <View style={styles.photoCopy}>
          <Text style={Typography.bodyMedium}>Foto Pasangan (Opsional)</Text>
          <Text style={Typography.caption}>
            {couplePhotoUri ? 'Ketuk untuk mengganti foto.' : 'Pilih dari galeri perangkat.'}
          </Text>
        </View>
      </Pressable>

      <AppInput
        label="Nama Pengantin Wanita"
        placeholder="Nama calon pengantin wanita"
        value={brideName}
        onChangeText={(t) => {
          setBrideName(t);
          if (errors.brideName) setErrors((p) => ({ ...p, brideName: '' }));
        }}
        error={errors.brideName}
      />

      <AppInput
        label="Nama Pengantin Pria"
        placeholder="Nama calon pengantin pria"
        value={groomName}
        onChangeText={(t) => {
          setGroomName(t);
          if (errors.groomName) setErrors((p) => ({ ...p, groomName: '' }));
        }}
        error={errors.groomName}
      />

      <AppInput
        label="Tanggal Pernikahan (YYYY-MM-DD)"
        placeholder="2027-04-24"
        value={weddingDate}
        onChangeText={(t) => {
          setWeddingDate(t);
          if (errors.weddingDate) setErrors((p) => ({ ...p, weddingDate: '' }));
        }}
        error={errors.weddingDate}
        hint="Format tahun-bulan-tanggal, misalnya 2027-04-24."
      />

      <AppInput
        label="Kota / Lokasi Acara"
        placeholder="Contoh: Jakarta Selatan"
        value={location}
        onChangeText={(t) => {
          setLocation(t);
          if (errors.location) setErrors((p) => ({ ...p, location: '' }));
        }}
        error={errors.location}
      />

      <AppInput
        label="Estimasi Anggaran (Rp)"
        placeholder="Contoh: 100.000.000"
        value={budgetRaw}
        onChangeText={(t) => setBudgetRaw(formatNumberInput(t))}
        keyboardType="number-pad"
        hint="Boleh diisi 0 dan diubah nanti."
      />

      <Text style={styles.sectionLabel}>Konsep Pernikahan</Text>
      <View style={styles.chipWrap}>
        {WEDDING_TYPES.map((type) => (
          <Chip
            key={type}
            label={type}
            active={weddingType === type}
            onPress={() => setWeddingType(type)}
          />
        ))}
      </View>

      {!isEditing ? (
        <Pressable
          onPress={() => setLoadChecklist((prev) => !prev)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: loadChecklist }}
          style={styles.checkboxRow}
        >
          <View style={[styles.checkbox, loadChecklist && styles.checkboxChecked]}>
            {loadChecklist ? <Check size={14} color="#FFFFFF" strokeWidth={2.8} /> : null}
          </View>
          <Text style={styles.checkboxText}>
            Isi 8 tugas template checklist awal (bisa diedit atau dihapus).
          </Text>
        </Pressable>
      ) : null}

      <AppButton
        label={isEditing ? 'Simpan Perubahan' : 'Simpan & Buka Dashboard'}
        loading={saving}
        onPress={() => void handleSave()}
        style={styles.submitBtn}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  joinCard: {
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  joinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  joinInput: {
    marginBottom: Spacing.sm,
  },
  photoPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  photoPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BDD0C2',
  },
  photoImg: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
  },
  photoCopy: {
    flex: 1,
  },
  sectionLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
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
  submitBtn: {
    marginTop: Spacing.xs,
  },
});
