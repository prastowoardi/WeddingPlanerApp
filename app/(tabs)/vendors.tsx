import { Heart, MapPin, Phone, Scale, Store, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AnimatedCheckPop, triggerHaptic } from '@/components/Motion';
import { Screen } from '@/components/Screen';
import {
  AppButton,
  AppInput,
  BottomSheet,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  FAB,
  PageHeader,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { VendorBookingStatus, VendorCategory, VendorItem } from '@/types/wedding';
import { formatNumberInput, formatRupiah, parseCurrencyInput } from '@/utils/format';

const CATEGORIES: VendorCategory[] = [
  'Wedding Organizer',
  'Venue',
  'Katering',
  'Dekorasi',
  'Fotografi',
  'Videografi',
  'Makeup Artist',
  'Busana',
  'Hiburan',
  'Undangan',
];
const BOOKING_STATUSES: VendorBookingStatus[] = ['Belum Dipesan', 'Diminta', 'Terkonfirmasi'];

export default function VendorsScreen() {
  const {
    state,
    addVendor,
    updateVendor,
    toggleVendorFavorite,
    deleteVendor,
    loadSampleVendorCatalog,
  } = useWedding();

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'Semua' | 'Favorit' | VendorCategory>('Semua');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareHint, setCompareHint] = useState('');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<VendorItem | null>(null);
  const [deleting, setDeleting] = useState<VendorItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<VendorCategory>('Venue');
  const [location, setLocation] = useState('');
  const [priceRaw, setPriceRaw] = useState('');
  const [packageSummary, setPackageSummary] = useState('');
  const [contact, setContact] = useState('');
  const [bookingStatus, setBookingStatus] = useState<VendorBookingStatus>('Belum Dipesan');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.vendors.filter((v) => {
      if (catFilter === 'Favorit' && !v.favorite) return false;
      if (catFilter !== 'Semua' && catFilter !== 'Favorit' && v.category !== catFilter) return false;
      if (q) {
        const hay = `${v.name} ${v.category} ${v.location} ${v.packageSummary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.vendors, query, catFilter]);

  const compareItems = state.vendors.filter((v) => compareIds.includes(v.id));

  const toggleCompare = (id: string) => {
    setCompareHint('');
    setCompareIds((prev) => {
      const alive = prev.filter((x) => state.vendors.some((v) => v.id === x));
      if (alive.includes(id)) return alive.filter((x) => x !== id);
      if (alive.length >= 3) {
        setCompareHint('Maksimal 3 vendor dapat dibandingkan sekaligus.');
        return alive;
      }
      return [...alive, id];
    });
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Venue');
    setLocation('');
    setPriceRaw('');
    setPackageSummary('');
    setContact('');
    setBookingStatus('Belum Dipesan');
    setNotes('');
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (v: VendorItem) => {
    setEditing(v);
    setName(v.name);
    setCategory(v.category);
    setLocation(v.location);
    setPriceRaw(formatNumberInput(String(Math.round(v.priceStart))));
    setPackageSummary(v.packageSummary);
    setContact(v.contact);
    setBookingStatus(v.bookingStatus);
    setNotes(v.notes ?? '');
    setErrors({});
    setSheetOpen(true);
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Nama vendor wajib diisi.';
    if (!location.trim()) next.location = 'Kota/lokasi vendor wajib diisi.';
    const price = parseCurrencyInput(priceRaw);
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const payload = {
      name: name.trim(),
      category,
      location: location.trim(),
      priceStart: price,
      packageSummary: packageSummary.trim() || 'Detail paket belum diisi.',
      contact: contact.trim() || 'Belum diisi',
      bookingStatus,
      notes: notes.trim() || undefined,
      favorite: editing?.favorite ?? false,
      isSample: false,
    };

    if (editing) updateVendor(editing.id, payload);
    else addVendor(payload);
    setSheetOpen(false);
  };

  return (
    <View style={styles.root}>
      <Screen bottomPadding={188}>
        <PageHeader title="Vendor" subtitle="Simpan, bandingkan, dan catat status pemesanan." />

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama, kategori, atau lokasi vendor..."
          placeholderTextColor={Colors.textSecondary}
          accessibilityLabel="Cari vendor"
          style={styles.searchInput}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Chip label="Semua" active={catFilter === 'Semua'} onPress={() => setCatFilter('Semua')} />
          <Chip
            label="Favorit"
            active={catFilter === 'Favorit'}
            onPress={() => setCatFilter('Favorit')}
          />
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} active={catFilter === c} onPress={() => setCatFilter(c)} />
          ))}
        </ScrollView>

        {compareItems.length >= 1 ? (
          <Card tone="sage" elevated={false} style={styles.compareBar}>
            <View style={{ flex: 1 }}>
              <Text style={Typography.bodyMedium}>
                {compareItems.length}/3 vendor dipilih
              </Text>
              <Text style={Typography.caption}>
                {compareHint || (compareItems.length < 2 ? 'Pilih minimal 1 vendor lagi.' : 'Siap dibandingkan berdampingan.')}
              </Text>
            </View>
            {compareItems.length >= 2 ? (
              <AppButton
                label="Bandingkan"
                onPress={() => setCompareOpen(true)}
                fullWidth={false}
                icon={<Scale size={15} color="#FFFFFF" strokeWidth={2.2} />}
                style={styles.compareBtn}
              />
            ) : (
              <Pressable
                onPress={() => {
                  setCompareIds([]);
                  setCompareHint('');
                }}
                accessibilityRole="button"
                style={styles.clearLink}
              >
                <Text style={styles.clearLinkText}>Batal</Text>
              </Pressable>
            )}
          </Card>
        ) : null}

        {state.vendors.length === 0 ? (
          <View>
            <EmptyState
              icon={<Store size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
              title="Belum ada vendor"
              description="Tambahkan vendor pilihan Anda, atau muat contoh katalog lokal untuk mencoba fitur banding."
              actionLabel="Tambah Vendor"
              onAction={openAdd}
            />
            <View style={styles.centerWrap}>
              <AppButton
                label="Muat Contoh Katalog Lokal"
                variant="secondary"
                fullWidth={false}
                onPress={loadSampleVendorCatalog}
              />
            </View>
          </View>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Store size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
            title="Vendor tidak ditemukan"
            description="Coba kata kunci atau kategori lain."
            actionLabel="Reset Filter"
            onAction={() => {
              setQuery('');
              setCatFilter('Semua');
            }}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((vendor) => {
              const isComparing = compareIds.includes(vendor.id);
              return (
                <Card key={vendor.id} style={styles.vendorCard}>
                  <Pressable onPress={() => openEdit(vendor)} accessibilityRole="button">
                    <View style={styles.vendorHeader}>
                      <View style={styles.vendorTitleWrap}>
                        <View style={styles.badgeRow}>
                          <StatusBadge label={vendor.category} tone="sage" />
                          {vendor.isSample ? <StatusBadge label="Contoh" tone="neutral" /> : null}
                          <StatusBadge
                            label={vendor.bookingStatus}
                            tone={
                              vendor.bookingStatus === 'Terkonfirmasi'
                                ? 'success'
                                : vendor.bookingStatus === 'Diminta'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          />
                        </View>
                        <Text style={[Typography.h4, { marginTop: 8 }]}>{vendor.name}</Text>
                        <View style={styles.metaRow}>
                          <MapPin size={14} color={Colors.textSecondary} strokeWidth={2} />
                          <Text style={Typography.caption}>{vendor.location}</Text>
                          {vendor.contact && vendor.contact !== 'Belum diisi' ? (
                            <>
                              <Text style={Typography.caption}>·</Text>
                              <Phone size={12} color={Colors.textSecondary} strokeWidth={2} />
                              <Text style={Typography.caption} numberOfLines={1}>
                                {vendor.contact}
                              </Text>
                            </>
                          ) : null}
                        </View>
                      </View>
                      <Pressable
                        onPress={() => {
                          triggerHaptic(vendor.favorite ? 'selection' : 'light');
                          toggleVendorFavorite(vendor.id);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: vendor.favorite }}
                        accessibilityLabel={
                          vendor.favorite ? 'Hapus dari favorit' : 'Simpan ke favorit'
                        }
                        style={styles.heartBtn}
                      >
                        <AnimatedCheckPop checked={vendor.favorite}>
                          <Heart
                            size={22}
                            color={vendor.favorite ? Colors.accent : Colors.textSecondary}
                            fill={vendor.favorite ? Colors.accent : 'transparent'}
                            strokeWidth={2}
                          />
                        </AnimatedCheckPop>
                      </Pressable>
                    </View>

                    <Text style={[Typography.body, styles.summary]} numberOfLines={2}>
                      {vendor.packageSummary}
                    </Text>
                    <Text style={styles.price}>Mulai {formatRupiah(vendor.priceStart)}</Text>
                  </Pressable>

                  <View style={styles.cardActions}>
                    <Pressable
                      onPress={() => toggleCompare(vendor.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isComparing }}
                      style={[styles.inlineBtn, isComparing && styles.inlineBtnActive]}
                    >
                      <Text style={[styles.inlineBtnText, isComparing && styles.inlineBtnTextActive]}>
                        {isComparing ? 'Dipilih untuk banding' : 'Bandingkan'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleting(vendor)}
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus ${vendor.name}`}
                      style={styles.trashBtn}
                    >
                      <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
                    </Pressable>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </Screen>

      {state.vendors.length > 0 ? (
        <FAB label="Vendor" onPress={openAdd} accessibilityLabel="Tambah vendor baru" aboveTabBar />
      ) : null}

      <BottomSheet
        visible={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Perbandingan Vendor"
        footer={
          <AppButton
            label="Bersihkan Pilihan"
            variant="secondary"
            onPress={() => {
              setCompareIds([]);
              setCompareHint('');
              setCompareOpen(false);
            }}
          />
        }
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.compareRow}
        >
          {compareItems.map((item) => (
            <Card key={item.id} tone="muted" elevated={false} style={styles.compareCol}>
              <StatusBadge label={item.category} tone="sage" />
              <Text style={[Typography.h4, { marginTop: 6 }]}>{item.name}</Text>
              <Text style={Typography.caption}>{item.location}</Text>
              <View style={styles.compareDivider} />
              <Text style={Typography.caption}>Harga Mulai</Text>
              <Text style={styles.price}>{formatRupiah(item.priceStart)}</Text>
              <View style={styles.compareDivider} />
              <Text style={Typography.caption}>Paket</Text>
              <Text style={Typography.body}>{item.packageSummary}</Text>
              <View style={styles.compareDivider} />
              <Text style={Typography.caption}>Status Booking</Text>
              <StatusBadge
                label={item.bookingStatus}
                tone={
                  item.bookingStatus === 'Terkonfirmasi'
                    ? 'success'
                    : item.bookingStatus === 'Diminta'
                      ? 'warning'
                      : 'neutral'
                }
              />
            </Card>
          ))}
        </ScrollView>
      </BottomSheet>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Detail Vendor' : 'Tambah Vendor'}
        footer={
          <AppButton label={editing ? 'Simpan Perubahan' : 'Simpan Vendor'} onPress={handleSave} />
        }
      >
        <AppInput
          label="Nama Vendor"
          placeholder="Contoh: Balai Taman Asri"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (errors.name) setErrors((p) => ({ ...p, name: '' }));
          }}
          error={errors.name}
        />

        <AppInput
          label="Kota / Lokasi"
          placeholder="Contoh: Bandung"
          value={location}
          onChangeText={(t) => {
            setLocation(t);
            if (errors.location) setErrors((p) => ({ ...p, location: '' }));
          }}
          error={errors.location}
        />

        <AppInput
          label="Harga Mulai (Rp)"
          placeholder="15.000.000"
          value={priceRaw}
          onChangeText={(t) => setPriceRaw(formatNumberInput(t))}
          keyboardType="number-pad"
        />

        <AppInput
          label="Ringkasan Paket"
          placeholder="Apa saja yang termasuk dalam paket"
          value={packageSummary}
          onChangeText={setPackageSummary}
          multiline
        />

        <AppInput
          label="Kontak (Telepon / Email / IG)"
          placeholder="Kontak vendor"
          value={contact}
          onChangeText={setContact}
        />

        <Text style={styles.fieldLabel}>Kategori</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hChips}
        >
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>Status Pemesanan</Text>
        <View style={styles.wrapChips}>
          {BOOKING_STATUSES.map((s) => (
            <Chip
              key={s}
              label={s}
              active={bookingStatus === s}
              onPress={() => setBookingStatus(s)}
            />
          ))}
        </View>

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Catatan hasil survei atau meeting"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Vendor?"
        message={deleting ? `Vendor "${deleting.name}" akan dihapus dari daftar Anda.` : 'Vendor akan dihapus dari daftar Anda.'}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            deleteVendor(deleting.id);
            setCompareHint('');
            setCompareIds((prev) => prev.filter((id) => id !== deleting.id));
          }
          setDeleting(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchInput: {
    minHeight: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1.25,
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
  compareBar: {
    marginBottom: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  compareBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  clearLink: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  clearLinkText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryDark,
  },
  centerWrap: {
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  list: {
    gap: Spacing.md,
  },
  vendorCard: {
    gap: Spacing.sm,
  },
  vendorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  vendorTitleWrap: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 4,
  },
  heartBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primaryDark,
    marginTop: 4,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginTop: 4,
  },
  inlineBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.25,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryButton,
  },
  inlineBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  inlineBtnTextActive: {
    color: Colors.primaryDark,
  },
  trashBtn: {
    width: 44,
    height: 44,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareRow: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  compareCol: {
    width: 230,
    gap: 4,
  },
  compareDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  fieldLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  hChips: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
});
