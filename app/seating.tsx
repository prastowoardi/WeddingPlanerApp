import { useRouter } from 'expo-router';
import { LayoutGrid, Plus, Trash2, UserMinus, UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import {
  AppButton,
  AppInput,
  BottomSheet,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionLabel,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { SeatingTable } from '@/types/wedding';

export default function SeatingScreen() {
  const router = useRouter();
  const { state, addTable, deleteTable, assignGuestToTable } = useWedding();

  const [addOpen, setAddOpen] = useState(false);
  const [assignTableId, setAssignTableId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<SeatingTable | null>(null);

  const [name, setName] = useState('');
  const [capacityRaw, setCapacityRaw] = useState('8');
  const [zone, setZone] = useState('Utama');
  const [error, setError] = useState('');
  const [assignError, setAssignError] = useState('');

  const assignTable = assignTableId
    ? state.tables.find((t) => t.id === assignTableId) ?? null
    : null;
  const assignUsed = assignTable
    ? state.guests
        .filter((g) => g.tableId === assignTable.id)
        .reduce((sum, g) => sum + Math.max(1, g.pax), 0)
    : 0;
  const assignRemaining = assignTable ? assignTable.capacity - assignUsed : 0;

  const unassignedGuests = state.guests.filter((g) => !g.tableId);
  const totalSeats = state.tables.reduce((sum, t) => sum + t.capacity, 0);
  const assignedPax = state.guests
    .filter((g) => Boolean(g.tableId))
    .reduce((sum, g) => sum + Math.max(1, g.pax), 0);

  const handleCreate = () => {
    if (!name.trim()) {
      setError('Nama meja wajib diisi.');
      return;
    }
    const parsedCap = Number.parseInt(capacityRaw.replace(/[^\d]/g, ''), 10);
    if (!Number.isFinite(parsedCap) || parsedCap < 1 || parsedCap > 100) {
      setError('Kapasitas meja harus antara 1 sampai 100 kursi.');
      return;
    }
    addTable({ name: name.trim(), capacity: parsedCap, zone: zone.trim() || 'Utama' });
    setName('');
    setCapacityRaw('8');
    setZone('Utama');
    setError('');
    setAddOpen(false);
  };

  const handleExport = async () => {
    if (state.tables.length === 0) return;
    try {
      const lines = state.tables.map((t) => {
        const seated = state.guests.filter((g) => g.tableId === t.id);
        const guestNames = seated.length > 0 ? seated.map((g) => `${g.name} (${g.pax})`).join(', ') : 'Kosong';
        return `${t.name} [${t.zone}, kapasitas ${t.capacity}]: ${guestNames}`;
      });
      await Share.share({ message: `Denah Meja Wedding Planner\n\n${lines.join('\n')}` });
    } catch {
      // Cancelled or unavailable
    }
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Denah Meja"
        subtitle={`${assignedPax} dari ${totalSeats} kursi terisi`}
        onBack={() => router.back()}
        right={
          state.tables.length > 0 ? (
            <AppButton
              label="Meja"
              onPress={() => setAddOpen(true)}
              fullWidth={false}
              icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.2} />}
              style={styles.addBtn}
            />
          ) : undefined
        }
      />

      {state.tables.length > 0 ? (
        <Card tone="sage" elevated={false} style={styles.overviewCard}>
          <View style={styles.overviewRow}>
            <Text style={Typography.bodyMedium}>Keterisian Kursi</Text>
            <Text style={styles.overviewPct}>
              {totalSeats > 0 ? Math.min(100, Math.round((assignedPax / totalSeats) * 100)) : 0}%
            </Text>
          </View>
          <ProgressBar
            percent={totalSeats > 0 ? (assignedPax / totalSeats) * 100 : 0}
            height={8}
          />
          <View style={styles.overviewActions}>
            <Text style={Typography.caption}>
              {unassignedGuests.length} entri tamu belum mendapat meja
            </Text>
            <Pressable
              onPress={() => void handleExport()}
              accessibilityRole="button"
              style={styles.exportLink}
            >
              <Text style={styles.exportText}>Bagikan denah</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      {state.tables.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Belum ada meja"
          description="Buat daftar meja dan kapasitasnya, lalu tempatkan tamu dari daftar tamu Anda."
          actionLabel="Tambah Meja Pertama"
          onAction={() => setAddOpen(true)}
        />
      ) : (
        <View style={styles.list}>
          {state.tables.map((table) => {
            const seated = state.guests.filter((g) => g.tableId === table.id);
            const used = seated.reduce((sum, g) => sum + Math.max(1, g.pax), 0);
            const isFull = used >= table.capacity;
            return (
              <Card key={table.id} style={styles.tableCard}>
                <View style={styles.tableHeader}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={Typography.h4}>{table.name}</Text>
                    <Text style={Typography.caption}>Zona: {table.zone}</Text>
                  </View>
                  <StatusBadge
                    label={`${used}/${table.capacity} kursi`}
                    tone={used > table.capacity ? 'error' : isFull ? 'success' : 'sage'}
                  />
                </View>

                <ProgressBar
                  percent={table.capacity > 0 ? (used / table.capacity) * 100 : 0}
                  color={used > table.capacity ? Colors.error : Colors.primary}
                  height={6}
                />

                {seated.length > 0 ? (
                  <View style={styles.seatedList}>
                    {seated.map((guest) => (
                      <View key={guest.id} style={styles.seatedRow}>
                        <Text style={Typography.body}>
                          {guest.name} ({guest.pax} org)
                        </Text>
                        <Pressable
                          onPress={() => assignGuestToTable(guest.id, undefined)}
                          accessibilityRole="button"
                          accessibilityLabel={`Lepas ${guest.name} dari ${table.name}`}
                          style={styles.miniBtn}
                        >
                          <UserMinus size={16} color={Colors.textSecondary} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={Typography.caption}>Belum ada tamu ditempatkan.</Text>
                )}

                <View style={styles.cardFooter}>
                  <AppButton
                    label="Tempatkan Tamu"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => {
                      setAssignError('');
                      setAssignTableId(table.id);
                    }}
                    icon={<UserPlus size={15} color={Colors.primaryButton} />}
                    style={styles.assignBtn}
                  />
                  <Pressable
                    onPress={() => setDeleting(table)}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus ${table.name}`}
                    style={styles.miniBtn}
                  >
                    <Trash2 size={18} color={Colors.errorText} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <BottomSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Meja Baru"
      >
        <AppInput
          label="Nama / Nomor Meja"
          placeholder="Contoh: Meja VIP 1"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError('');
          }}
          error={error || undefined}
        />
        <AppInput
          label="Kapasitas Kursi"
          placeholder="8"
          value={capacityRaw}
          onChangeText={setCapacityRaw}
          keyboardType="number-pad"
        />
        <AppInput
          label="Zona / Area"
          placeholder="Contoh: Dekat Pelaminan"
          value={zone}
          onChangeText={setZone}
        />
        <AppButton label="Simpan Meja" onPress={handleCreate} />
      </BottomSheet>

      <BottomSheet
        visible={Boolean(assignTable)}
        onClose={() => {
          setAssignError('');
          setAssignTableId(null);
        }}
        title={`Tempatkan di ${assignTable?.name ?? ''}`}
      >
        <SectionLabel
          title={`TAMU BELUM DITEMPATKAN · SISA ${Math.max(0, assignRemaining)} KURSI`}
        />
        {assignError ? (
          <Text style={[Typography.caption, { color: Colors.errorText, marginBottom: Spacing.sm }]}>
            {assignError}
          </Text>
        ) : null}
        {unassignedGuests.length === 0 ? (
          <Text style={Typography.body}>
            Semua tamu sudah memiliki meja, atau daftar tamu masih kosong.
          </Text>
        ) : (
          <View style={styles.pickList}>
            {unassignedGuests.map((guest) => {
              const guestPax = Math.max(1, guest.pax);
              const fits = guestPax <= assignRemaining;
              return (
                <Pressable
                  key={guest.id}
                  onPress={() => {
                    if (!assignTable) return;
                    if (!fits) {
                      setAssignError(
                        `Kapasitas ${assignTable.name} tidak cukup untuk ${guest.name} (${guestPax} org, sisa ${Math.max(0, assignRemaining)} kursi).`
                      );
                      return;
                    }
                    setAssignError('');
                    assignGuestToTable(guest.id, assignTable.id);
                  }}
                  accessibilityRole="button"
                  style={[styles.pickRow, !fits && { opacity: 0.55 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={Typography.bodyMedium}>{guest.name}</Text>
                    <Text style={Typography.caption}>
                      {guest.group} | {guestPax} orang{!fits ? ' · melebihi sisa kursi' : ''}
                    </Text>
                  </View>
                  <UserPlus size={18} color={fits ? Colors.primaryButton : Colors.textSecondary} />
                </Pressable>
              );
            })}
          </View>
        )}
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Meja?"
        message={`Meja "${deleting?.name ?? ''}" akan dihapus. Tamu di dalamnya akan dikembalikan ke daftar belum ditempatkan.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteTable(deleting.id);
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
  overviewCard: {
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewPct: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primaryDark,
  },
  overviewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exportLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  exportText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryButton,
  },
  list: {
    gap: Spacing.md,
  },
  tableCard: {
    gap: Spacing.md,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  seatedList: {
    gap: 2,
  },
  seatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 44,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  assignBtn: {
    minHeight: 44,
  },
  miniBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickList: {
    gap: Spacing.sm,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 56,
  },
});
