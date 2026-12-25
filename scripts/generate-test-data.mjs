#!/usr/bin/env node
/**
 * Generates an external JSON test-data fixture for manual QA & automated tests.
 * Keeps production screens free of hardcoded mock data.
 *
 * Usage:
 *   node ./scripts/generate-test-data.mjs
 *   node ./scripts/generate-test-data.mjs --out=./tests/fixtures/custom.json --days=90 --budget=150000000
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const readArg = (name, fallback) => {
  const match = args.find((a) => a.startsWith(`--${name}=`));
  return match ? match.slice(name.length + 3) : fallback;
};

const outRel = readArg('out', 'tests/fixtures/wedding-test-data.json');
const daysAhead = Number.parseInt(readArg('days', '120'), 10) || 120;
const budgetAmount = Number.parseInt(readArg('budget', '120000000'), 10) || 120000000;

const toIso = (offsetDays) => {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const weddingDate = toIso(daysAhead);
const suffix = Date.now().toString(36).slice(-4).toUpperCase();

const fixture = {
  _meta: {
    purpose: 'Data uji lokal untuk QA Wedding Planner (bukan data produksi)',
    generatedAt: new Date().toISOString(),
  },
  hasCompletedOnboarding: true,
  isAuthenticated: true,
  user: {
    fullName: 'Tester Pengantin',
    email: 'tester@example.com',
    passwordHash: 'local_7c9a68b2',
    role: 'Owner',
    createdAt: new Date().toISOString(),
  },
  wedding: {
    brideName: 'Ayu (Test)',
    groomName: 'Bima (Test)',
    weddingDate,
    location: 'Jakarta Selatan',
    estimatedBudget: budgetAmount,
    weddingType: 'Modern',
    inviteCode: `WP-T${suffix}`,
  },
  tasks: [
    {
      id: 't_qa_1',
      title: 'Konfirmasi tanggal gedung resepsi',
      category: 'Venue',
      dueDate: toIso(2),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      notes: 'Pastikan jam loading dekorasi.',
      createdAt: toIso(-5),
    },
    {
      id: 't_qa_2',
      title: 'Food tasting menu prasmanan',
      category: 'Katering',
      dueDate: toIso(10),
      priority: 'Tinggi',
      assignee: 'Berdua',
      completed: false,
      createdAt: toIso(-3),
    },
    {
      id: 't_qa_3',
      title: 'Kumpulkan berkas KUA / Catatan Sipil',
      category: 'Administrasi',
      dueDate: toIso(18),
      priority: 'Sedang',
      assignee: 'Pengantin Pria',
      completed: true,
      createdAt: toIso(-14),
    },
    {
      id: 't_qa_4',
      title: 'Finalisasi moodboard warna sage & ivory',
      category: 'Dekorasi',
      dueDate: toIso(-1),
      priority: 'Sedang',
      assignee: 'Pengantin Wanita',
      completed: false,
      createdAt: toIso(-10),
    },
    {
      id: 't_qa_5',
      title: 'Fitting kebaya dan jas perdana',
      category: 'Busana',
      dueDate: toIso(25),
      priority: 'Rendah',
      assignee: 'Berdua',
      completed: true,
      createdAt: toIso(-7),
    },
  ],
  expenses: [
    {
      id: 'e_qa_1',
      title: 'DP Gedung Resepsi',
      category: 'Venue',
      amount: 35000000,
      paidAmount: 15000000,
      status: 'DP',
      date: toIso(-12),
      notes: 'Pelunasan H-30.',
    },
    {
      id: 'e_qa_2',
      title: 'Booking Katering 250 porsi',
      category: 'Katering',
      amount: 40000000,
      paidAmount: 40000000,
      status: 'Lunas',
      date: toIso(-7),
    },
    {
      id: 'e_qa_3',
      title: 'Paket Dokumentasi Foto & Video',
      category: 'Dokumentasi',
      amount: 12000000,
      paidAmount: 0,
      status: 'Belum Dibayar',
      date: toIso(5),
    },
  ],
  vendors: [
    {
      id: 'v_qa_1',
      name: '[QA] Gedung Taman Kota',
      category: 'Venue',
      location: 'Jakarta Selatan',
      priceStart: 35000000,
      packageSummary: 'Kapasitas 300 tamu, ruang akad terpisah, parkir luas.',
      contact: '0800-0000-0001',
      favorite: true,
      bookingStatus: 'Diminta',
      isSample: true,
    },
    {
      id: 'v_qa_2',
      name: '[QA] Harmoni Rasa Catering',
      category: 'Katering',
      location: 'Jakarta Selatan',
      priceStart: 40000000,
      packageSummary: 'Prasmanan 250 porsi + 3 stall minuman.',
      contact: '0800-0000-0002',
      favorite: true,
      bookingStatus: 'Terkonfirmasi',
      isSample: true,
    },
    {
      id: 'v_qa_3',
      name: '[QA] Studio Lensa Pagi',
      category: 'Fotografi',
      location: 'Depok',
      priceStart: 12000000,
      packageSummary: '2 fotografer, 1 videografer, album cetak.',
      contact: '0800-0000-0003',
      favorite: false,
      bookingStatus: 'Belum Dipesan',
      isSample: true,
    },
  ],
  guests: [
    {
      id: 'g_qa_1',
      name: 'Keluarga Budi Santoso (Test)',
      group: 'Keluarga',
      phone: '081200000001',
      pax: 4,
      rsvp: 'Hadir',
      invitationSent: true,
      tableId: 'tbl_qa_1',
    },
    {
      id: 'g_qa_2',
      name: 'Rani & Pasangan (Test)',
      group: 'Teman',
      phone: '081200000002',
      pax: 2,
      rsvp: 'Menunggu',
      invitationSent: true,
    },
    {
      id: 'g_qa_3',
      name: 'Divisi Produk Kantor (Test)',
      group: 'Rekan Kerja',
      phone: '081200000003',
      pax: 6,
      rsvp: 'Menunggu',
      invitationSent: false,
    },
    {
      id: 'g_qa_4',
      name: 'Hendra Wijaya (Test)',
      group: 'VIP',
      phone: '081200000004',
      pax: 2,
      rsvp: 'Tidak Hadir',
      invitationSent: true,
    },
  ],
  events: [
    {
      id: 'ev_qa_day',
      title: 'Hari Pernikahan Ayu (Test) & Bima (Test)',
      date: weddingDate,
      time: '09:00',
      location: 'Jakarta Selatan',
      category: 'Hari H',
      reminderEnabled: true,
    },
    {
      id: 'ev_qa_1',
      title: 'Meeting teknis dekorasi',
      date: toIso(4),
      time: '14:00',
      location: 'Studio Vendor',
      category: 'Meeting Vendor',
      reminderEnabled: true,
    },
    {
      id: 'ev_qa_2',
      title: 'Fitting akhir busana',
      date: toIso(21),
      time: '11:00',
      location: 'Butik Kebaya',
      category: 'Fitting',
      reminderEnabled: true,
    },
  ],
  moodboards: [
    {
      id: 'mb_qa_1',
      title: 'Palet Sage & Ivory',
      category: 'Tema',
      notes: 'Dominasi ivory dengan aksen hijau sage dan bunga putih.',
      favorite: true,
      swatchColor: '#EAF0E7',
      createdAt: toIso(-4),
    },
    {
      id: 'mb_qa_2',
      title: 'Aksen Dusty Rose Undangan',
      category: 'Undangan',
      notes: 'Amplop matte dengan tipografi serif ringan.',
      favorite: false,
      swatchColor: '#D9B8B2',
      createdAt: toIso(-2),
    },
  ],
  tables: [
    {
      id: 'tbl_qa_1',
      name: 'Meja Keluarga A',
      capacity: 8,
      zone: 'Depan Pelaminan',
    },
    {
      id: 'tbl_qa_2',
      name: 'Meja Teman 1',
      capacity: 6,
      zone: 'Tengah',
    },
  ],
  documents: [
    {
      id: 'doc_qa_1',
      name: 'Draft Kontrak Venue.pdf',
      category: 'Kontrak Vendor',
      sizeBytes: 428000,
      notes: 'Data uji tanpa file fisik.',
      addedAt: toIso(-10),
    },
    {
      id: 'doc_qa_2',
      name: 'Kwitansi DP Gedung.jpg',
      category: 'Bukti Pembayaran',
      sizeBytes: 215000,
      addedAt: toIso(-12),
    },
  ],
  members: [
    {
      id: 'mem_qa_1',
      name: 'Tester Pengantin',
      email: 'tester@example.com',
      role: 'Owner',
      status: 'Aktif',
    },
    {
      id: 'mem_qa_2',
      name: 'Pasangan Tester',
      email: 'partner@example.com',
      role: 'Partner',
      status: 'Diundang',
    },
  ],
  activities: [
    {
      id: 'act_qa_1',
      message: 'Mengimpor file data test QA dari JSON eksternal',
      actor: 'Tester Pengantin',
      timestamp: new Date().toISOString(),
    },
  ],
  invitation: {
    template: 'Botanical Sage',
    greeting: 'Dengan penuh rasa syukur',
    message: 'Kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada hari pernikahan kami.',
    venueName: 'Balai Taman Asri (Test)',
    venueAddress: 'Jl. Kemang Raya No. 10, Jakarta Selatan',
    eventTime: '09.00 - 13.00 WIB',
    mapsUrl: 'https://maps.google.com/?q=Jakarta+Selatan',
    rsvpEnabled: true,
    closingText: 'Atas kehadiran dan doa restu Anda, kami ucapkan terima kasih.',
  },
  notificationPrefs: {
    taskDeadlines: true,
    paymentReminders: true,
    vendorMeetings: true,
    rsvpUpdates: true,
    weddingCountdown: true,
  },
  readNotificationIds: [],
};

const outPath = path.resolve(rootDir, outRel);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(fixture, null, 2) + '\n', 'utf8');
console.log(`Test fixture generated: ${outPath}`);
