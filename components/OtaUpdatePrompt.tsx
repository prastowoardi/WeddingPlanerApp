import React, { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/UI';
import { downloadAndReloadOtaUpdate, isOtaUpdateAvailable } from '@/utils/ota';

/**
 * Checks for an OTA bundle once on app launch and asks the user before
 * downloading/reloading. Silent on dev, web, Expo Go, or when offline.
 */
export function OtaUpdatePrompt() {
  const [visible, setVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    setErrorMsg(null);
    setDownloading(true);
    const res = await downloadAndReloadOtaUpdate();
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
