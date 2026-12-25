export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const WEEKDAYS_SHORT_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function formatRupiah(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

export function formatRupiahCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 999_950_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')} M`;
  }
  if (abs >= 999_950) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
  }
  return formatRupiah(safe);
}

function stripCurrencyToIntDigits(raw: string): string {
  const cleaned = raw.trim();
  // Drop trailing decimal cents (e.g. "100000.00" or "1500000,5") so they don't inflate 10x-100x.
  const withoutDecimal = cleaned.replace(/[.,]\d{1,2}$/, (m, offset, full) => {
    const before = full.slice(0, offset);
    // Keep 3-digit thousand-separator patterns untouched; only drop true 1-2 digit decimals.
    return /\d/.test(before) ? '' : m;
  });
  return withoutDecimal.replace(/[^\d]/g, '');
}

export function formatNumberInput(raw: string): string {
  const digits = stripCurrencyToIntDigits(raw);
  if (!digits) return '';
  const trimmed = digits.replace(/^0+(?=\d)/, '');
  return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseCurrencyInput(raw: string): number {
  const digits = stripCurrencyToIntDigits(raw);
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(parsed, Number.MAX_SAFE_INTEGER);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidIsoDate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  date.setFullYear(year);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function toIsoDate(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const safeDays = Number.isFinite(days) ? Math.trunc(days) : 0;
  if (!isValidIsoDate(isoDate)) return toIsoDate(new Date());
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setFullYear(y);
  dt.setDate(dt.getDate() + safeDays);
  return toIsoDate(dt);
}

export function getDaysUntil(isoDate: string, fromDate: Date = new Date()): number | null {
  if (!isValidIsoDate(isoDate) || !(fromDate instanceof Date) || Number.isNaN(fromDate.getTime())) {
    return null;
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const base = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  return Math.round((target - base) / 86_400_000);
}

export function formatDateID(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTHS_ID[m - 1]} ${y}`;
}

export function formatShortDateID(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTHS_SHORT_ID[m - 1]}`;
}

export function formatRelativeDueID(isoDate: string, fromDate: Date = new Date()): string {
  const diff = getDaysUntil(isoDate, fromDate);
  if (diff === null) return isoDate;
  if (diff < 0) return `Terlambat ${Math.abs(diff)} hari`;
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  return `${diff} hari lagi`;
}

export function getMonthCalendarGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const normYear = firstDay.getFullYear();
  const normMonth = firstDay.getMonth();
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(normYear, normMonth + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${String(normYear).padStart(4, '0')}-${String(normMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function computePreparationProgress(tasks: { completed: boolean }[]): {
  total: number;
  completed: number;
  percent: number;
} {
  const total = tasks.length;
  if (total === 0) return { total: 0, completed: 0, percent: 0 };
  const completed = tasks.filter((t) => t.completed).length;
  return { total, completed, percent: Math.round((completed / total) * 100) };
}

function finiteNonNeg(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function computeBudgetSummary(
  estimatedBudget: number,
  expenses: { amount: number; paidAmount: number; status: string }[]
): {
  totalBudget: number;
  allocated: number;
  spent: number;
  remaining: number;
  usagePercent: number;
} {
  const totalBudget = finiteNonNeg(estimatedBudget);
  const allocated = expenses.reduce((sum, e) => sum + finiteNonNeg(e.amount), 0);
  const spent = expenses.reduce((sum, e) => {
    const amt = finiteNonNeg(e.amount);
    if (e.status === 'Lunas') return sum + amt;
    if (e.status === 'Belum Dibayar') return sum;
    return sum + Math.min(finiteNonNeg(e.paidAmount), amt);
  }, 0);
  const remaining = totalBudget - spent;
  const usagePercent = totalBudget > 0 ? Math.min(100, Math.round((spent / totalBudget) * 100)) : 0;
  return { totalBudget, allocated, spent, remaining, usagePercent };
}

export function computeRsvpSummary(guests: { rsvp: string; pax: number }[]): {
  totalEntries: number;
  totalPax: number;
  attending: number;
  pending: number;
  declined: number;
} {
  let totalPax = 0;
  let attending = 0;
  let pending = 0;
  let declined = 0;
  for (const g of guests) {
    const rawPax = typeof g.pax === 'number' && Number.isFinite(g.pax) ? Math.floor(g.pax) : 1;
    const count = Math.max(1, rawPax);
    totalPax += count;
    if (g.rsvp === 'Hadir') attending += count;
    else if (g.rsvp === 'Tidak Hadir') declined += count;
    else pending += count;
  }
  return { totalEntries: guests.length, totalPax, attending, pending, declined };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `WP-${code}`;
}

export function simpleLocalHash(input: string): string {
  // shortcut: local non-cryptographic hash for offline prototype auth; replace with backend auth (Supabase/API) for production.
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }
  return `local_${(hash >>> 0).toString(16)}`;
}

export function friendlyErrorMessage(raw: string): string {
  const msg = raw.trim().toLowerCase();
  if (!msg) return 'Terjadi kendala. Silakan coba lagi.';
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return 'Email atau kata sandi salah. Periksa kembali lalu coba lagi.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk atau folder spam Anda.';
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Format alamat email tidak valid.';
  }
  if (
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('for security purposes')
  ) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network request failed') ||
    msg.includes('network error') ||
    msg.includes('timeout')
  ) {
    return 'Tidak dapat terhubung ke internet. Periksa koneksi Anda lalu coba lagi.';
  }
  if (msg.includes('kode undangan tidak ditemukan')) {
    return 'Kode undangan tidak ditemukan. Pastikan kode dari pasangan sudah benar.';
  }
  if (msg.includes('harus login terlebih dahulu')) {
    return 'Sesi berakhir. Silakan masuk kembali terlebih dahulu.';
  }
  return 'Terjadi kendala saat memproses permintaan. Silakan coba lagi.';
}
