import { Heart, MapPin, Phone, Plus, Scale, Store, Trash2 } from 'lucide-react-native';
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
import {
  formatNumberInput,
  formatRupiah,
  formatRupiahCompact,
  generateId,
  parseCurrencyInput,
} from '@/utils/format';

interface StallDraft {
  id: string;
  name: string;
  priceRaw: string;
}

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
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [buffetMenu, setBuffetMenu] = useState('');
  const [buffetPriceRaw, setBuffetPriceRaw] = useState('');
  const [stalls, setStalls] = useState<StallDraft[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const allCategories = useMemo<VendorCategory[]>(() => {
    const seen = new Set(CATEGORIES.map((c) => c.toLowerCase()));
    const extra: VendorCategory[] = [];
    for (const v of state.vendors) {
      const cat = (v.category ?? '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        extra.push(cat);
      }
    }
    return [...CATEGORIES, ...extra];
  }, [state.vendors]);

  const effectiveCategory: VendorCategory = useCustomCategory
    ? customCategory.trim()
    : category;

  const buffetPriceNum = parseCurrencyInput(buffetPriceRaw);
  const stallsTotalNum = stalls.reduce((sum, s) => sum + parseCurrencyInput(s.priceRaw), 0);
  const cateringTotalNum = buffetPriceNum + stallsTotalNum;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.vendors.filter((v) => {
      if (catFilter === 'Favorit' && !v.favorite) return false;
      if (catFilter !== 'Semua' && catFilter !== 'Favorit' && v.category !== catFilter) return false;
      if (q) {
        const stallText = (v.catering?.stalls ?? []).map((s) => s.name).join(' ');
        const hay = `${v.name} ${v.category} ${v.location} ${v.packageSummary} ${v.catering?.buffetMenu ?? ''} ${stallText}`.toLowerCase();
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
    setUseCustomCategory(false);
    setCustomCategory('');
    setBuffetMenu('');
    setBuffetPriceRaw('');
    setStalls([]);
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (v: VendorItem) => {
    setEditing(v);
    setName(v.name);
    setCategory(v.category);
    setUseCustomCategory(false);
    setCustomCategory('');
    setLocation(v.location);
    setPriceRaw(formatNumberInput(String(Math.round(v.priceStart))));
    setPackageSummary(v.packageSummary);
    setContact(v.contact);
    setBookingStatus(v.bookingStatus);
    setNotes(v.notes ?? '');
    setBuffetMenu(v.catering?.buffetMenu ?? '');
    setBuffetPriceRaw(
      v.catering?.buffetPrice ? formatNumberInput(String(Math.round(v.catering.buffetPrice))) : ''
    );
    setStalls(
      (v.catering?.stalls ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        priceRaw: s.price > 0 ? formatNumberInput(String(Math.round(s.price))) : '',
      }))
    );
    setErrors({});
    setSheetOpen(true);
  };

  const addStallRow = () => {
    setStalls((prev) => [...prev, { id: generateId('stall'), name: '', priceRaw: '' }]);
  };

  const updateStallRow = (id: string, patch: Partial<Pick<StallDraft, 'name' | 'priceRaw'>>) => {
    setStalls((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    if (errors.catering) setErrors((p) => ({ ...p, catering: '' }));
  };

  const removeStallRow = (id: string) => {
    setStalls((prev) => prev.filter((s) => s.id !== id));
    if (errors.catering) setErrors((p) => ({ ...p, catering: '' }));
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Nama vendor wajib diisi.';
    if (!location.trim()) next.location = 'Kota/lokasi vendor wajib diisi.';
    if (!effectiveCategory) next.category = 'Nama kategori baru wajib diisi.';

    const isCatering = effectiveCategory === 'Katering';
    const cleanedStalls = isCatering
      ? stalls
          .map((s) => ({
            id: s.id,
            name: s.name.trim(),
            price: parseCurrencyInput(s.priceRaw),
          }))
          .filter((s) => s.name.length > 0 || s.price > 0)
      : [];

    if (isCatering && cleanedStalls.some((s) => !s.name && s.price > 0)) {
      next.catering = 'Isi nama untuk setiap stall yang memiliki harga.';
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const hasCateringDetail =
      isCatering &&
      (buffetMenu.trim().length > 0 || buffetPriceNum > 0 || cleanedStalls.length > 0);
    const totalFromCatering = isCatering
      ? buffetPriceNum + cleanedStalls.reduce((sum, s) => sum + s.price, 0)
      : 0;
    const price = totalFromCatering > 0 ? totalFromCatering : parseCurrencyInput(priceRaw);

    const payload = {
      name: name.trim(),
      category: effectiveCategory,
      location: location.trim(),
      priceStart: price,
      packageSummary: packageSummary.trim() || 'Detail paket belum diisi.',
      contact: contact.trim() || 'Belum diisi',
      bookingStatus,
      notes: notes.trim() || undefined,
      catering: hasCateringDetail
        ? {
            buffetMenu: buffetMenu.trim() || undefined,
            buffetPrice: buffetPriceNum,
            stalls: cleanedStalls,
          }
        : undefined,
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
          {allCategories.map((c) => (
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
          <EmptyState
            icon={<Store size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
            title="Belum ada vendor"
            description="Tambahkan vendor pilihan Anda, atau muat contoh katalog lokal untuk mencoba fitur banding."
            actionLabel="Tambah Vendor"
            onAction={openAdd}
            secondaryActionLabel="Muat Contoh Katalog Lokal"
            onSecondaryAction={loadSampleVendorCatalog}
          />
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
                    {vendor.category === 'Katering' && vendor.catering ? (
                      <Text style={styles.cateringBreakdown} numberOfLines={2}>
                        {[
                          vendor.catering.buffetPrice > 0
                            ? `Prasmanan ${formatRupiahCompact(vendor.catering.buffetPrice)}`
                            : vendor.catering.buffetMenu
                              ? 'Ada menu prasmanan'
                              : '',
                          vendor.catering.stalls.length > 0
                            ? `${vendor.catering.stalls.length} stall ${formatRupiahCompact(
                                vendor.catering.stalls.reduce((sum, s) => sum + s.price, 0)
                              )}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    ) : null}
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
              {item.category === 'Katering' && item.catering ? (
                <>
                  <View style={styles.compareDivider} />
                  <Text style={Typography.caption}>Prasmanan (1 Paket)</Text>
                  <Text style={Typography.bodyMedium}>
                    {item.catering.buffetPrice > 0
                      ? formatRupiah(item.catering.buffetPrice)
                      : 'Belum diisi'}
                  </Text>
                  {item.catering.buffetMenu ? (
                    <Text style={Typography.caption}>{item.catering.buffetMenu}</Text>
                  ) : null}
                  {item.catering.stalls.length > 0 ? (
                    <>
                      <View style={styles.compareDivider} />
                      <Text style={Typography.caption}>
                        Stall / Jajanan ({item.catering.stalls.length})
                      </Text>
                      {item.catering.stalls.map((s) => (
                        <View key={s.id} style={styles.compareStallRow}>
                          <Text style={[Typography.caption, { flex: 1, color: Colors.textPrimary }]}>
                            {s.name}
                          </Text>
                          <Text style={styles.compareStallPrice}>
                            {formatRupiahCompact(s.price)}
                          </Text>
                        </View>
                      ))}
                    </>
                  ) : null}
                </>
              ) : null}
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

        <Text style={styles.fieldLabel}>Kategori</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hChips}
        >
          {allCategories.map((c) => (
            <Chip
              key={c}
              label={c}
              active={!useCustomCategory && category === c}
              onPress={() => {
                setUseCustomCategory(false);
                setCategory(c);
                if (errors.category) setErrors((p) => ({ ...p, category: '' }));
              }}
            />
          ))}
          <Chip
            label="+ Kategori Lain"
            active={useCustomCategory}
            onPress={() => {
              setUseCustomCategory(true);
              if (errors.category) setErrors((p) => ({ ...p, category: '' }));
            }}
          />
        </ScrollView>

        {useCustomCategory ? (
          <AppInput
            label="Nama Kategori Baru"
            placeholder="Contoh: Souvenir, Seserahan, MC"
            value={customCategory}
            onChangeText={(t) => {
              setCustomCategory(t);
              if (errors.category) setErrors((p) => ({ ...p, category: '' }));
            }}
            error={errors.category}
          />
        ) : null}

        {effectiveCategory === 'Katering' ? (
          <View style={styles.cateringSection}>
            <Card tone="muted" elevated={false} style={styles.cateringCard}>
              <Text style={Typography.bodyMedium}>Prasmanan (1 Paket)</Text>
              <AppInput
                label="Menu Prasmanan"
                placeholder="Contoh: Nasi putih, ayam panggang, sup kimlo, capcay, buah potong"
                value={buffetMenu}
                onChangeText={setBuffetMenu}
                multiline
                containerStyle={styles.compactInput}
              />
              <AppInput
                label="Harga Paket Prasmanan (Rp)"
                placeholder="35.000.000"
                value={buffetPriceRaw}
                onChangeText={(t) => setBuffetPriceRaw(formatNumberInput(t))}
                keyboardType="number-pad"
                containerStyle={styles.noMarginInput}
              />
            </Card>

            <Card tone="muted" elevated={false} style={styles.cateringCard}>
              <View style={styles.stallHeaderRow}>
                <Text style={Typography.bodyMedium}>Stall / Jajanan ({stalls.length})</Text>
                <Pressable
                  onPress={addStallRow}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah stall jajanan"
                  style={styles.addStallBtn}
                >
                  <Plus size={15} color={Colors.primaryDark} strokeWidth={2.4} />
                  <Text style={styles.addStallText}>Tambah Stall</Text>
                </Pressable>
              </View>

              {stalls.length === 0 ? (
                <Text style={Typography.caption}>
                  Tambahkan setiap stall agar harga jajanan terpecah jelas per stall.
                </Text>
              ) : (
                <View style={styles.stallList}>
                  {stalls.map((stall, idx) => (
                    <View key={stall.id} style={styles.stallRow}>
                      <View style={styles.stallFields}>
                        <AppInput
                          label={`Stall ${idx + 1}`}
                          placeholder="Contoh: Bakso Malang"
                          value={stall.name}
                          onChangeText={(t) => updateStallRow(stall.id, { name: t })}
                          containerStyle={styles.stallNameInput}
                        />
                        <AppInput
                          label="Harga Stall (Rp)"
                          placeholder="3.500.000"
                          value={stall.priceRaw}
                          onChangeText={(t) =>
                            updateStallRow(stall.id, { priceRaw: formatNumberInput(t) })
                          }
                          keyboardType="number-pad"
                          containerStyle={styles.noMarginInput}
                        />
                      </View>
                      <Pressable
                        onPress={() => removeStallRow(stall.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Hapus stall ${idx + 1}`}
                        style={styles.removeStallBtn}
                      >
                        <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {errors.catering ? (
                <Text style={[Typography.caption, { color: Colors.errorText }]}>
                  {errors.catering}
                </Text>
              ) : null}
            </Card>

            <Card tone="sage" elevated={false} style={styles.cateringTotalCard}>
              <View style={styles.totalRow}>
                <Text style={Typography.caption}>Paket Prasmanan</Text>
                <Text style={Typography.caption}>{formatRupiah(buffetPriceNum)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={Typography.caption}>Total Stall ({stalls.length})</Text>
                <Text style={Typography.caption}>{formatRupiah(stallsTotalNum)}</Text>
              </View>
              <View style={styles.totalDivider} />
              <View style={styles.totalRow}>
                <Text style={Typography.bodyMedium}>Total Katering</Text>
                <Text style={styles.totalAmount}>{formatRupiah(cateringTotalNum)}</Text>
              </View>
            </Card>
          </View>
        ) : null}

        <AppInput
          label={effectiveCategory === 'Katering' && cateringTotalNum > 0 ? 'Harga Mulai (otomatis dari detail katering)' : 'Harga Mulai (Rp)'}
          placeholder="15.000.000"
          value={
            effectiveCategory === 'Katering' && cateringTotalNum > 0
              ? formatNumberInput(String(Math.round(cateringTotalNum)))
              : priceRaw
          }
          onChangeText={(t) => setPriceRaw(formatNumberInput(t))}
          keyboardType="number-pad"
          editable={!(effectiveCategory === 'Katering' && cateringTotalNum > 0)}
          hint={
            effectiveCategory === 'Katering'
              ? 'Jika prasmanan atau stall diisi, harga mulai otomatis dihitung dari totalnya.'
              : undefined
          }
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
  cateringBreakdown: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  compareStallRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  compareStallPrice: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.primaryDark,
  },
  cateringSection: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  cateringCard: {
    gap: Spacing.sm,
  },
  compactInput: {
    marginBottom: Spacing.sm,
  },
  noMarginInput: {
    marginBottom: 0,
  },
  stallHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  addStallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BDD0C2',
  },
  addStallText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryDark,
  },
  stallList: {
    gap: Spacing.md,
  },
  stallRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  stallFields: {
    flex: 1,
  },
  stallNameInput: {
    marginBottom: Spacing.sm,
  },
  removeStallBtn: {
    width: 44,
    height: 44,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cateringTotalCard: {
    gap: 4,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#C5D5CA',
    marginVertical: 4,
  },
  totalAmount: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primaryDark,
  },
});
