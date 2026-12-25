import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Heart, ImagePlus, Images, Plus, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/Screen';
import {
  AppButton,
  AppInput,
  BottomSheet,
  Chip,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { MoodboardCategory, MoodboardItem } from '@/types/wedding';

const CATEGORIES: MoodboardCategory[] = [
  'Tema',
  'Dekorasi',
  'Busana',
  'Rias',
  'Undangan',
  'Kue',
  'Fotografi',
];

const SWATCHES = ['#EAF0E7', '#A5B59E', '#D9B8B2', '#F5F2EC', '#E6EEF4', '#FAF0DC'];

export default function InspirationScreen() {
  const router = useRouter();
  const { state, addMoodboard, toggleMoodboardFavorite, deleteMoodboard } = useWedding();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'Semua' | 'Favorit' | MoodboardCategory>('Semua');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState<MoodboardItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MoodboardCategory>('Dekorasi');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [swatchColor, setSwatchColor] = useState(SWATCHES[0]);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.moodboards.filter((m) => {
      if (filter === 'Favorit' && !m.favorite) return false;
      if (filter !== 'Semua' && filter !== 'Favorit' && m.category !== filter) return false;
      if (q && !`${m.title} ${m.notes} ${m.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.moodboards, query, filter]);

  const pickImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setImageUri(res.assets[0].uri);
      }
    } catch {
      setError('Gagal membuka galeri perangkat.');
    }
  };

  const openAdd = () => {
    setTitle('');
    setCategory('Dekorasi');
    setNotes('');
    setImageUri(undefined);
    setSwatchColor(SWATCHES[0]);
    setError('');
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) {
      setError('Judul referensi wajib diisi.');
      return;
    }
    addMoodboard({
      title: title.trim(),
      category,
      notes: notes.trim(),
      imageUri,
      swatchColor,
      favorite: false,
    });
    setSheetOpen(false);
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Moodboard"
        subtitle="Simpan referensi warna, dekorasi, dan busana."
        onBack={() => router.back()}
        right={
          state.moodboards.length > 0 ? (
            <AppButton
              label="Tambah"
              onPress={openAdd}
              fullWidth={false}
              icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.2} />}
              style={styles.addBtn}
            />
          ) : undefined
        }
      />

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari ide atau catatan moodboard..."
        placeholderTextColor={Colors.textSecondary}
        accessibilityLabel="Cari inspirasi"
        style={styles.searchInput}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Chip label="Semua" active={filter === 'Semua'} onPress={() => setFilter('Semua')} />
        <Chip label="Favorit" active={filter === 'Favorit'} onPress={() => setFilter('Favorit')} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} active={filter === c} onPress={() => setFilter(c)} />
        ))}
      </ScrollView>

      {state.moodboards.length === 0 ? (
        <EmptyState
          icon={<Images size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Moodboard masih kosong"
          description="Unggah foto referensi dari galeri atau simpan palet warna dan catatan konsep Anda."
          actionLabel="Tambah Referensi"
          onAction={openAdd}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Images size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Referensi tidak ditemukan"
          description="Coba kata kunci atau kategori lain."
          actionLabel="Reset Filter"
          onAction={() => {
            setQuery('');
            setFilter('Semua');
          }}
        />
      ) : (
        <View style={styles.grid}>
          {filtered.map((item) => (
            <View key={item.id} style={styles.gridCard}>
              {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.cardImg} />
              ) : (
                <View style={[styles.swatchPreview, { backgroundColor: item.swatchColor }]}>
                  <Text style={styles.swatchLabel}>{item.category}</Text>
                </View>
              )}
              <View style={styles.cardBody}>
                <StatusBadge label={item.category} tone="sage" />
                <Text style={Typography.bodyMedium} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.notes ? (
                  <Text style={Typography.caption} numberOfLines={2}>
                    {item.notes}
                  </Text>
                ) : null}
                <View style={styles.cardFooter}>
                  <Pressable
                    onPress={() => toggleMoodboardFavorite(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      item.favorite
                        ? `Hapus ${item.title} dari favorit`
                        : `Simpan ${item.title} ke favorit`
                    }
                    accessibilityState={{ selected: item.favorite }}
                    style={styles.miniBtn}
                  >
                    <Heart
                      size={18}
                      color={item.favorite ? Colors.accentText : Colors.textSecondary}
                      fill={item.favorite ? Colors.accent : 'transparent'}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleting(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus ${item.title}`}
                    style={styles.miniBtn}
                  >
                    <Trash2 size={17} color={Colors.errorText} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Tambah Referensi"
      >
        <Pressable
          onPress={() => void pickImage()}
          accessibilityRole="button"
          accessibilityLabel={imageUri ? 'Ganti foto referensi dari galeri' : 'Pilih foto referensi dari galeri'}
          style={styles.pickerBox}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImg} />
          ) : (
            <View style={styles.pickerInner}>
              <ImagePlus size={24} color={Colors.primaryDark} strokeWidth={1.8} />
              <Text style={Typography.bodyMedium}>Pilih Foto dari Galeri (Opsional)</Text>
            </View>
          )}
        </Pressable>

        <AppInput
          label="Judul Referensi"
          placeholder="Contoh: Pelaminan sage & putih"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (error) setError('');
          }}
          error={error || undefined}
        />

        <Text style={styles.fieldLabel}>Kategori</Text>
        <View style={styles.wrapChips}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>

        {!imageUri ? (
          <>
            <Text style={styles.fieldLabel}>Warna Sampul Kartu</Text>
            <View style={styles.swatchRow}>
              {SWATCHES.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setSwatchColor(hex)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih warna ${hex}`}
                  accessibilityState={{ selected: swatchColor === hex }}
                  style={[
                    styles.swatchBtn,
                    { backgroundColor: hex },
                    swatchColor === hex && styles.swatchActive,
                  ]}
                />
              ))}
            </View>
          </>
        ) : null}

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Alasan menyukai referensi ini"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <AppButton label="Simpan ke Moodboard" onPress={handleSave} />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Referensi?"
        message={`Item "${deleting?.title ?? ''}" akan dihapus dari moodboard.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMoodboard(deleting.id);
          setDeleting(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    minHeight: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridCard: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  cardImg: {
    width: '100%',
    aspectRatio: 1.1,
  },
  swatchPreview: {
    width: '100%',
    aspectRatio: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  cardBody: {
    padding: Spacing.md,
    gap: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  miniBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -8,
    marginBottom: -8,
  },
  pickerBox: {
    marginBottom: Spacing.lg,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderStyle: 'dashed',
  },
  pickerInner: {
    minHeight: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
  },
  previewImg: {
    width: '100%',
    height: 180,
  },
  fieldLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  swatchBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  swatchActive: {
    borderWidth: 2.5,
    borderColor: Colors.primaryButton,
  },
});
