import { Check, ListChecks, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AnimatedCheckPop, AnimatedEntrance, triggerHaptic } from '@/components/Motion';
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
import type { TaskCategory, TaskItem, TaskPriority } from '@/types/wedding';
import {
  addDaysIso,
  computePreparationProgress,
  formatRelativeDueID,
  isValidIsoDate,
  toIsoDate,
} from '@/utils/format';

const CATEGORIES: TaskCategory[] = [
  'Administrasi',
  'Venue',
  'Katering',
  'Dekorasi',
  'Busana',
  'Rias',
  'Dokumentasi',
  'Undangan',
  'Lainnya',
];
const PRIORITIES: TaskPriority[] = ['Tinggi', 'Sedang', 'Rendah'];
const ASSIGNEES: TaskItem['assignee'][] = ['Berdua', 'Pengantin Wanita', 'Pengantin Pria'];

export default function TasksScreen() {
  const { state, addTask, updateTask, toggleTask, deleteTask, loadStarterTasks } = useWedding();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Selesai'>('Semua');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | TaskCategory>('Semua');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleting, setDeleting] = useState<TaskItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Venue');
  const [dueDate, setDueDate] = useState(addDaysIso(toIsoDate(new Date()), 7));
  const [priority, setPriority] = useState<TaskPriority>('Sedang');
  const [assignee, setAssignee] = useState<TaskItem['assignee']>('Berdua');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const progress = computePreparationProgress(state.tasks);
  const hasFilter = statusFilter !== 'Semua' || categoryFilter !== 'Semua' || query.trim().length > 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.tasks
      .filter((t) => {
        if (statusFilter === 'Aktif' && t.completed) return false;
        if (statusFilter === 'Selesai' && !t.completed) return false;
        if (categoryFilter !== 'Semua' && t.category !== categoryFilter) return false;
        if (q && !`${t.title} ${t.category} ${t.assignee}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [state.tasks, statusFilter, categoryFilter, query]);

  const overdueTasks = filtered.filter(
    (t) => !t.completed && formatRelativeDueID(t.dueDate).startsWith('Terlambat')
  );
  const activeTasks = filtered.filter(
    (t) => !t.completed && !formatRelativeDueID(t.dueDate).startsWith('Terlambat')
  );
  const doneTasks = filtered.filter((t) => t.completed);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Venue');
    setDueDate(addDaysIso(toIsoDate(new Date()), 7));
    setPriority('Sedang');
    setAssignee('Berdua');
    setNotes('');
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditing(task);
    setTitle(task.title);
    setCategory(task.category);
    setDueDate(task.dueDate);
    setPriority(task.priority);
    setAssignee(task.assignee);
    setNotes(task.notes ?? '');
    setErrors({});
    setSheetOpen(true);
  };

  const handleSave = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Judul tugas wajib diisi.';
    if (!isValidIsoDate(dueDate)) next.dueDate = 'Gunakan format YYYY-MM-DD yang valid.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    if (editing) {
      updateTask(editing.id, {
        title: title.trim(),
        category,
        dueDate: dueDate.trim(),
        priority,
        assignee,
        notes: notes.trim() || undefined,
      });
    } else {
      addTask({
        title: title.trim(),
        category,
        dueDate: dueDate.trim(),
        priority,
        assignee,
        notes: notes.trim() || undefined,
      });
    }
    setSheetOpen(false);
  };

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('Semua');
    setCategoryFilter('Semua');
  };

  const renderTaskRow = (task: TaskItem) => {
    const rel = formatRelativeDueID(task.dueDate);
    const overdue = !task.completed && rel.startsWith('Terlambat');
    return (
      <View key={task.id} style={[styles.row, overdue && styles.rowOverdue]}>
        <Pressable
          onPress={() => {
            triggerHaptic(task.completed ? 'selection' : 'success');
            toggleTask(task.id);
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={`Tandai ${task.title}`}
          style={styles.checkTouch}
        >
          <AnimatedCheckPop checked={task.completed}>
            <View
              style={[
                styles.checkBox,
                overdue && styles.checkBoxOverdue,
                task.completed && styles.checkBoxDone,
              ]}
            >
              {task.completed ? <Check size={14} color="#FFFFFF" strokeWidth={2.8} /> : null}
            </View>
          </AnimatedCheckPop>
        </Pressable>
        <Pressable
          onPress={() => openEdit(task)}
          accessibilityRole="button"
          accessibilityLabel={`Sunting ${task.title}`}
          style={styles.rowBody}
        >
          <Text style={[Typography.bodyMedium, task.completed && styles.taskTitleDone]}>
            {task.title}
          </Text>
          <Text style={[Typography.caption, overdue && { color: Colors.errorText }]}>
            {task.completed ? 'Selesai' : rel} · {task.category} · {task.assignee}
          </Text>
          <View style={styles.rowMeta}>
            <StatusBadge
              label={task.priority}
              tone={
                task.completed
                  ? 'success'
                  : task.priority === 'Tinggi'
                    ? 'error'
                    : task.priority === 'Sedang'
                      ? 'warning'
                      : 'neutral'
              }
            />
          </View>
        </Pressable>
        <Pressable
          onPress={() => setDeleting(task)}
          accessibilityRole="button"
          accessibilityLabel={`Hapus ${task.title}`}
          style={styles.trashBtn}
        >
          <Trash2 size={18} color={Colors.errorText} strokeWidth={1.9} />
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <Screen bottomPadding={188}>
        <PageHeader
          title="Checklist"
          subtitle={`${progress.completed} dari ${progress.total} tugas selesai`}
        />

        <AnimatedEntrance delay={40}>
          <Card tone="sage" elevated={false} style={styles.progressBox}>
            <View style={styles.progressRow}>
              <Text style={Typography.bodyMedium}>Progres Keseluruhan</Text>
              <Text style={styles.progressPct}>{progress.percent}%</Text>
            </View>
            <ProgressBar percent={progress.percent} height={10} />
          </Card>
        </AnimatedEntrance>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari tugas atau penanggung jawab..."
          placeholderTextColor={Colors.textSecondary}
          accessibilityLabel="Cari tugas"
          style={styles.searchInput}
        />

        <View style={styles.statusTabs}>
          {(['Semua', 'Aktif', 'Selesai'] as const).map((tab) => (
            <Chip
              key={tab}
              label={tab}
              active={statusFilter === tab}
              onPress={() => setStatusFilter(tab)}
            />
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <Chip
            label="Semua Kategori"
            active={categoryFilter === 'Semua'}
            onPress={() => setCategoryFilter('Semua')}
          />
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              active={categoryFilter === cat}
              onPress={() => setCategoryFilter(cat)}
            />
          ))}
        </ScrollView>

        {hasFilter && state.tasks.length > 0 ? (
          <View style={styles.filterSummary}>
            <Text style={Typography.caption}>Menampilkan {filtered.length} tugas</Text>
            <Pressable onPress={resetFilters} accessibilityRole="button" style={styles.resetBtn}>
              <Text style={styles.resetText}>Reset filter</Text>
            </Pressable>
          </View>
        ) : null}

        {state.tasks.length === 0 ? (
          <View>
            <EmptyState
              icon={<ListChecks size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
              title="Belum ada tugas"
              description="Susun persiapan pernikahan dengan menambah tugas atau memuat template awal."
              actionLabel="Tambah Tugas Pertama"
              onAction={openAdd}
            />
            <View style={styles.centerWrap}>
              <AppButton
                label="Muat 8 Tugas Template"
                variant="secondary"
                fullWidth={false}
                onPress={loadStarterTasks}
              />
            </View>
          </View>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={28} color={Colors.primaryDark} strokeWidth={1.9} />}
            title="Tidak ada tugas yang cocok"
            description="Ubah pencarian atau filter untuk melihat tugas lain."
            actionLabel="Reset Filter"
            onAction={resetFilters}
          />
        ) : (
          <View style={styles.groups}>
            {overdueTasks.length > 0 ? (
              <View style={styles.group}>
                <SectionLabel title={`TERLAMBAT (${overdueTasks.length})`} />
                <View style={styles.list}>{overdueTasks.map(renderTaskRow)}</View>
              </View>
            ) : null}
            {activeTasks.length > 0 ? (
              <View style={styles.group}>
                <SectionLabel title={`PERLU DIKERJAKAN (${activeTasks.length})`} />
                <View style={styles.list}>{activeTasks.map(renderTaskRow)}</View>
              </View>
            ) : null}
            {doneTasks.length > 0 ? (
              <View style={styles.group}>
                <SectionLabel title={`SELESAI (${doneTasks.length})`} />
                <View style={styles.list}>{doneTasks.map(renderTaskRow)}</View>
              </View>
            ) : null}
          </View>
        )}
      </Screen>

      {state.tasks.length > 0 ? (
        <FAB label="Tugas" onPress={openAdd} accessibilityLabel="Tambah tugas baru" aboveTabBar />
      ) : null}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Tugas' : 'Tugas Baru'}
        footer={
          <AppButton label={editing ? 'Simpan Perubahan' : 'Simpan Tugas'} onPress={handleSave} />
        }
      >
        <AppInput
          label="Judul Tugas"
          placeholder="Contoh: Pesan dekorasi pelaminan"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
        />

        <AppInput
          label="Tenggat Waktu (YYYY-MM-DD)"
          placeholder="2027-01-15"
          value={dueDate}
          onChangeText={(t) => {
            setDueDate(t);
            if (errors.dueDate) setErrors((p) => ({ ...p, dueDate: '' }));
          }}
          error={errors.dueDate}
          containerStyle={{ marginBottom: Spacing.sm }}
        />
        <View style={styles.quickDates}>
          {[
            { label: 'Hari ini', offset: 0 },
            { label: '+7 hari', offset: 7 },
            { label: '+30 hari', offset: 30 },
          ].map((preset) => (
            <Chip
              key={preset.label}
              label={preset.label}
              active={dueDate === addDaysIso(toIsoDate(new Date()), preset.offset)}
              onPress={() => {
                setDueDate(addDaysIso(toIsoDate(new Date()), preset.offset));
                if (errors.dueDate) setErrors((p) => ({ ...p, dueDate: '' }));
              }}
            />
          ))}
        </View>

        <Text style={styles.fieldLabel}>Kategori</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hChips}
        >
          {CATEGORIES.map((cat) => (
            <Chip key={cat} label={cat} active={category === cat} onPress={() => setCategory(cat)} />
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>Prioritas</Text>
        <View style={styles.wrapChips}>
          {PRIORITIES.map((p) => (
            <Chip key={p} label={p} active={priority === p} onPress={() => setPriority(p)} />
          ))}
        </View>

        <Text style={styles.fieldLabel}>Penanggung Jawab</Text>
        <View style={styles.wrapChips}>
          {ASSIGNEES.map((a) => (
            <Chip key={a} label={a} active={assignee === a} onPress={() => setAssignee(a)} />
          ))}
        </View>

        <AppInput
          label="Catatan (Opsional)"
          placeholder="Tambahkan detail penting"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleting)}
        title="Hapus Tugas?"
        message={`Tugas "${deleting?.title ?? ''}" akan dihapus dari checklist Anda.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteTask(deleting.id);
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
  progressBox: {
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressPct: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primaryDark,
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
  statusTabs: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  categoryScroll: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  filterSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  resetBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  resetText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryButton,
  },
  groups: {
    gap: Spacing.xl,
  },
  group: {
    gap: Spacing.xs,
  },
  list: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.xs,
  },
  rowOverdue: {
    backgroundColor: Colors.errorBg,
    borderColor: '#E9B9B9',
  },
  checkTouch: {
    width: 48,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOverdue: {
    borderColor: Colors.error,
  },
  checkBoxDone: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  rowBody: {
    flex: 1,
    paddingTop: 2,
    gap: 4,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  rowMeta: {
    marginTop: 2,
  },
  trashBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrap: {
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  quickDates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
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
