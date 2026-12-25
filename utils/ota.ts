import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface OtaInfo {
  isSupportedRuntime: boolean;
  appVersion: string;
  runtimeVersion: string;
  channel: string;
  updateId: string | null;
  createdAt: string | null;
  isEmbeddedLaunch: boolean;
}

export interface OtaCheckResult {
  status: 'up-to-date' | 'updated' | 'unavailable' | 'error';
  message: string;
  fetched?: boolean;
}

async function loadUpdatesModule() {
  if (Platform.OS === 'web') return null;
  try {
    return await import('expo-updates');
  } catch {
    return null;
  }
}

export async function getOtaInfo(): Promise<OtaInfo> {
  const otaVersion = process.env.EXPO_PUBLIC_OTA_VERSION?.trim();
  const baseVersion = Constants.expoConfig?.version ?? '1.0.0';
  const appVersion = otaVersion || baseVersion;
  const configuredChannel =
    (Constants.expoConfig?.updates as { requestHeaders?: Record<string, string> } | undefined)
      ?.requestHeaders?.['expo-channel-name'] ?? 'production';

  const Updates = await loadUpdatesModule();
  if (!Updates || __DEV__ || !Updates.isEnabled) {
    return {
      isSupportedRuntime: false,
      appVersion,
      runtimeVersion: baseVersion,
      channel: configuredChannel,
      updateId: null,
      createdAt: null,
      isEmbeddedLaunch: true,
    };
  }

  return {
    isSupportedRuntime: true,
    appVersion,
    runtimeVersion: Updates.runtimeVersion ?? baseVersion,
    channel: Updates.channel || configuredChannel,
    updateId: Updates.updateId ?? null,
    createdAt: Updates.createdAt ? Updates.createdAt.toISOString() : null,
    isEmbeddedLaunch: Boolean(Updates.isEmbeddedLaunch),
  };
}

export async function isOtaUpdateAvailable(): Promise<boolean> {
  const Updates = await loadUpdatesModule();
  if (!Updates || __DEV__ || !Updates.isEnabled) return false;
  try {
    const check = await Updates.checkForUpdateAsync();
    return Boolean(check.isAvailable);
  } catch {
    return false;
  }
}

function friendlyOtaError(err: unknown): string {
  const raw = err instanceof Error ? err.message.toLowerCase() : '';
  if (raw.includes('no branches linked') || raw.includes('channel')) {
    return 'Channel pembaruan belum memiliki rilis OTA yang terhubung.';
  }
  if (raw.includes('network') || raw.includes('failed to fetch') || raw.includes('timeout')) {
    return 'Tidak dapat menghubungi server pembaruan. Periksa koneksi internet Anda.';
  }
  return 'Gagal mengecek pembaruan saat ini. Pastikan koneksi internet aktif atau belum ada rilis OTA terbaru.';
}

export async function reloadPendingOtaUpdate(): Promise<OtaCheckResult> {
  const Updates = await loadUpdatesModule();
  if (!Updates || __DEV__ || !Updates.isEnabled) {
    return { status: 'unavailable', message: 'Mode ini tidak menjalankan pembaruan OTA.' };
  }
  try {
    await Updates.reloadAsync();
    return { status: 'updated', message: 'Aplikasi sedang dimuat ulang.', fetched: true };
  } catch (err) {
    return { status: 'error', message: friendlyOtaError(err), fetched: true };
  }
}

export async function downloadAndReloadOtaUpdate(): Promise<OtaCheckResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'unavailable',
      message: 'Pembaruan OTA hanya berlaku pada aplikasi Android dan iOS hasil build EAS.',
    };
  }

  const Updates = await loadUpdatesModule();
  if (!Updates || __DEV__ || !Updates.isEnabled) {
    return {
      status: 'unavailable',
      message:
        'Mode pengembangan/Expo Go tidak menjalankan OTA. Setelah build APK/IPA lewat EAS, tombol ini akan mengecek dan mengunduh bundle terbaru.',
    };
  }

  let didFetch = false;
  try {
    const fetched = await Updates.fetchUpdateAsync();
    if (fetched.isNew) {
      didFetch = true;
      await Updates.reloadAsync();
      return {
        status: 'updated',
        message: 'Pembaruan diunduh dan aplikasi sedang dimuat ulang.',
        fetched: true,
      };
    }
    return {
      status: 'up-to-date',
      message: 'Tidak ada bundel baru yang perlu dipasang.',
    };
  } catch (err) {
    return {
      status: 'error',
      message: friendlyOtaError(err),
      fetched: didFetch,
    };
  }
}

export async function checkAndApplyOtaUpdate(): Promise<OtaCheckResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'unavailable',
      message: 'Pembaruan OTA hanya berlaku pada aplikasi Android dan iOS hasil build EAS.',
    };
  }

  const Updates = await loadUpdatesModule();
  if (!Updates || __DEV__ || !Updates.isEnabled) {
    return {
      status: 'unavailable',
      message:
        'Mode pengembangan/Expo Go tidak menjalankan OTA. Setelah build APK/IPA lewat EAS, tombol ini akan mengecek dan mengunduh bundle terbaru.',
    };
  }

  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up-to-date',
        message: 'Aplikasi sudah memakai versi OTA terbaru.',
      };
    }
    return await downloadAndReloadOtaUpdate();
  } catch (err) {
    return {
      status: 'error',
      message: friendlyOtaError(err),
    };
  }
}
