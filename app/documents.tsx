import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { FileText, Plus, Trash2, Upload } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/Screen';
import {
  AppButton,
  AppInput,
  BottomSheet,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { DocumentCategory, WeddingDocumentItem } from '@/types/wedding';
import { formatDateID } from '@/utils/format';

const CATEGORIES: DocumentCategory[] = [
  'Administrasi',
  'Kontrak Vendor',
  'Bukti Pembayaran',
  'Invoice',
  'Desain Undangan',
];

function formatSize(bytes?: number, hasUri = false): string {
  if (!bytes || bytes <= 0) return hasUri ? 'File terlampir' : 'Catatan manual';
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function DocumentsScreen() {
  const router = useRouter();
  const { state, addDocument, deleteDocument } = useWedding();

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'Semua' | DocumentCategory>('Semua');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState<WeddingDocumentItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Kontrak Vendor');
  const [notes, setNotes] = useState('');
  const [pickedUri, setPickedUri] = useState<string | undefined>();
  const [pickedMime, setPickedMime] = useState<string | undefined>();
  const [pickedSize, setPickedSize] = useState<number | undefined>();
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.documents.filter((d) => {
      if (catFilter !== 'Semua' && d.category !== catFilter) return false;
      if (q && !`${d.name} ${d.category} ${d.notes ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.documents, query, catFilter]);

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!res.canceled && res.assets[0]) {
        const asset = res.assets[0];
        setPickedUri(asset.uri);
        setPickedMime(asset.mimeType);
        setPickedSize(asset.size);
        if (!name.trim()) setName(asset.name);
      }
    } catch {
      setError('Gagal membuka pemilih dokumen perangkat.');
    }
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Nama dokumen wajib diisi.');
      return;
    }
    addDocument({
      name: name.trim(),
      category,
      uri: pickedUri,
      mimeType: pickedMime,
      sizeBytes: pickedSize,
      notes: notes.trim() || undefined,
    });
    setName('');
    setNotes('');
    setPickedUri(undefined);
    setPickedMime(undefined);
    setPickedSize(undefined);
    setError('');
    setSheetOpen(false);
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Dokumen"
        subtitle="Arsip kontrak, kwitansi, dan berkas nikah."
        onBack={() => router.back()}
        right={
          state.documents.length > 0 ? (
            <AppButton
              label="Tambah"
              onPress={() => setSheetOpen(true)}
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
        placeholder="Cari nama atau kategori dokumen..."
        placeholderTextColor={Colors.textSecondary}
        accessibilityLabel="Cari dokumen"
        style={styles.searchInput}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Chip label="Semua" active={catFilter === 'Semua'} onPress={() => setCatFilter('Semua')} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} active={catFilter === c} onPress={() => setCatFilter(c)} />
        ))}
      </ScrollView>

      {state.documents.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Belum ada dokumen"
          description="Simpan kontrak vendor, bukti pembayaran, atau berkas administrasi Anda."
          actionLabel="Tambah Dokumen"
          onAction={() => setSheetOpen(true)}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Dokumen tidak ditemukan"
          description="Coba kata kunci atau kategori lain."
          actionLabel="Reset Filter"
          onAction={() => {
            setQuery('');
            setCatFilter('Semua');
          }}
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((doc) => (
            <Card key={doc.id} style={styles.docCard}>
              <Pressable
                onPress={() => {
                  const summary = `Dokumen: ${doc.name}\nKategori: ${doc.category}\nDitambahkan: ${formatDateID(doc.addedAt)}${doc.notes ? `\nCatatan: ${doc.notes}` : ''}`;
                  void (async () => {
                    if (doc.uri) {
                      try {
                        if (Platform.OS === 'ios') {
                          await Share.share({ message: summary, url: doc.uri });
                          return;
                        }
                        const canOpen = await Linking.canOpenURL(doc.uri).catch(() => false);
                        if (canOpen) {
                          await Linking.openURL(doc.uri);
                          return;
                        }
                      } catch {
                        // Fall back to summary share if OS rejects local file URI.
                      }
                    }
                    await Share.share({ message: summary }).catch(() => {});
                  })();
                }}
                accessibilityRole="button"
                accessibilityLabel={doc.uri ? `Buka atau bagikan dokumen ${doc.name}` : `Bagikan ringkasan dokumen ${doc.name}`}
                style={styles.docBody}
              >
                <View style={styles.docIcon}>
                  <FileText size={20} color={Colors.primaryDark} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={Typography.bodyMedium} numberOfLines={1}>
                    {doc.name}
                  </Text>
                  <Text style={Typography.caption}>
                    {formatSize(doc.sizeBytes, Boolean(doc.uri))} | {formatDateID(doc.addedAt)}
                  </Text>
                  <StatusBadge label={doc.category} tone="sage" />
                </View>
              </Pressable>
              <Pressable
                onPress={() => setDeleting(doc)}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${doc.name}`}
                style={styles.trashBtn}
              >
                <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
              </Pressable>
            </Card>
          ))}
        </View>
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setName('');
          setNotes('');
          setPickedUri(undefined);
          setPickedMime(undefined);
          setPickedSize(undefined);
          setError('');
        }}
        title="Tambah Dokumen"
      >
        <Pressable
          onPress={() => void pickFile()}
          accessibilityRole="button"
          style={styles.pickBox}
        >
          <Upload size={22} color={Colors.primaryDark} strokeWidth={1.9} />
          <Text style={Typography.bodyMedium}>
            {pickedUri ? 'File dipilih (ketuk untuk ganti)' : 'Pilih File dari Perangkat (Opsional)'}
          </Text>
        </Pressable>

        <AppInput
          label="Nama Dokumen"
          placeholder="Contoh: Kontrak Venue 2027"
          value={name}
          onChangeText={(t) => {
            setName(t);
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

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Ringkasan isi atau tanggal berlaku"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <AppButton label="Simpan Dokumen" onPress={handleSave} />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Dokumen?"
        message={`Dokumen "${deleting?.name ?? ''}" akan dihapus dari arsip aplikasi.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteDocument(deleting.id);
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
  list: {
    gap: Spacing.sm,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  docBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  docIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBox: {
    minHeight: 84,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderStyle: 'dashed',
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    padding: Spacing.md,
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
});
