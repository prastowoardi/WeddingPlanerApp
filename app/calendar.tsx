import { useRouter } from 'expo-router';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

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
  SectionLabel,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { CalendarEventItem, EventCategory } from '@/types/wedding';
import {
  formatDateID,
  getMonthCalendarGrid,
  isValidIsoDate,
  MONTHS_ID,
  toIsoDate,
  WEEKDAYS_SHORT_ID,
} from '@/utils/format';

const EVENT_CATEGORIES: EventCategory[] = [
  'Meeting Vendor',
  'Fitting',
  'Prewedding',
  'Deadline',
  'Hari H',
  'Lainnya',
];

export default function CalendarScreen() {
  const router = useRouter();
  const { state, addEvent, updateEvent, deleteEvent } = useWedding();

  const initialDate = state.wedding?.weddingDate && isValidIsoDate(state.wedding.weddingDate)
    ? state.wedding.weddingDate
    : toIsoDate(new Date());
  const [initYear, initMonth] = initialDate.split('-').map(Number);

  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth - 1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEventItem | null>(null);
  const [deleting, setDeleting] = useState<CalendarEventItem | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<EventCategory>('Meeting Vendor');
  const [reminder, setReminder] = useState(true);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const cells = useMemo(() => getMonthCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const eventDates = useMemo(() => new Set(state.events.map((e) => e.date)), [state.events]);

  const displayedEvents = useMemo(() => {
    const sortByDateTime = (a: CalendarEventItem, b: CalendarEventItem) =>
      a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '');
    if (selectedDate) return state.events.filter((e) => e.date === selectedDate).sort(sortByDateTime);
    return [...state.events].sort(sortByDateTime);
  }, [state.events, selectedDate]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDate(selectedDate ?? initialDate);
    setTime('10:00');
    setLocation('');
    setCategory('Meeting Vendor');
    setReminder(true);
    setNotes('');
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (evt: CalendarEventItem) => {
    setEditing(evt);
    setTitle(evt.title);
    setDate(evt.date);
    setTime(evt.time);
    setLocation(evt.location);
    setCategory(evt.category);
    setReminder(evt.reminderEnabled);
    setNotes(evt.notes ?? '');
    setErrors({});
    setSheetOpen(true);
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    const cleanTime = time.trim() || '10:00';
    if (!title.trim()) next.title = 'Judul jadwal wajib diisi.';
    if (!isValidIsoDate(date)) next.date = 'Gunakan format YYYY-MM-DD yang valid.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(cleanTime)) {
      next.time = 'Gunakan format jam HH:MM (contoh 10:00).';
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const payload = {
      title: title.trim(),
      date: date.trim(),
      time: cleanTime,
      location: location.trim(),
      category,
      reminderEnabled: reminder,
      notes: notes.trim() || undefined,
    };

    if (editing) updateEvent(editing.id, payload);
    else addEvent(payload);
    if (selectedDate && selectedDate !== payload.date) {
      const [y, m] = payload.date.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
      setSelectedDate(payload.date);
    }
    setSheetOpen(false);
  };

  const todayIso = toIsoDate(new Date());

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Kalender"
        subtitle="Jadwal meeting, fitting, dan rundown."
        onBack={() => router.back()}
        right={
          displayedEvents.length > 0 ? (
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

      <Card style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            style={styles.navBtn}
          >
            <ChevronLeft size={20} color={Colors.textPrimary} />
          </Pressable>
          <Text style={Typography.h4}>
            {MONTHS_ID[viewMonth]} {viewYear}
          </Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            style={styles.navBtn}
          >
            <ChevronRight size={20} color={Colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.weekdaysRow}>
          {WEEKDAYS_SHORT_ID.map((w) => (
            <Text key={w} style={styles.weekdayText}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {cells.map((iso, idx) => {
            if (!iso) return <View key={`empty_${idx}`} style={styles.dayCell} />;
            const dayNum = Number(iso.split('-')[2]);
            const hasEvent = eventDates.has(iso);
            const isSelected = selectedDate === iso;
            const isWeddingDay = state.wedding?.weddingDate === iso;
            const isToday = iso === todayIso;
            return (
              <Pressable
                key={iso}
                onPress={() => setSelectedDate((prev) => (prev === iso ? null : iso))}
                accessibilityRole="button"
                accessibilityLabel={`${formatDateID(iso)}${hasEvent ? ', ada jadwal' : ''}`}
                style={[
                  styles.dayCell,
                  isWeddingDay && styles.dayWedding,
                  isSelected && styles.daySelected,
                  isToday && !isSelected && styles.dayToday,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected && styles.dayTextSelected,
                    isWeddingDay && !isSelected && styles.dayTextWedding,
                  ]}
                >
                  {dayNum}
                </Text>
                {hasEvent ? (
                  <View
                    style={[
                      styles.eventDot,
                      isSelected && { backgroundColor: '#FFFFFF' },
                    ]}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionLabel
        title={selectedDate ? `JADWAL ${formatDateID(selectedDate).toUpperCase()}` : 'SEMUA JADWAL'}
        action={
          selectedDate ? (
            <Pressable
              onPress={() => setSelectedDate(null)}
              accessibilityRole="button"
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>Tampilkan semua</Text>
            </Pressable>
          ) : undefined
        }
      />

      {displayedEvents.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={28} color={Colors.primaryDark} strokeWidth={1.8} />}
          title="Belum ada jadwal"
          description={
            selectedDate
              ? 'Tidak ada agenda pada tanggal ini. Tambahkan jadwal baru bila diperlukan.'
              : 'Tambahkan jadwal meeting vendor, fitting busana, atau prewedding Anda.'
          }
          actionLabel="Tambah Jadwal"
          onAction={openAdd}
        />
      ) : (
        <View style={styles.list}>
          {displayedEvents.map((evt) => (
            <View key={evt.id} style={styles.eventRow}>
              <Pressable
                onPress={() => openEdit(evt)}
                accessibilityRole="button"
                style={styles.eventBody}
              >
                <View style={styles.badgeWrap}>
                  <StatusBadge
                    label={evt.category}
                    tone={evt.category === 'Hari H' ? 'rose' : 'sage'}
                  />
                  {evt.reminderEnabled ? <StatusBadge label="Pengingat" tone="info" /> : null}
                </View>
                <Text style={Typography.bodyMedium}>{evt.title}</Text>
                <Text style={Typography.caption}>
                  {formatDateID(evt.date)} | {evt.time}
                  {evt.location ? ` | ${evt.location}` : ''}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setDeleting(evt)}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${evt.title}`}
                style={styles.trashBtn}
              >
                <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Jadwal' : 'Jadwal Baru'}
      >
        <AppInput
          label="Judul Kegiatan"
          placeholder="Contoh: Fitting kebaya akad"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
        />
        <AppInput
          label="Tanggal (YYYY-MM-DD)"
          placeholder="2027-04-10"
          value={date}
          onChangeText={(t) => {
            setDate(t);
            if (errors.date) setErrors((p) => ({ ...p, date: '' }));
          }}
          error={errors.date}
        />
        <AppInput
          label="Waktu"
          placeholder="10:00"
          value={time}
          onChangeText={(t) => {
            setTime(t);
            if (errors.time) setErrors((p) => ({ ...p, time: '' }));
          }}
          error={errors.time}
        />
        <AppInput
          label="Lokasi (Opsional)"
          placeholder="Alamat atau nama tempat"
          value={location}
          onChangeText={setLocation}
        />
        <Text style={styles.fieldLabel}>Kategori</Text>
        <View style={styles.wrapChips}>
          {EVENT_CATEGORIES.map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
        <View style={styles.switchRow}>
          <Text style={Typography.body}>Aktifkan pengingat di Notifikasi</Text>
          <Switch
            value={reminder}
            onValueChange={setReminder}
            trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
            thumbColor={reminder ? Colors.primaryButton : '#FFFFFF'}
            accessibilityLabel="Aktifkan pengingat di Notifikasi"
          />
        </View>
        <AppInput
          label="Catatan (Opsional)"
          placeholder="Hal yang perlu dibawa"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <AppButton label={editing ? 'Simpan Perubahan' : 'Simpan Jadwal'} onPress={handleSave} />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Jadwal?"
        message={`Agenda "${deleting?.title ?? ''}" akan dihapus dari kalender.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteEvent(deleting.id);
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
  calendarCard: {
    marginBottom: Spacing.xl,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    position: 'relative',
  },
  dayToday: {
    borderWidth: 1,
    borderColor: Colors.primaryDark,
  },
  dayWedding: {
    backgroundColor: Colors.accentSoft,
  },
  daySelected: {
    backgroundColor: Colors.primaryButton,
  },
  dayText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
  },
  dayTextWedding: {
    color: Colors.accentText,
    fontFamily: Fonts.bold,
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primaryButton,
    position: 'absolute',
    bottom: 5,
  },
  clearBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  clearText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.primaryButton,
  },
  list: {
    gap: Spacing.sm,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  eventBody: {
    flex: 1,
    gap: 4,
  },
  badgeWrap: {
    flexDirection: 'row',
    gap: 6,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    marginBottom: Spacing.lg,
  },
});
