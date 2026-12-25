import { useRouter } from 'expo-router';
import { Plus, Share2, Trash2, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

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
import type { GuestGroup, GuestItem, RsvpStatus } from '@/types/wedding';
import { computeRsvpSummary, formatDateID } from '@/utils/format';

const GROUPS: GuestGroup[] = ['Keluarga', 'Teman', 'Rekan Kerja', 'VIP'];
const RSVPS: RsvpStatus[] = ['Menunggu', 'Hadir', 'Tidak Hadir'];

export default function GuestsScreen() {
  const router = useRouter();
  const { state, addGuest, updateGuest, deleteGuest } = useWedding();

  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'Semua' | GuestGroup>('Semua');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<GuestItem | null>(null);
  const [deleting, setDeleting] = useState<GuestItem | null>(null);

  const [name, setName] = useState('');
  const [group, setGroup] = useState<GuestGroup>('Keluarga');
  const [phone, setPhone] = useState('');
  const [paxRaw, setPaxRaw] = useState('1');
  const [rsvp, setRsvp] = useState<RsvpStatus>('Menunggu');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const summary = computeRsvpSummary(state.guests);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.guests.filter((g) => {
      if (groupFilter !== 'Semua' && g.group !== groupFilter) return false;
      if (q && !`${g.name} ${g.phone} ${g.group}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.guests, query, groupFilter]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setGroup('Keluarga');
    setPhone('');
    setPaxRaw('1');
    setRsvp('Menunggu');
    setNotes('');
    setError('');
    setSheetOpen(true);
  };

  const openEdit = (g: GuestItem) => {
    setEditing(g);
    setName(g.name);
    setGroup(g.group);
    setPhone(g.phone);
    setPaxRaw(String(g.pax));
    setRsvp(g.rsvp);
    setNotes(g.notes ?? '');
    setError('');
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Nama tamu wajib diisi.');
      return;
    }
    const parsedPax = Number.parseInt(paxRaw.replace(/[^\d]/g, ''), 10);
    const pax = Math.min(50, Math.max(1, Number.isFinite(parsedPax) ? parsedPax : 1));
    const payload = {
      name: name.trim(),
      group,
      phone: phone.trim(),
      pax,
      rsvp,
      invitationSent: editing?.invitationSent ?? false,
      tableId: editing?.tableId,
      notes: notes.trim() || undefined,
    };
    if (editing) updateGuest(editing.id, payload);
    else addGuest(payload);
    setSheetOpen(false);
  };

  const handleShareGuestList = async () => {
    if (state.guests.length === 0) return;
    try {
      const lines = state.guests.map(
        (g, i) => `${i + 1}. ${g.name} (${g.group}, ${g.pax} org) - ${g.rsvp}`
      );
      await Share.share({
        message: `Daftar Tamu Wedding Planner (${summary.totalPax} orang)\n\n${lines.join('\n')}`,
      });
    } catch {
      // Share cancelled or unavailable
    }
  };

  const sendInviteToGuest = async (guest: GuestItem) => {
    const couple = state.wedding
      ? `${state.wedding.brideName} & ${state.wedding.groomName}`
      : 'kami';
    const dateText = state.wedding ? formatDateID(state.wedding.weddingDate) : 'tanggal acara';
    const locText =
      state.invitation.venueName.trim() || state.wedding?.location.trim() || 'lokasi acara';
    const msg = `Halo ${guest.name}, kami mengundang Anda hadir di pernikahan ${couple} pada ${dateText} di ${locText}. ${state.invitation.message}`;
    const digits = guest.phone.replace(/[^\d]/g, '');
    try {
      if (digits.length >= 8) {
        const normalized = digits.startsWith('00')
          ? digits.slice(2)
          : digits.startsWith('0')
            ? `62${digits.slice(1)}`
            : digits.startsWith('8')
              ? `62${digits}`
              : digits;
        const waUrl = `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
        const supported = await Linking.canOpenURL(waUrl).catch(() => false);
        if (supported) {
          await Linking.openURL(waUrl);
          updateGuest(guest.id, { invitationSent: true });
          return;
        }
      }
      await Share.share({ message: msg });
    } catch {
      // User cancelled or sharing unavailable
    }
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Daftar Tamu"
        subtitle={`Total ${summary.totalPax} orang (${summary.totalEntries} entri)`}
        onBack={() => router.back()}
        right={
          state.guests.length > 0 ? (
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

      <Card tone="sage" elevated={false} style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{summary.attending}</Text>
            <Text style={Typography.caption}>Hadir</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{summary.pending}</Text>
            <Text style={Typography.caption}>Menunggu</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{summary.declined}</Text>
            <Text style={Typography.caption}>Berhalangan</Text>
          </View>
        </View>
      </Card>

      <View style={styles.toolbar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama atau nomor tamu..."
          placeholderTextColor={Colors.textSecondary}
          accessibilityLabel="Cari tamu"
          style={styles.searchInput}
        />
        {state.guests.length > 0 ? (
          <Pressable
            onPress={() => void handleShareGuestList()}
            accessibilityRole="button"
            accessibilityLabel="Ekspor daftar tamu"
            style={styles.exportBtn}
          >
            <Share2 size={18} color={Colors.primaryDark} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Chip
          label="Semua"
          active={groupFilter === 'Semua'}
          onPress={() => setGroupFilter('Semua')}
        />
        {GROUPS.map((g) => (
          <Chip key={g} label={g} active={groupFilter === g} onPress={() => setGroupFilter(g)} />
        ))}
      </ScrollView>

      {state.guests.length === 0 ? (
        <EmptyState
          icon={<Users size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Belum ada tamu"
          description="Tambahkan keluarga, teman, dan rekan untuk mengelola undangan serta RSVP."
          actionLabel="Tambah Tamu Pertama"
          onAction={openAdd}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Tidak ada tamu yang cocok"
          description="Coba kata kunci atau kategori grup lain."
          actionLabel="Reset Filter"
          onAction={() => {
            setQuery('');
            setGroupFilter('Semua');
          }}
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((guest) => (
            <Card key={guest.id} style={styles.guestCard}>
              <Pressable
                onPress={() => openEdit(guest)}
                accessibilityRole="button"
                style={styles.guestTop}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={Typography.bodyMedium}>{guest.name}</Text>
                  <Text style={Typography.caption}>
                    {guest.group} | {guest.pax} orang
                    {guest.phone ? ` | ${guest.phone}` : ''}
                  </Text>
                </View>
                <StatusBadge
                  label={guest.rsvp}
                  tone={
                    guest.rsvp === 'Hadir'
                      ? 'success'
                      : guest.rsvp === 'Tidak Hadir'
                        ? 'error'
                        : 'warning'
                  }
                />
              </Pressable>

              <View style={styles.guestActions}>
                <Pressable
                  onPress={() => void sendInviteToGuest(guest)}
                  accessibilityRole="button"
                  style={styles.inlineBtn}
                >
                  <Text style={styles.inlineBtnText}>
                    {guest.invitationSent ? 'Kirim Ulang Undangan' : 'Kirim Undangan'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDeleting(guest)}
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus ${guest.name}`}
                  style={styles.trashBtn}
                >
                  <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Tamu' : 'Tambah Tamu'}
      >
        <AppInput
          label="Nama Tamu / Keluarga"
          placeholder="Contoh: Keluarga Bapak Hendra"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError('');
          }}
          error={error || undefined}
        />

        <AppInput
          label="Nomor WhatsApp / Telepon (Opsional)"
          placeholder="08xxxxxxxxxx"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <AppInput
          label="Jumlah Orang (Pax)"
          placeholder="1"
          value={paxRaw}
          onChangeText={setPaxRaw}
          keyboardType="number-pad"
        />

        <Text style={styles.fieldLabel}>Grup Tamu</Text>
        <View style={styles.wrapChips}>
          {GROUPS.map((g) => (
            <Chip key={g} label={g} active={group === g} onPress={() => setGroup(g)} />
          ))}
        </View>

        <Text style={styles.fieldLabel}>Status RSVP</Text>
        <View style={styles.wrapChips}>
          {RSVPS.map((r) => (
            <Chip key={r} label={r} active={rsvp === r} onPress={() => setRsvp(r)} />
          ))}
        </View>

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Preferensi makanan atau catatan khusus"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <AppButton label={editing ? 'Simpan Perubahan' : 'Simpan Tamu'} onPress={handleSave} />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Tamu?"
        message={`Tamu "${deleting?.name ?? ''}" akan dihapus dari daftar.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteGuest(deleting.id);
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
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCol: {
    alignItems: 'center',
    gap: 2,
  },
  statNum: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    color: Colors.textPrimary,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  exportBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  list: {
    gap: Spacing.sm,
  },
  guestCard: {
    gap: Spacing.sm,
  },
  guestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  guestActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  inlineBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
  },
  inlineBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryLightText,
  },
  trashBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
