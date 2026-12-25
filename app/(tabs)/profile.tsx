import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  CircleHelp,
  Download,
  Heart,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
  UserRound,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';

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
import { Colors, Fonts, Spacing, Typography } from '@/constants/theme';
import { useWedding } from '@/context/WeddingContext';
import { isValidEmail } from '@/utils/format';
import { checkAndApplyOtaUpdate, getOtaInfo, type OtaInfo } from '@/utils/ota';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    state,
    isCloudEnabled,
    workspaceId,
    syncStatus,
    updateUserProfile,
    updateNotificationPrefs,
    logoutAccount,
    deleteAccount,
    exportStateJson,
    importStateJson,
  } = useWedding();

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [fullName, setFullName] = useState(state.user?.fullName ?? '');
  const [email, setEmail] = useState(state.user?.email ?? '');
  const [nameErr, setNameErr] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const mountedRef = useRef(true);
  const importingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [otaInfo, setOtaInfo] = useState<OtaInfo | null>(null);
  const [checkingOta, setCheckingOta] = useState(false);
  const [otaFeedback, setOtaFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [dataFeedback, setDataFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getOtaInfo()
      .then((info) => {
        if (active) setOtaInfo(info);
      })
      .catch(() => {
        if (active) setOtaInfo(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleExportJson = async () => {
    setDataFeedback(null);
    try {
      const json = exportStateJson();
      await Share.share({ message: json, title: 'wedding-planner-backup.json' });
    } catch {
      setDataFeedback({ tone: 'error', text: 'Gagal membuka dialog ekspor backup.' });
    }
  };

  const handleImportJson = async () => {
    if (importingRef.current) return;
    importingRef.current = true;
    setDataFeedback(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      let raw = '';
      if (Platform.OS === 'web' && asset.file) {
        raw = await asset.file.text();
      } else {
        const res = await fetch(asset.uri);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        raw = await res.text();
      }
      const result = importStateJson(raw);
      if (result.ok) {
        setDataFeedback({ tone: 'success', text: `Data dari "${asset.name}" berhasil dimuat.` });
      } else {
        setDataFeedback({ tone: 'error', text: result.error || 'Impor gagal.' });
      }
    } catch {
      setDataFeedback({ tone: 'error', text: 'Gagal membaca file JSON yang dipilih.' });
    } finally {
      importingRef.current = false;
    }
  };

  const handleCheckOta = async () => {
    if (checkingOta) return;
    setCheckingOta(true);
    setOtaFeedback(null);
    try {
      const res = await checkAndApplyOtaUpdate();
      if (!mountedRef.current) return;
      setOtaFeedback({
        tone:
          res.status === 'error'
            ? 'error'
            : res.status === 'updated' || res.status === 'up-to-date'
              ? 'success'
              : 'info',
        text: res.message,
      });
    } catch {
      if (mountedRef.current) {
        setOtaFeedback({ tone: 'error', text: 'Gagal mengecek pembaruan saat ini.' });
      }
    } finally {
      if (mountedRef.current) setCheckingOta(false);
    }
  };

  const handleSaveProfile = () => {
    const nextNameErr = fullName.trim().length < 2 ? 'Nama lengkap minimal 2 karakter.' : '';
    const nextEmailErr = !isValidEmail(email) ? 'Masukkan alamat email yang valid.' : '';
    setNameErr(nextNameErr);
    setEmailErr(nextEmailErr);
    if (nextNameErr || nextEmailErr) return;
    updateUserProfile(fullName, email);
    setEditProfileOpen(false);
  };

  const initials =
    (state.user?.fullName || 'WP')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => (Array.from(p)[0] ?? '').toUpperCase())
      .join('') || 'WP';

  return (
    <Screen bottomPadding={124}>
      <PageHeader title="Profil" />

      <Card tone="hero" style={styles.identityCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.identityCopy}>
          <Text style={styles.identityName}>{state.user?.fullName || 'Pengguna'}</Text>
          <Text style={styles.identityEmail}>{state.user?.email || 'Belum ada email'}</Text>
          <View style={styles.roleWrap}>
            <StatusBadge label={state.user?.role || 'Owner'} tone="hero" />
            <StatusBadge
              label={
                isCloudEnabled && workspaceId
                  ? syncStatus === 'synced'
                    ? 'Cloud Tersinkron'
                    : 'Cloud Aktif'
                  : 'Mode Lokal'
              }
              tone={isCloudEnabled && workspaceId ? 'success' : 'neutral'}
            />
          </View>
        </View>
      </Card>

      <SectionLabel title="PERNIKAHAN & KOLABORASI" />
      <Card style={styles.menuCard}>
        <MenuRow
          icon={<Heart size={20} color={Colors.accent} strokeWidth={2} />}
          label="Informasi Pernikahan"
          subtitle={
            state.wedding
              ? `${state.wedding.brideName} & ${state.wedding.groomName}`
              : 'Belum diatur'
          }
          onPress={() => router.push('/(auth)/setup')}
        />
        <MenuRow
          icon={<Users size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Kolaborasi Pasangan"
          subtitle={`${state.members.length} anggota workspace`}
          onPress={() => router.push('/collaboration')}
          borderTop
        />
      </Card>

      <SectionLabel title="AKUN & NOTIFIKASI" />
      <Card style={styles.menuCard}>
        <MenuRow
          icon={<UserRound size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Edit Profil"
          onPress={() => {
            setFullName(state.user?.fullName ?? '');
            setEmail(state.user?.email ?? '');
            setNameErr('');
            setEmailErr('');
            setEditProfileOpen(true);
          }}
        />
        <MenuRow
          icon={<Bell size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Preferensi Notifikasi"
          onPress={() => setNotifOpen(true)}
          borderTop
        />
        <MenuRow
          icon={<Shield size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Privasi & Penyimpanan"
          onPress={() => setPrivacyOpen(true)}
          borderTop
        />
        <MenuRow
          icon={<CircleHelp size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Pertanyaan Umum"
          onPress={() => setFaqOpen(true)}
          borderTop
        />
      </Card>

      <SectionLabel title="DATA & BACKUP" />
      <Card style={styles.menuCard}>
        <MenuRow
          icon={<Upload size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Impor Data JSON"
          subtitle="Pulihkan backup atau muat data uji eksternal"
          onPress={() => void handleImportJson()}
        />
        <MenuRow
          icon={<Download size={20} color={Colors.primaryDark} strokeWidth={2} />}
          label="Ekspor Backup JSON"
          subtitle="Simpan salinan data pernikahan Anda"
          onPress={() => void handleExportJson()}
          borderTop
        />
      </Card>
      {dataFeedback ? (
        <Text
          style={[
            styles.dataFeedback,
            dataFeedback.tone === 'error'
              ? { color: Colors.errorText }
              : { color: Colors.successText },
          ]}
        >
          {dataFeedback.text}
        </Text>
      ) : null}

      <SectionLabel title="TENTANG APLIKASI" />
      <Card tone="muted" elevated={false} style={styles.otaCard}>
        <View style={styles.otaHeader}>
          <View style={{ flex: 1 }}>
            <Text style={Typography.bodyMedium}>Wedding Planner v{otaInfo?.appVersion ?? '1.0.0'}</Text>
            <Text style={Typography.caption}>
              {otaInfo?.isSupportedRuntime
                ? otaInfo.isEmbeddedLaunch
                  ? 'Versi bawaan APK · Pembaruan OTA aktif'
                  : 'Pembaruan OTA aktif terpasang'
                : 'Pembaruan OTA aktif pada build APK/IPA'}
            </Text>
          </View>
          <StatusBadge
            label={otaInfo?.isSupportedRuntime ? 'OTA Siap' : 'Lokal/Dev'}
            tone={otaInfo?.isSupportedRuntime ? 'success' : 'neutral'}
          />
        </View>
        {otaFeedback ? (
          <Text
            style={[
              styles.otaFeedback,
              otaFeedback.tone === 'error' && { color: Colors.errorText },
              otaFeedback.tone === 'success' && { color: Colors.successText },
            ]}
          >
            {otaFeedback.text}
          </Text>
        ) : null}
        <AppButton
          label={checkingOta ? 'Mengecek...' : 'Cek Pembaruan'}
          variant="secondary"
          loading={checkingOta}
          onPress={() => void handleCheckOta()}
          icon={<RefreshCw size={16} color={Colors.primaryDark} strokeWidth={2} />}
        />
      </Card>

      <View style={styles.dangerActions}>
        <AppButton
          label="Keluar"
          variant="secondary"
          onPress={() => setLogoutConfirm(true)}
          icon={<LogOut size={16} color={Colors.primaryDark} strokeWidth={2} />}
        />
        <AppButton
          label="Hapus Akun & Data Lokal"
          variant="text"
          onPress={() => setDeleteConfirm(true)}
          icon={<Trash2 size={16} color={Colors.errorText} strokeWidth={2} />}
        />
      </View>

      <BottomSheet
        visible={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Profil"
        footer={<AppButton label="Simpan Profil" onPress={handleSaveProfile} />}
      >
        <AppInput
          label="Nama Lengkap"
          value={fullName}
          onChangeText={(t) => {
            setFullName(t);
            if (nameErr) setNameErr('');
          }}
          error={nameErr || undefined}
        />
        <AppInput
          label="Alamat Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            if (emailErr) setEmailErr('');
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          error={emailErr || undefined}
        />
      </BottomSheet>

      <BottomSheet
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Preferensi Notifikasi"
      >
        {(
          [
            ['taskDeadlines', 'Pengingat deadline tugas'],
            ['paymentReminders', 'Pengingat pembayaran vendor'],
            ['vendorMeetings', 'Jadwal meeting & fitting'],
            ['rsvpUpdates', 'Status konfirmasi tamu'],
            ['weddingCountdown', 'Hitung mundur hari pernikahan'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.switchRow}>
            <Text style={Typography.body}>{label}</Text>
            <Switch
              value={state.notificationPrefs[key]}
              onValueChange={(val) => updateNotificationPrefs({ [key]: val })}
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel={label}
            />
          </View>
        ))}
      </BottomSheet>

      <BottomSheet
        visible={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Privasi & Penyimpanan"
      >
        <Text style={styles.sheetText}>
          {isCloudEnabled
            ? 'Aplikasi terhubung ke Supabase Anda sehingga data workspace tersinkron ke perangkat pasangan. Salinan cache tetap disimpan lokal untuk akses cepat.'
            : 'Saat ini seluruh data pernikahan disimpan lokal di perangkat Anda. Isi konfigurasi Supabase di file .env untuk mengaktifkan sinkronisasi 2 perangkat.'}
        </Text>
      </BottomSheet>

      <BottomSheet visible={faqOpen} onClose={() => setFaqOpen(false)} title="Pertanyaan Umum">
        <View style={styles.faqItem}>
          <Text style={Typography.bodyMedium}>Bagaimana cara sinkron di 2 HP?</Text>
          <Text style={Typography.caption}>
            Isi URL dan key Supabase di file .env, buat akun di kedua HP, lalu salah satu pasangan
            memasukkan kode undangan workspace di menu Kolaborasi Pasangan.
          </Text>
        </View>
        <View style={styles.faqItem}>
          <Text style={Typography.bodyMedium}>Bagaimana pembaruan aplikasi bekerja?</Text>
          <Text style={Typography.caption}>
            Setelah binary pertama dipasang, pembaruan tampilan dan fitur dapat diunduh langsung
            saat aplikasi dibuka atau lewat tombol Cek Pembaruan di halaman ini.
          </Text>
        </View>
        <View style={styles.faqItem}>
          <Text style={Typography.bodyMedium}>Apakah data hilang jika keluar akun?</Text>
          <Text style={Typography.caption}>
            Tidak. Keluar hanya mengunci tampilan ke halaman login. Data lokal hanya terhapus jika
            Anda memilih Hapus Akun & Data Lokal.
          </Text>
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={logoutConfirm}
        title="Keluar dari akun?"
        message="Data pernikahan Anda tetap tersimpan dengan aman."
        confirmLabel="Keluar"
        danger={false}
        onCancel={() => setLogoutConfirm(false)}
        onConfirm={() => {
          setLogoutConfirm(false);
          logoutAccount();
          router.replace('/(auth)/login');
        }}
      />

      <ConfirmDialog
        visible={deleteConfirm}
        title="Hapus semua data lokal?"
        message="Tindakan ini akan menghapus akun, checklist, anggaran, vendor, tamu, dan seluruh catatan di perangkat ini secara permanen."
        confirmLabel="Hapus Permanen"
        onCancel={() => setDeleteConfirm(false)}
        onConfirm={() => {
          setDeleteConfirm(false);
          void deleteAccount().then((ok) => {
            if (ok) router.replace('/(auth)/onboarding');
            else setDataFeedback({ tone: 'error', text: 'Gagal menghapus data lokal. Silakan coba lagi.' });
          });
        }}
      />
    </Screen>
  );
}

function MenuRow({
  icon,
  label,
  subtitle,
  onPress,
  borderTop,
}: {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  onPress: () => void;
  borderTop?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.menuRow,
        borderTop && styles.menuRowBorder,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.menuIcon}>{icon}</View>
      <View style={styles.menuCopy}>
        <Text style={Typography.bodyMedium}>{label}</Text>
        {subtitle ? <Text style={Typography.caption}>{subtitle}</Text> : null}
      </View>
      <ChevronRight size={18} color={Colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.heroSubBg,
    borderWidth: 2,
    borderColor: Colors.heroAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.heroAccent,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  identityName: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.heroText,
  },
  identityEmail: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.heroTextMuted,
  },
  roleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  menuCard: {
    paddingVertical: 0,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.xl,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  menuRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  menuIcon: {
    width: 32,
    alignItems: 'center',
  },
  menuCopy: {
    flex: 1,
    gap: 2,
  },
  otaCard: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  otaHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  otaFeedback: {
    ...Typography.caption,
    color: Colors.textPrimary,
  },
  dataFeedback: {
    ...Typography.caption,
    marginTop: -Spacing.md,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.xs,
  },
  dangerActions: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  faqItem: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 4,
  },
  pressed: {
    opacity: 0.72,
  },
});
