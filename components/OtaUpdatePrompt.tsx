import React, { useEffect, useRef, useState } from 'react';

import { ConfirmDialog } from '@/components/UI';
import {
  downloadAndReloadOtaUpdate,
  isOtaUpdateAvailable,
  reloadPendingOtaUpdate,
} from '@/utils/ota';

/**
 * Checks for an OTA bundle once on app launch and asks the user before
 * downloading/reloading. Silent on dev, web, Expo Go, or when offline.
 */
export function OtaUpdatePrompt() {
  const [visible, setVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const downloadedRef = useRef(false);

  useEffect(() => {
    let active = true;
    isOtaUpdateAvailable()
      .then((available) => {
        if (active && available) {
          setVisible(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleConfirm = async () => {
    if (downloading) return;
    setErrorMsg(null);
    setDownloading(true);
    const res = downloadedRef.current
      ? await reloadPendingOtaUpdate()
      : await downloadAndReloadOtaUpdate();
    if (res.fetched) downloadedRef.current = true;
    setDownloading(false);
    if (res.status === 'error') {
      setErrorMsg(res.message);
      return;
    }
    setVisible(false);
  };

  return (
    <ConfirmDialog
      visible={visible}
      title={errorMsg ? 'Gagal Memperbarui' : 'Pembaruan Tersedia'}
      message={
        errorMsg ??
        'Versi baru Wedding Planner sudah tersedia. Unduh dan muat ulang aplikasi sekarang?'
      }
      confirmLabel={errorMsg ? 'Coba Lagi' : 'Update Sekarang'}
      cancelLabel="Nanti"
      danger={false}
      confirmLoading={downloading}
      onCancel={() => {
        setErrorMsg(null);
        setVisible(false);
      }}
      onConfirm={() => void handleConfirm()}
    />
  );
}
