import { useRouter } from 'expo-router';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Cloud,
  FileText,
  HardDrive,
  Heart,
  Images,
  LayoutGrid,
  Mail,
  Users,
} from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AnimatedCheckPop,
  AnimatedEntrance,
  PressableScale,
  triggerHaptic,
} from '@/components/Motion';
import { Screen } from '@/components/Screen';
import {
  Card,
  ErrorBanner,
  IconButton,
  ProgressBar,
  SectionLabel,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import {
  computeBudgetSummary,
  computePreparationProgress,
  computeRsvpSummary,
  formatDateID,
  formatRelativeDueID,
  formatRupiah,
  formatRupiahCompact,
  getDaysUntil,
} from '@/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const {
    state,
    storageError,
    clearStorageError,
    toggleTask,
    unreadNotificationCount,
    syncStatus,
    isCloudEnabled,
    workspaceId,
  } = useWedding();

  const wedding = state.wedding;
  const userName = state.user?.fullName?.split(' ')[0] || 'Pengantin';
  const daysLeft = wedding ? getDaysUntil(wedding.weddingDate) : null;
  const progress = computePreparationProgress(state.tasks);
  const budget = computeBudgetSummary(wedding?.estimatedBudget ?? 0, state.expenses);
  const rsvp = computeRsvpSummary(state.guests);
  const confirmedVendors = state.vendors.filter((v) => v.bookingStatus === 'Terkonfirmasi').length;

  const paidPct = budget.totalBudget > 0 ? (budget.spent / budget.totalBudget) * 100 : 0;
  const unpaidCommitted = Math.max(0, budget.allocated - budget.spent);
  const committedPct = budget.totalBudget > 0 ? (unpaidCommitted / budget.totalBudget) * 100 : 0;

  const upcomingTasks = state.tasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 3);

  const upcomingEvents = state.events
    .filter((e) => {
      const d = getDaysUntil(e.date);
      return d !== null && d >= 0 && e.category !== 'Hari H';
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 2);

  const quickItems = [
    {
      label: 'Daftar Tamu',
      sub: `${rsvp.totalPax} pax · ${rsvp.attending} hadir`,
      icon: Users,
      tintBg: Colors.primaryLight,
      tintFg: Colors.primaryDark,
      route: '/guests',
    },
    {
      label: 'Kalender',
      sub: `${state.events.length} jadwal`,
      icon: CalendarDays,
      tintBg: Colors.infoBg,
      tintFg: Colors.infoText,
      route: '/calendar',
    },
    {
      label: 'Moodboard',
      sub: `${state.moodboards.length} referensi`,
      icon: Images,
      tintBg: Colors.accentSoft,
      tintFg: Colors.accentText,
      route: '/inspiration',
    },
    {
      label: 'Undangan',
      sub: state.invitation.template,
      icon: Mail,
      tintBg: Colors.warningBg,
      tintFg: Colors.warningText,
      route: '/invitation',
    },
    {
      label: 'Denah Meja',
      sub: `${state.tables.length} meja`,
      icon: LayoutGrid,
      tintBg: Colors.successBg,
      tintFg: Colors.successText,
      route: '/seating',
    },
    {
      label: 'Dokumen',
      sub: `${state.documents.length} berkas`,
      icon: FileText,
      tintBg: Colors.surfaceMuted,
      tintFg: Colors.textPrimary,
      route: '/documents',
    },
  ] as const;

  const syncLabel =
    !isCloudEnabled || !workspaceId
      ? 'Mode lokal'
      : syncStatus === 'synced'
        ? 'Tersinkron'
        : syncStatus === 'syncing'
          ? 'Menyinkronkan...'
          : syncStatus === 'error'
            ? 'Gagal sinkron'
            : 'Menghubungkan...';

  return (
    <Screen bottomPadding={124}>
      <View style={styles.greetingRow}>
        <View style={styles.greetingCopy}>
          <Text style={Typography.h2}>Halo, {userName}</Text>
          <Pressable
            onPress={() => router.push('/collaboration')}
            accessibilityRole="button"
            accessibilityLabel={`Status sinkronisasi: ${syncLabel}`}
            style={styles.syncPill}
          >
            {isCloudEnabled && workspaceId ? (
              <Cloud size={13} color={syncStatus === 'error' ? Colors.errorText : Colors.successText} strokeWidth={2.2} />
            ) : (
              <HardDrive size={13} color={Colors.textSecondary} strokeWidth={2.2} />
            )}
            <Text
              style={[
                styles.syncText,
                isCloudEnabled && workspaceId && syncStatus === 'synced' && { color: Colors.successText },
                syncStatus === 'error' && { color: Colors.errorText },
              ]}
            >
              {syncLabel}
            </Text>
          </Pressable>
        </View>
        <IconButton
          icon={<Bell size={22} color={Colors.textPrimary} strokeWidth={2} />}
          onPress={() => router.push('/notifications')}
          accessibilityLabel={`Notifikasi, ${unreadNotificationCount} belum dibaca`}
          badgeCount={unreadNotificationCount}
          style={styles.bellBtn}
        />
      </View>

      {storageError ? <ErrorBanner message={storageError} onDismiss={clearStorageError} /> : null}

      {/* Deep Forest Sage focal countdown hero */}
      <AnimatedEntrance delay={0} offsetY={8} duration={240}>
        <PressableScale
          scaleTo={0.98}
          haptic="selection"
          containerStyle={styles.cardGap}
          onPress={() => router.push('/(auth)/setup')}
          accessibilityRole="button"
          accessibilityLabel="Edit informasi pernikahan"
        >
          <Card tone="hero" style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroCoupleRow}>
              {wedding?.couplePhotoUri ? (
                <Image source={{ uri: wedding.couplePhotoUri }} style={styles.heroAvatar} />
              ) : (
                <View style={styles.heroHeartBox}>
                  <Heart size={16} color={Colors.heroAccent} fill={Colors.heroAccent} strokeWidth={1.6} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>PERNIKAHAN KAMI</Text>
                <Text style={styles.coupleNames} numberOfLines={1}>
                  {wedding ? `${wedding.brideName} & ${wedding.groomName}` : 'Belum diatur'}
                </Text>
              </View>
            </View>
            <View style={styles.heroEditHint}>
              <Text style={styles.heroEditText}>Edit</Text>
              <ChevronRight size={14} color={Colors.heroTextMuted} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={styles.countdownNumber}>
            {daysLeft === null
              ? 'Atur tanggal'
              : daysLeft > 0
                ? `${daysLeft} Hari Lagi`
                : daysLeft === 0
                  ? 'Hari Ini!'
                  : `${Math.abs(daysLeft)} Hari Berlalu`}
          </Text>
          <Text style={styles.weddingMeta}>
            {wedding
              ? `${formatDateID(wedding.weddingDate)}  ·  ${wedding.location}`
              : 'Ketuk untuk mengisi detail pernikahan'}
          </Text>

          <View style={styles.heroProgressWrap}>
            <View style={styles.heroProgressHeader}>
              <Text style={styles.heroProgressLabel}>Progres persiapan</Text>
              <Text style={styles.heroProgressVal}>
                {progress.percent}% ({progress.completed}/{progress.total})
              </Text>
            </View>
            <ProgressBar
              percent={progress.percent}
              color={Colors.heroAccent}
              trackColor={Colors.heroTrack}
              height={8}
            />
          </View>
          </Card>
        </PressableScale>
      </AnimatedEntrance>

      {/* Budget overview card with dual committed/paid bar */}
      <AnimatedEntrance delay={50} offsetY={8} duration={240}>
        <PressableScale
          scaleTo={0.98}
          haptic="selection"
          containerStyle={styles.budgetCardWrap}
          onPress={() => router.push('/(tabs)/budget')}
          accessibilityRole="button"
          accessibilityLabel="Buka rincian anggaran"
        >
          <Card style={styles.budgetCard}>
          <View style={styles.budgetTop}>
            <View style={{ flex: 1 }}>
              <Text style={Typography.caption}>Anggaran Pernikahan</Text>
              <Text style={styles.budgetTotal}>{formatRupiah(budget.totalBudget)}</Text>
            </View>
            <View style={styles.detailCue}>
              <Text style={styles.detailCueText}>Detail</Text>
              <ChevronRight size={16} color={Colors.primaryDark} strokeWidth={2.2} />
            </View>
          </View>

          <View style={styles.budgetBarWrap}>
            <ProgressBar
              percent={paidPct}
              secondaryPercent={committedPct}
              color={budget.remaining < 0 ? Colors.error : Colors.primary}
              secondaryColor={Colors.warning}
              height={10}
            />
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
                <Text style={Typography.caption}>Terbayar {formatRupiahCompact(budget.spent)}</Text>
              </View>
              {unpaidCommitted > 0 ? (
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.warning }]} />
                  <Text style={Typography.caption}>
                    Sisa tagihan {formatRupiahCompact(unpaidCommitted)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.budgetBottom}>
            <View style={styles.miniMetric}>
              <Text style={Typography.caption}>Sisa Dana</Text>
              <Text
                style={[
                  styles.miniMetricVal,
                  budget.remaining < 0 && { color: Colors.errorText },
                ]}
              >
                {formatRupiahCompact(budget.remaining)}
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.miniMetric}>
              <Text style={Typography.caption}>Tamu Hadir</Text>
              <Text style={styles.miniMetricVal}>{rsvp.attending} pax</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.miniMetric}>
              <Text style={Typography.caption}>Vendor Fix</Text>
              <Text style={styles.miniMetricVal}>{confirmedVendors}</Text>
            </View>
          </View>
          </Card>
        </PressableScale>
      </AnimatedEntrance>

      {/* Upcoming tasks */}
      <AnimatedEntrance delay={90} offsetY={8} duration={240}>
      <SectionLabel
        title="TUGAS TERDEKAT"
        action={
          <Pressable
            onPress={() => router.push('/(tabs)/tasks')}
            accessibilityRole="button"
            style={styles.seeAllBtn}
          >
            <Text style={styles.seeAllText}>Lihat semua</Text>
          </Pressable>
        }
      />
      {upcomingTasks.length === 0 ? (
        <Card elevated={false} style={styles.inlineEmpty}>
          <Text style={Typography.body}>
            {state.tasks.length === 0
              ? 'Belum ada tugas. Tambahkan tugas pertama Anda di tab Tugas.'
              : 'Semua tugas sudah selesai.'}
          </Text>
        </Card>
      ) : (
        <View style={styles.taskList}>
          {upcomingTasks.map((task) => {
            const rel = formatRelativeDueID(task.dueDate);
            const isOverdue = rel.startsWith('Terlambat');
            return (
              <PressableScale
                key={task.id}
                scaleTo={0.985}
                onPress={() => {
                  triggerHaptic(task.completed ? 'selection' : 'success');
                  toggleTask(task.id);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: task.completed }}
                accessibilityLabel={`Tandai selesai: ${task.title}`}
                style={[styles.taskRow, isOverdue && styles.taskRowOverdue]}
              >
                <AnimatedCheckPop checked={task.completed}>
                  <View style={[styles.checkCircle, isOverdue && styles.checkCircleOverdue]}>
                    {task.completed ? <Check size={14} color="#FFFFFF" strokeWidth={2.5} /> : null}
                  </View>
                </AnimatedCheckPop>
                <View style={styles.taskTextWrap}>
                  <Text style={Typography.bodyMedium} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <Text style={[Typography.caption, isOverdue && { color: Colors.errorText }]}>
                    {rel} · {task.category}
                  </Text>
                </View>
                <StatusBadge
                  label={task.priority}
                  tone={
                    task.priority === 'Tinggi'
                      ? 'error'
                      : task.priority === 'Sedang'
                        ? 'warning'
                        : 'neutral'
                  }
                />
              </PressableScale>
            );
          })}
        </View>
      )}

      </AnimatedEntrance>

      {/* Upcoming events if any */}
      {upcomingEvents.length > 0 ? (
        <AnimatedEntrance delay={105} offsetY={8} duration={240} style={styles.eventsWrap}>
          <SectionLabel
            title="JADWAL MENDATANG"
            action={
              <Pressable
                onPress={() => router.push('/calendar')}
                accessibilityRole="button"
                style={styles.seeAllBtn}
              >
                <Text style={styles.seeAllText}>Kalender</Text>
              </Pressable>
            }
          />
          <Card style={styles.eventsCard}>
            {upcomingEvents.map((evt, idx) => (
              <PressableScale
                key={evt.id}
                scaleTo={0.985}
                haptic="selection"
                onPress={() => router.push('/calendar')}
                accessibilityRole="button"
                style={[styles.eventRow, idx > 0 && styles.eventBorder]}
              >
                <View style={styles.eventCopy}>
                  <Text style={Typography.bodyMedium}>{evt.title}</Text>
                  <Text style={Typography.caption}>
                    {formatDateID(evt.date)} · {evt.time}
                  </Text>
                </View>
                <ChevronRight size={18} color={Colors.textSecondary} />
              </PressableScale>
            ))}
          </Card>
        </AnimatedEntrance>
      ) : null}

      {/* Quick access grid with distinct tinted icon badges */}
      <AnimatedEntrance delay={120} offsetY={8} duration={240}>
      <SectionLabel title="FITUR LAINNYA" />
      <View style={styles.quickGrid}>
        {quickItems.map((item) => {
          const Icon = item.icon;
          return (
            <PressableScale
              key={item.route}
              scaleTo={0.95}
              haptic="selection"
              containerStyle={styles.quickCellWrap}
              onPress={() => router.push(item.route)}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}, ${item.sub}`}
              style={styles.quickCell}
            >
              <View style={[styles.quickIconBox, { backgroundColor: item.tintBg }]}>
                <Icon size={20} color={item.tintFg} strokeWidth={2} />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
              <Text style={Typography.caption} numberOfLines={1}>
                {item.sub}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      </AnimatedEntrance>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  greetingCopy: {
    flex: 1,
    gap: 4,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingVertical: 2,
    minHeight: 24,
  },
  syncText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  bellBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardGap: {
    marginBottom: Spacing.lg,
  },
  heroCard: {
    padding: Spacing.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  heroCoupleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  heroAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.heroAccent,
  },
  heroHeartBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.heroSubBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.heroAccent,
  },
  coupleNames: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    color: Colors.heroText,
    marginTop: 1,
  },
  heroEditHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.heroSubBg,
  },
  heroEditText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.heroTextMuted,
  },
  countdownNumber: {
    fontFamily: Fonts.bold,
    fontSize: 34,
    lineHeight: 40,
    color: Colors.heroText,
    letterSpacing: -0.5,
  },
  weddingMeta: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.heroTextMuted,
    marginTop: 4,
  },
  heroProgressWrap: {
    marginTop: Spacing.xl,
    gap: Spacing.sm,
  },
  heroProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroProgressLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.heroTextMuted,
  },
  heroProgressVal: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.heroAccent,
  },

  budgetCardWrap: {
    marginBottom: Spacing.xl,
  },
  budgetCard: {},
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  budgetTotal: {
    fontFamily: Fonts.bold,
    fontSize: 23,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  detailCue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingTop: 2,
  },
  detailCueText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryDark,
  },
  budgetBarWrap: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  budgetBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
  },
  miniMetric: {
    flex: 1,
    gap: 2,
  },
  miniMetricVal: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm,
  },

  seeAllBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
  },
  seeAllText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryButton,
  },
  inlineEmpty: {
    marginBottom: Spacing.xl,
  },
  taskList: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    minHeight: 62,
  },
  taskRowOverdue: {
    backgroundColor: Colors.errorBg,
    borderColor: '#E9B9B9',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleOverdue: {
    borderColor: Colors.error,
  },
  taskTextWrap: {
    flex: 1,
    gap: 2,
  },

  eventsWrap: {
    marginBottom: Spacing.xl,
  },
  eventsCard: {
    paddingVertical: Spacing.xs,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    minHeight: 54,
  },
  eventBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  eventCopy: {
    flex: 1,
    gap: 2,
  },

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  quickCellWrap: {
    width: '47.5%',
    flexGrow: 1,
  },
  quickCell: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    minHeight: 108,
    justifyContent: 'space-between',
  },
  quickIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
  },
  pressed: {
    opacity: 0.72,
  },
});
