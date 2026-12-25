#!/usr/bin/env node
/**
 * Runs assert-based checks against Wedding Planner's pure logic (utils/format.ts)
 * and validates the generated external JSON test fixture.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Transpile utils/format.ts in memory so tests run directly against real source
const formatSrc = fs.readFileSync(path.join(rootDir, 'utils/format.ts'), 'utf8');
const transpiled = ts.transpileModule(formatSrc, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;

const modUrl = `data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`;
const fmt = await import(modUrl);

// 1. Currency formatting & parsing
assert.equal(fmt.formatRupiah(100000000), 'Rp 100.000.000');
assert.equal(fmt.formatRupiah(-5000000), '-Rp 5.000.000');
assert.equal(fmt.formatRupiahCompact(25000000), 'Rp 25 jt');
assert.equal(fmt.formatRupiahCompact(500000), 'Rp 500 rb');
assert.equal(fmt.formatRupiahCompact(999950), 'Rp 1 jt');
assert.equal(fmt.formatRupiahCompact(999950000), 'Rp 1 M');
assert.equal(fmt.formatNumberInput('100000000'), '100.000.000');
assert.equal(fmt.formatNumberInput('0005000'), '5.000');
assert.equal(fmt.formatNumberInput('Rp 25.500'), '25.500');
assert.equal(fmt.formatNumberInput('100000.00'), '100.000');
assert.equal(fmt.formatNumberInput('1500000.5'), '1.500.000');
assert.equal(fmt.formatNumberInput(''), '');
assert.equal(fmt.parseCurrencyInput('Rp 15.000.000'), 15000000);
assert.equal(fmt.parseCurrencyInput('100000.00'), 100000);
assert.equal(fmt.parseCurrencyInput('abc'), 0);

// 2. Email & date validation
assert.equal(fmt.isValidEmail('tester@example.com'), true);
assert.equal(fmt.isValidEmail('invalid-email'), false);
assert.equal(fmt.isValidIsoDate('2027-04-24'), true);
assert.equal(fmt.isValidIsoDate('2027-02-30'), false);
assert.equal(fmt.isValidIsoDate('24-04-2027'), false);
assert.equal(
  fmt.friendlyErrorMessage('Invalid login credentials'),
  'Email atau kata sandi salah. Periksa kembali lalu coba lagi.'
);
assert.equal(
  fmt.friendlyErrorMessage('Email not confirmed'),
  'Email belum dikonfirmasi. Cek kotak masuk atau folder spam Anda.'
);
assert.equal(
  fmt.friendlyErrorMessage('User already registered'),
  'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.'
);
assert.equal(
  fmt.friendlyErrorMessage('Network request failed'),
  'Tidak dapat terhubung ke internet. Periksa koneksi Anda lalu coba lagi.'
);
assert.equal(
  fmt.friendlyErrorMessage('some unexpected raw server trace'),
  'Terjadi kendala saat memproses permintaan. Silakan coba lagi.'
);

// 3. Countdown & calendar grid
const base = new Date(2026, 11, 25); // 2026-12-25
assert.equal(fmt.getDaysUntil('2026-12-30', base), 5);
assert.equal(fmt.getDaysUntil('2026-12-25', base), 0);
assert.equal(fmt.getDaysUntil('2026-12-20', base), -5);
assert.equal(fmt.formatRelativeDueID('2026-12-26', base), 'Besok');
assert.equal(fmt.formatRelativeDueID('2026-12-22', base), 'Terlambat 3 hari');

const grid = fmt.getMonthCalendarGrid(2027, 3); // April 2027
assert.equal(grid.length % 7, 0);
assert.equal(grid.filter(Boolean).length, 30);
const normGrid = fmt.getMonthCalendarGrid(2026, 12); // Jan 2027 normalized
assert.ok(normGrid.filter(Boolean)[0].startsWith('2027-01-'));
assert.equal(fmt.toIsoDate(new Date('invalid')), '');
assert.equal(fmt.getDaysUntil('2027-01-01', new Date('invalid')), null);
assert.equal(fmt.addDaysIso('2027-01-01', Number.NaN), '2027-01-01');

// 4. Progress, budget & RSVP math
assert.deepEqual(fmt.computePreparationProgress([]), { total: 0, completed: 0, percent: 0 });
assert.deepEqual(
  fmt.computePreparationProgress([{ completed: true }, { completed: true }, { completed: false }, { completed: false }]),
  { total: 4, completed: 2, percent: 50 }
);

const budget = fmt.computeBudgetSummary(100000000, [
  { amount: 30000000, paidAmount: 10000000, status: 'DP' },
  { amount: 40000000, paidAmount: 0, status: 'Lunas' },
  { amount: 15000000, paidAmount: 0, status: 'Belum Dibayar' },
]);
assert.equal(budget.allocated, 85000000);
assert.equal(budget.spent, 50000000);
assert.equal(budget.remaining, 50000000);
assert.equal(budget.usagePercent, 50);

const poisoned = fmt.computeBudgetSummary(10000000, [
  { amount: Number.NaN, paidAmount: 500000, status: 'DP' },
  { amount: 2000000, paidAmount: 1500000, status: 'Belum Dibayar' },
]);
assert.equal(poisoned.allocated, 2000000);
assert.equal(poisoned.spent, 0);

const rsvp = fmt.computeRsvpSummary([
  { rsvp: 'Hadir', pax: 4 },
  { rsvp: 'Menunggu', pax: 2 },
  { rsvp: 'Tidak Hadir', pax: 1 },
]);
assert.deepEqual(rsvp, { totalEntries: 3, totalPax: 7, attending: 4, pending: 2, declined: 1 });
assert.equal(fmt.computeRsvpSummary([{ rsvp: 'Hadir', pax: Number.POSITIVE_INFINITY }]).attending, 1);

// 5. External test-data fixture validation (if present)
const fixturePath = path.join(rootDir, 'tests/fixtures/wedding-test-data.json');
if (fs.existsSync(fixturePath)) {
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  assert.ok(fixture.wedding?.brideName && fixture.wedding?.groomName, 'Fixture wedding names required');
  assert.ok(fmt.isValidIsoDate(fixture.wedding.weddingDate), 'Fixture weddingDate must be valid ISO');
  assert.ok(Array.isArray(fixture.tasks) && fixture.tasks.length >= 3, 'Fixture tasks required');
  assert.ok(Array.isArray(fixture.expenses) && fixture.expenses.length >= 2, 'Fixture expenses required');
  assert.ok(Array.isArray(fixture.guests) && fixture.guests.length >= 3, 'Fixture guests required');
  const fixBudget = fmt.computeBudgetSummary(fixture.wedding.estimatedBudget, fixture.expenses);
  assert.ok(fixBudget.spent > 0, 'Fixture spent budget should be positive');
  const fixRsvp = fmt.computeRsvpSummary(fixture.guests);
  assert.equal(fixRsvp.attending, 4);
  assert.equal(fixRsvp.pending, 8);
  assert.equal(fixRsvp.declined, 2);
}

console.log('ALL LOGIC & FIXTURE CHECKS PASSED');
