import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { Copy, RefreshCw, Share2, Trash2, UserPlus, Users } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import {
  AppButton,
  AppInput,
  BottomSheet,
  Card,
  ConfirmDialog,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from '@/components/UI';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import type { PartnerMember } from '@/types/wedding';
import { formatDateID, isValidEmail, toIsoDate } from '@/utils/format';

export default function CollaborationScreen() {
  const router = useRouter();
  const {
    state,
    isCloudEnabled,
    workspaceId,
    syncStatus,
    syncError,
    invitePartner,
    removeMember,
    regenerateInviteCode,
    joinWorkspaceByCode,
  } = useWedding();
  const code = state.wedding?.inviteCode ?? '';
  const hasCode = Boolean(code);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [regenConfirm, setRegenConfirm] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<PartnerMember | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [copyFeedback, setCopyFeedback] = useState('');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!hasCode) return;
    try {
      await Clipboard.setStringAsync(code);
      setCopyFeedback('Kode disalin');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopyFeedback(''), 2000);
    } catch {
      setCopyFeedback('Gagal menyalin kode');
    }
  };

  const handleShare = async () => {
    if (!hasCode || !state.wedding) return;
    try {
      await Share.share({
        message: `Bergabunglah ke ruang kerja Wedding Planner untuk ${state.wedding.brideName} & ${state.wedding.groomName}.\nKode undangan: ${code}`,
      });
    } catch {
      // Cancelled
    }
  };

  const handleInvite = () => {
    if (!name.trim()) {
      setError('Nama pasangan wajib diisi.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    const normalized = email.trim().toLowerCase();
    if (state.members.some((m) => m.email.trim().toLowerCase() === normalized)) {
      setError('Email ini sudah ada di daftar anggota.');
      return;
    }
    invitePartner(name, email);
    setName('');
    setEmail('');
    setError('');
    setInviteOpen(false);
  };

  const handleJoin = async () => {
    setJoinFeedback(null);
    setJoining(true);
    const res = await joinWorkspaceByCode(joinCode);
    setJoining(false);
    if (!res.ok) {
      setJoinFeedback({ tone: 'error', text: res.error || 'Gagal bergabung ke workspace.' });
      return;
    }
    setJoinFeedback({ tone: 'success', text: 'Berhasil terhubung ke workspace pasangan.' });
    setJoinCode('');
  };

  return (
    <Screen edges={['top', 'bottom']} bottomPadding={Spacing.xxxl}>
      <PageHeader
        title="Kolaborasi Pasangan"
        subtitle="Sinkronkan persiapan pernikahan di 2 perangkat."
        onBack={() => router.back()}
      />

      <Card tone="hero" style={styles.codeCard}>
        <View style={styles.codeTopRow}>
          <Text style={styles.codeLabel}>KODE UNDANGAN WORKSPACE</Text>
          <StatusBadge
            label={
              isCloudEnabled && workspaceId
                ? syncStatus === 'synced'
                  ? 'Tersinkron'
                  : syncStatus === 'syncing'
                    ? 'Menyinkronkan'
                    : syncStatus === 'error'
                      ? 'Gagal Sinkron'
                      : 'Menghubungkan'
                : 'Lokal'
            }
            tone={
              isCloudEnabled && workspaceId
                ? syncStatus === 'error'
                  ? 'error'
                  : 'success'
                : 'hero'
            }
          />
        </View>
        <Text style={styles.codeValue}>{hasCode ? code : 'Belum tersedia'}</Text>
        <Text style={styles.codeHint}>
          {isCloudEnabled
            ? 'Bagikan kode ini ke HP pasangan agar mereka dapat bergabung dan menyinkronkan perubahan secara realtime.'
            : 'Sinkronisasi 2 HP belum aktif. Isi EXPO_PUBLIC_SUPABASE_URL & KEY di file .env dan jalankan supabase/schema.sql.'}
        </Text>
        {syncError ? <Text style={styles.syncErrorText}>Error: {syncError}</Text> : null}
        {copyFeedback ? <Text style={styles.copyFeedback}>{copyFeedback}</Text> : null}

        <View style={styles.codeActions}>
          <AppButton
            label="Salin Kode"
            variant="hero"
            fullWidth={false}
            disabled={!hasCode}
            onPress={() => void handleCopy()}
            icon={<Copy size={15} color={hasCode ? Colors.heroBg : Colors.disabledText} />}
            style={styles.codeBtn}
          />
          <AppButton
            label="Bagikan"
            variant="secondary"
            fullWidth={false}
            disabled={!hasCode}
            onPress={() => void handleShare()}
            icon={<Share2 size={15} color={hasCode ? Colors.primaryDark : Colors.disabledText} />}
            style={styles.codeBtn}
          />
          <Pressable
            onPress={() => setRegenConfirm(true)}
            disabled={!hasCode}
            accessibilityRole="button"
            accessibilityLabel="Buat ulang kode undangan"
            accessibilityState={{ disabled: !hasCode }}
            style={styles.regenBtn}
          >
            <RefreshCw size={18} color={hasCode ? Colors.heroText : Colors.disabledText} />
          </Pressable>
        </View>
      </Card>

      <Pressable
        onPress={() => {
          setJoinFeedback(null);
          setJoinOpen(true);
        }}
        accessibilityRole="button"
        style={styles.joinBanner}
      >
        <View style={styles.joinIcon}>
          <Users size={20} color={Colors.primaryDark} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={Typography.bodyMedium}>Gabung dengan Kode Pasangan</Text>
          <Text style={Typography.caption}>Masukkan kode dari HP pasangan untuk sinkronisasi.</Text>
        </View>
      </Pressable>

      <SectionLabel
        title="ANGGOTA WORKSPACE"
        action={
          <Pressable
            onPress={() => setInviteOpen(true)}
            accessibilityRole="button"
            style={styles.inviteLink}
          >
            <UserPlus size={16} color={Colors.primaryButton} />
            <Text style={styles.inviteLinkText}>Undang</Text>
          </Pressable>
        }
      />
      <Card style={styles.listCard}>
        {state.members.length === 0 ? (
          <Text style={[Typography.body, { paddingVertical: Spacing.md }]}>
            Belum ada anggota terdaftar.
          </Text>
        ) : (
          state.members.map((m, idx) => (
            <View key={m.id} style={[styles.memberRow, idx > 0 && styles.memberBorder]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={Typography.bodyMedium}>{m.name}</Text>
                <Text style={Typography.caption}>{m.email}</Text>
                <View style={styles.memberBadges}>
                  <StatusBadge label={m.role} tone={m.role === 'Owner' ? 'sage' : 'info'} />
                  <StatusBadge
                    label={m.status}
                    tone={m.status === 'Aktif' ? 'success' : 'warning'}
                  />
                </View>
              </View>
              {m.role !== 'Owner' ? (
                <Pressable
                  onPress={() => setMemberToRemove(m)}
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus ${m.name}`}
                  style={styles.trashBtn}
                >
                  <Trash2 size={17} color={Colors.errorText} />
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </Card>

      <SectionLabel title="RIWAYAT AKTIVITAS" />
      <Card style={styles.listCard}>
        {state.activities.length === 0 ? (
          <Text style={[Typography.body, { paddingVertical: Spacing.md }]}>
            Belum ada aktivitas tercatat.
          </Text>
        ) : (
          state.activities.slice(0, 12).map((act, idx) => {
            const parsedDate = new Date(act.timestamp);
            const dateLabel = Number.isNaN(parsedDate.getTime())
              ? '-'
              : formatDateID(toIsoDate(parsedDate));
            return (
              <View key={act.id} style={[styles.actRow, idx > 0 && styles.memberBorder]}>
                <Text style={Typography.body}>{act.message}</Text>
                <Text style={Typography.caption}>
                  {act.actor} · {dateLabel}
                </Text>
              </View>
            );
          })
        )}
      </Card>

      <BottomSheet
        visible={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setName('');
          setEmail('');
          setError('');
        }}
        title="Catat Undangan Pasangan"
        footer={<AppButton label="Tambahkan ke Daftar" onPress={handleInvite} />}
      >
        <AppInput
          label="Nama Pasangan"
          placeholder="Nama calon pasangan"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError('');
          }}
        />
        <AppInput
          label="Alamat Email"
          placeholder="pasangan@email.com"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            if (error) setError('');
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          error={error || undefined}
        />
      </BottomSheet>

      <BottomSheet
        visible={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Gabung Workspace Pasangan"
        footer={
          <AppButton
            label="Gabung Sekarang"
            loading={joining}
            onPress={() => void handleJoin()}
          />
        }
      >
        <AppInput
          label="Kode Undangan"
          placeholder="WP-XXXXXX"
          value={joinCode}
          onChangeText={(t) => {
            setJoinCode(t.toUpperCase());
            if (joinFeedback) setJoinFeedback(null);
          }}
          autoCapitalize="characters"
          hint="Minta kode 6 karakter dari menu Kolaborasi Pasangan di HP pasangan Anda."
        />
        {joinFeedback ? (
          <Text
            style={[
              styles.joinFeedback,
              joinFeedback.tone === 'error'
                ? { color: Colors.errorText }
                : { color: Colors.successText },
            ]}
          >
            {joinFeedback.text}
          </Text>
        ) : null}
      </BottomSheet>

      <ConfirmDialog
        visible={regenConfirm}
        title="Buat ulang kode undangan?"
        message="Kode lama tidak akan bisa dipakai pasangan baru untuk bergabung."
        confirmLabel="Buat Ulang"
        danger={false}
        onCancel={() => setRegenConfirm(false)}
        onConfirm={() => {
          setRegenConfirm(false);
          void regenerateInviteCode().then((res) => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            setCopyFeedback(res.ok ? 'Kode undangan diperbarui' : res.error || 'Gagal memperbarui kode');
            copyTimerRef.current = setTimeout(() => setCopyFeedback(''), 2500);
          });
        }}
      />

      <ConfirmDialog
        visible={Boolean(memberToRemove)}
        title="Hapus anggota?"
        message={memberToRemove ? `${memberToRemove.name} akan dihapus dari daftar anggota workspace.` : 'Anggota akan dihapus dari workspace.'}
        onCancel={() => setMemberToRemove(null)}
        onConfirm={() => {
          const target = memberToRemove;
          setMemberToRemove(null);
          if (target) {
            void removeMember(target.id).then((res) => {
              if (!res.ok) {
                if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                setCopyFeedback(res.error || 'Gagal menghapus anggota.');
                copyTimerRef.current = setTimeout(() => setCopyFeedback(''), 3000);
              }
            });
          }
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  codeCard: {
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  codeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  codeLabel: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: Colors.heroAccent,
  },
  codeValue: {
    fontFamily: Fonts.bold,
    fontSize: 30,
    letterSpacing: 2,
    color: Colors.heroText,
  },
  codeHint: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.heroTextMuted,
  },
  syncErrorText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.heroAccent,
  },
  copyFeedback: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.heroAccent,
  },
  codeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  codeBtn: {
    minHeight: 44,
  },
  regenBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.heroSubBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1.25,
    borderColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  joinIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinFeedback: {
    ...Typography.caption,
    marginBottom: Spacing.md,
  },
  inviteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: Spacing.xs,
  },
  inviteLinkText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.primaryButton,
  },
  listCard: {
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.xl,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  memberBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  memberBadges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  trashBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actRow: {
    paddingVertical: Spacing.md,
    gap: 2,
  },
});
