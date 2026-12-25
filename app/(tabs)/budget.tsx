import { Check, Pencil, Trash2, Wallet } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { triggerHaptic } from '@/components/Motion';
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
  ProgressBar,
  SectionLabel,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { ExpenseItem, ExpenseStatus, TaskCategory } from '@/types/wedding';
import {
  computeBudgetSummary,
  formatDateID,
  formatNumberInput,
  formatRupiah,
  formatRupiahCompact,
  isValidIsoDate,
  parseCurrencyInput,
  toIsoDate,
} from '@/utils/format';

const CATEGORIES: TaskCategory[] = [
  'Venue',
  'Katering',
  'Dekorasi',
  'Dokumentasi',
  'Busana',
  'Rias',
  'Undangan',
  'Administrasi',
  'Lainnya',
];
const STATUSES: ExpenseStatus[] = ['Lunas', 'DP', 'Belum Dibayar'];

export default function BudgetScreen() {
  const { state, updateTotalBudget, addExpense, updateExpense, deleteExpense } = useWedding();
  const totalTarget = state.wedding?.estimatedBudget ?? 0;
  const summary = computeBudgetSummary(totalTarget, state.expenses);

  const unpaidCommitted = Math.max(0, summary.allocated - summary.spent);
  const paidPct = summary.totalBudget > 0 ? (summary.spent / summary.totalBudget) * 100 : 0;
  const committedPct = summary.totalBudget > 0 ? (unpaidCommitted / summary.totalBudget) * 100 : 0;

  const [statusFilter, setStatusFilter] = useState<'Semua' | ExpenseStatus>('Semua');
  const [budgetModal, setBudgetModal] = useState(false);
  const [targetInput, setTargetInput] = useState(formatNumberInput(String(totalTarget)));
  const [budgetErr, setBudgetErr] = useState('');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseItem | null>(null);
  const [deleting, setDeleting] = useState<ExpenseItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Venue');
  const [amountRaw, setAmountRaw] = useState('');
  const [paidRaw, setPaidRaw] = useState('');
  const [status, setStatus] = useState<ExpenseStatus>('DP');
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const byCategory = useMemo(() => {
    const map = new Map<TaskCategory, number>();
    for (const exp of state.expenses) {
      const amt = Number.isFinite(exp.amount) ? Math.max(0, exp.amount) : 0;
      const paid = Number.isFinite(exp.paidAmount) ? Math.max(0, exp.paidAmount) : 0;
      const value =
        exp.status === 'Lunas' ? amt : exp.status === 'Belum Dibayar' ? 0 : Math.min(paid, amt);
      map.set(exp.category, (map.get(exp.category) ?? 0) + value);
    }
    return Array.from(map.entries())
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [state.expenses]);

  const filteredExpenses = useMemo(() => {
    return state.expenses.filter((e) => statusFilter === 'Semua' || e.status === statusFilter);
  }, [state.expenses, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Venue');
    setAmountRaw('');
    setPaidRaw('');
    setStatus('DP');
    setDate(toIsoDate(new Date()));
    setNotes('');
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (item: ExpenseItem) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setAmountRaw(formatNumberInput(String(Math.round(item.amount))));
    setPaidRaw(formatNumberInput(String(Math.round(item.paidAmount))));
    setStatus(item.status);
    setDate(item.date);
    setNotes(item.notes ?? '');
    setErrors({});
    setSheetOpen(true);
  };

  const handleSaveExpense = () => {
    const amount = parseCurrencyInput(amountRaw);
    const paid =
      status === 'Lunas' ? amount : status === 'Belum Dibayar' ? 0 : parseCurrencyInput(paidRaw);
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Nama pengeluaran wajib diisi.';
    if (amount <= 0) next.amount = 'Nominal harus lebih dari Rp 0.';
    if (status === 'DP') {
      if (paid <= 0) next.paid = 'Jumlah DP harus lebih dari Rp 0.';
      else if (paid >= amount) next.paid = 'Jumlah DP harus lebih kecil dari total tagihan (pilih Lunas jika sudah penuh).';
    }
    if (!isValidIsoDate(date)) next.date = 'Gunakan format YYYY-MM-DD yang valid.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const payload = {
      title: title.trim(),
      category,
      amount,
      paidAmount: paid,
      status,
      date: date.trim(),
      notes: notes.trim() || undefined,
    };

    if (editing) updateExpense(editing.id, payload);
    else addExpense(payload);
    setSheetOpen(false);
  };

  const handleSaveTotal = () => {
    if (!state.wedding) {
      setBudgetErr('Atur detail pernikahan dulu di Info Pernikahan.');
      return;
    }
    const parsed = parseCurrencyInput(targetInput);
    if (parsed <= 0) {
      setBudgetErr('Masukkan target anggaran lebih dari Rp 0.');
      return;
    }
    updateTotalBudget(parsed);
    setBudgetErr('');
    setBudgetModal(false);
  };

  return (
    <View style={styles.root}>
      <Screen bottomPadding={188}>
        <PageHeader title="Anggaran" subtitle="Pantau alokasi, DP, dan sisa dana." />

        <Card tone="hero" style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>TOTAL ANGGARAN</Text>
              <Text style={styles.summaryAmount}>{formatRupiah(summary.totalBudget)}</Text>
            </View>
            <Pressable
              onPress={() => {
                setTargetInput(formatNumberInput(String(Math.round(totalTarget))));
                setBudgetErr('');
                setBudgetModal(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Ubah total anggaran"
              style={styles.editBudgetBtn}
            >
              <Pencil size={15} color={Colors.heroText} strokeWidth={2.2} />
              <Text style={styles.editBudgetText}>Ubah</Text>
            </Pressable>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricCol}>
              <Text style={styles.metricLabel}>Sudah Dibayar</Text>
              <Text style={styles.metricValue}>{formatRupiahCompact(summary.spent)}</Text>
            </View>
            <View style={styles.metricCol}>
              <Text style={styles.metricLabel}>Sisa Anggaran</Text>
              <Text
                style={[
                  styles.metricValue,
                  summary.remaining < 0 && { color: Colors.heroAccent },
                ]}
              >
                {formatRupiahCompact(summary.remaining)}
              </Text>
            </View>
          </View>

          <View style={styles.progressWrap}>
            <ProgressBar
              percent={paidPct}
              secondaryPercent={committedPct}
              color={summary.remaining < 0 ? Colors.error : Colors.heroAccent}
              secondaryColor={Colors.warning}
              trackColor={Colors.heroTrack}
              height={10}
            />
            <Text style={styles.usageText}>
              Terbayar {summary.usagePercent}% · Komitmen tercatat{' '}
              {formatRupiahCompact(summary.allocated)}
            </Text>
          </View>
        </Card>

        {byCategory.length > 0 ? (
          <View style={styles.section}>
            <SectionLabel title="PENGELUARAN PER KATEGORI" />
            <Card>
              {byCategory.map(([cat, value], idx) => {
                const pct = summary.spent > 0 ? Math.round((value / summary.spent) * 100) : 0;
                const barColor = Colors.chartPalette[idx % Colors.chartPalette.length];
                return (
                  <View key={cat} style={[styles.catRow, idx > 0 && styles.catRowBorder]}>
                    <View style={styles.catTop}>
                      <Text style={Typography.bodyMedium}>{cat}</Text>
                      <Text style={Typography.bodyMedium}>
                        {formatRupiahCompact(value)} · {pct}%
                      </Text>
                    </View>
                    <ProgressBar percent={pct} color={barColor} height={8} />
                  </View>
                );
              })}
            </Card>
          </View>
        ) : null}

        <SectionLabel title="RIWAYAT TRANSAKSI" />
        {state.expenses.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {(['Semua', ...STATUSES] as const).map((s) => (
              <Chip
                key={s}
                label={s}
                active={statusFilter === s}
                onPress={() => setStatusFilter(s)}
              />
            ))}
          </ScrollView>
        ) : null}

        {state.expenses.length === 0 ? (
          <EmptyState
            icon={<Wallet size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
            title="Belum ada transaksi"
            description="Catat biaya venue, katering, atau DP vendor untuk memantau sisa anggaran."
            actionLabel="Catat Pengeluaran"
            onAction={openAdd}
          />
        ) : filteredExpenses.length === 0 ? (
          <EmptyState
            icon={<Wallet size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
            title="Tidak ada transaksi di filter ini"
            description="Pilih status lain untuk melihat seluruh riwayat."
            actionLabel="Tampilkan Semua"
            onAction={() => setStatusFilter('Semua')}
          />
        ) : (
          <View style={styles.txList}>
            {filteredExpenses.map((item) => {
              const paidDisplay =
                item.status === 'Lunas'
                  ? item.amount
                  : item.status === 'Belum Dibayar'
                    ? 0
                    : Math.min(Math.max(0, item.paidAmount), Math.max(0, item.amount));
              return (
                <Card key={item.id} style={styles.txCard}>
                  <Pressable
                    onPress={() => openEdit(item)}
                    accessibilityRole="button"
                    style={styles.txBody}
                  >
                    <View style={styles.txTitleRow}>
                      <Text style={[Typography.bodyMedium, { flex: 1 }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.txAmount}>{formatRupiahCompact(item.amount)}</Text>
                    </View>
                    <Text style={Typography.caption}>
                      {item.category} · {formatDateID(item.date)} · Terbayar{' '}
                      {formatRupiahCompact(paidDisplay)}
                    </Text>
                  </Pressable>
                  <View style={styles.txFooter}>
                    <StatusBadge
                      label={item.status}
                      tone={
                        item.status === 'Lunas'
                          ? 'success'
                          : item.status === 'DP'
                            ? 'warning'
                            : 'error'
                      }
                    />
                    <View style={styles.txActions}>
                      {item.status !== 'Lunas' ? (
                        <Pressable
                          onPress={() => {
                            triggerHaptic('success');
                            updateExpense(item.id, { status: 'Lunas', paidAmount: item.amount });
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`Tandai lunas ${item.title}`}
                          style={styles.markPaidBtn}
                        >
                          <Check size={14} color={Colors.successText} strokeWidth={2.5} />
                          <Text style={styles.markPaidText}>Tandai Lunas</Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        onPress={() => setDeleting(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Hapus ${item.title}`}
                        style={styles.deleteBtn}
                      >
                        <Trash2 size={17} color={Colors.errorText} strokeWidth={1.9} />
                      </Pressable>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </Screen>

      {state.expenses.length > 0 ? (
        <FAB label="Catat" onPress={openAdd} accessibilityLabel="Catat pengeluaran baru" aboveTabBar />
      ) : null}

      <BottomSheet
        visible={budgetModal}
        onClose={() => setBudgetModal(false)}
        title="Ubah Total Anggaran"
        footer={<AppButton label="Simpan Total Anggaran" onPress={handleSaveTotal} />}
      >
        <AppInput
          label="Total Anggaran Pernikahan (Rp)"
          placeholder="100.000.000"
          value={targetInput}
          onChangeText={(t) => {
            setTargetInput(formatNumberInput(t));
            if (budgetErr) setBudgetErr('');
          }}
          keyboardType="number-pad"
          error={budgetErr || undefined}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}
        footer={
          <AppButton
            label={editing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
            onPress={handleSaveExpense}
          />
        }
      >
        <AppInput
          label="Nama Pengeluaran / Vendor"
          placeholder="Contoh: DP Gedung Resepsi"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
        />

        <AppInput
          label="Total Tagihan (Rp)"
          placeholder="20.000.000"
          value={amountRaw}
          onChangeText={(t) => {
            setAmountRaw(formatNumberInput(t));
            if (errors.amount) setErrors((p) => ({ ...p, amount: '' }));
          }}
          keyboardType="number-pad"
          error={errors.amount}
        />

        <Text style={styles.fieldLabel}>Status Pembayaran</Text>
        <View style={styles.wrapChips}>
          {STATUSES.map((s) => (
            <Chip key={s} label={s} active={status === s} onPress={() => setStatus(s)} />
          ))}
        </View>

        {status === 'DP' ? (
          <AppInput
            label="Nominal DP Terbayar (Rp)"
            placeholder="5.000.000"
            value={paidRaw}
            onChangeText={(t) => {
              setPaidRaw(formatNumberInput(t));
              if (errors.paid) setErrors((p) => ({ ...p, paid: '' }));
            }}
            keyboardType="number-pad"
            error={errors.paid}
          />
        ) : null}

        <AppInput
          label="Tanggal Transaksi (YYYY-MM-DD)"
          placeholder="2026-12-25"
          value={date}
          onChangeText={(t) => {
            setDate(t);
            if (errors.date) setErrors((p) => ({ ...p, date: '' }));
          }}
          error={errors.date}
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

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Nomor kwitansi atau termin berikutnya"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Transaksi?"
        message={deleting ? `Pengeluaran "${deleting.title}" akan dihapus dari catatan anggaran.` : 'Pengeluaran akan dihapus dari catatan anggaran.'}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteExpense(deleting.id);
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
  summaryCard: {
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  summaryLabel: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Colors.heroAccent,
  },
  summaryAmount: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.heroText,
    marginTop: 4,
  },
  editBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.heroSubBg,
  },
  editBudgetText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.heroText,
  },
  metricsRow: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
    gap: Spacing.lg,
  },
  metricCol: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.heroTextMuted,
  },
  metricValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.heroText,
  },
  progressWrap: {
    marginTop: Spacing.lg,
    gap: Spacing.xs,
  },
  usageText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.heroTextMuted,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  catRow: {
    paddingVertical: Spacing.sm,
    gap: 6,
  },
  catRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  catTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  txList: {
    gap: Spacing.sm,
  },
  txCard: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  txBody: {
    gap: 4,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  txAmount: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  txFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  txActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  markPaidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.successBg,
  },
  markPaidText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.successText,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
