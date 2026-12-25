import type { TaskItem, VendorItem } from '@/types/wedding';
import { addDaysIso, generateId, isValidIsoDate, toIsoDate } from '@/utils/format';

export function buildStarterChecklist(weddingDate: string): TaskItem[] {
  const today = toIsoDate(new Date());
  const validWedding = isValidIsoDate(weddingDate);
  const dateOr = (offsetFromWedding: number, fallbackFromToday: number) => {
    if (!validWedding) return addDaysIso(today, fallbackFromToday);
    const candidate = addDaysIso(weddingDate, offsetFromWedding);
    if (candidate >= today) return candidate;
    const fallback = addDaysIso(today, fallbackFromToday);
    if (weddingDate >= today && fallback > weddingDate) return weddingDate;
    return fallback;
  };

  return [
    {
      id: generateId('task'),
      title: 'Lengkapi berkas administrasi KUA / Catatan Sipil',
      category: 'Administrasi',
      dueDate: dateOr(-60, 7),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      notes: 'Siapkan KTP, KK, akta lahir, dan surat pengantar.',
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Survei dan pilih venue acara',
      category: 'Venue',
      dueDate: dateOr(-150, 3),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Food tasting dan tentukan katering',
      category: 'Katering',
      dueDate: dateOr(-120, 10),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Tentukan konsep dekorasi pelaminan',
      category: 'Dekorasi',
      dueDate: dateOr(-90, 14),
      priority: 'Sedang',
      assignee: 'Pengantin Wanita',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Fitting busana pengantin',
      category: 'Busana',
      dueDate: dateOr(-45, 21),
      priority: 'Sedang',
      assignee: 'Berdua',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Finalisasi jadwal makeup artist',
      category: 'Rias',
      dueDate: dateOr(-30, 18),
      priority: 'Sedang',
      assignee: 'Pengantin Wanita',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Konfirmasi paket foto dan video',
      category: 'Dokumentasi',
      dueDate: dateOr(-75, 16),
      priority: 'Sedang',
      assignee: 'Pengantin Pria',
      completed: false,
      createdAt: today,
    },
    {
      id: generateId('task'),
      title: 'Siapkan undangan digital dan daftar tamu',
      category: 'Undangan',
      dueDate: dateOr(-40, 24),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      createdAt: today,
    },
  ];
}

// Clearly marked as sample local templates (isSample: true) so users can test filtering,
// wishlist, and comparison before replacing with their own real vendors.
export function buildSampleVendors(): VendorItem[] {
  return [
    {
      id: generateId('vnd'),
      name: '[Contoh] Balai Taman Asri',
      category: 'Venue',
      location: 'Jakarta Selatan',
      priceStart: 25000000,
      packageSummary: 'Kapasitas 300 tamu, ruang rias, area parkir.',
      contact: 'Belum diisi',
      notes: 'Contoh data lokal. Sunting atau hapus setelah menambahkan vendor asli Anda.',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
    {
      id: generateId('vnd'),
      name: '[Contoh] Sajian Harmoni Katering',
      category: 'Katering',
      location: 'Bandung',
      priceStart: 18000000,
      packageSummary: 'Prasmanan 200 porsi, 3 stall makanan, food tasting.',
      contact: 'Belum diisi',
      notes: 'Contoh data lokal untuk uji banding paket.',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
    {
      id: generateId('vnd'),
      name: '[Contoh] Ruas Dekorasi Minimalis',
      category: 'Dekorasi',
      location: 'Jakarta Timur',
      priceStart: 12000000,
      packageSummary: 'Pelaminan botanikal, lorong tamu, pencahayaan hangat.',
      contact: 'Belum diisi',
      notes: 'Contoh data lokal.',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
    {
      id: generateId('vnd'),
      name: '[Contoh] Lensa Senja Studio',
      category: 'Fotografi',
      location: 'Yogyakarta',
      priceStart: 8500000,
      packageSummary: 'Liputan 8 jam, 2 fotografer, album cetak, file digital.',
      contact: 'Belum diisi',
      notes: 'Contoh data lokal.',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
    {
      id: generateId('vnd'),
      name: '[Contoh] Citra Makeup Atelier',
      category: 'Makeup Artist',
      location: 'Surabaya',
      priceStart: 6000000,
      packageSummary: 'Rias pengantin akad & resepsi, 1 kali retouch.',
      contact: 'Belum diisi',
      notes: 'Contoh data lokal.',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
  ];
}
