#!/usr/bin/env node
/* global __dirname */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const projectRoot = path.resolve(__dirname, '..');
const buildVersionPath = path.join(projectRoot, '.build_version');
const appJsonPath = path.join(projectRoot, 'app.json');

let appJson = {};
try {
  appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
} catch {
  console.error('Gagal membaca app.json.');
  process.exit(1);
}

const projectId = appJson.expo?.extra?.eas?.projectId;
if (!projectId || projectId === 'REPLACE_WITH_EAS_PROJECT_ID') {
  console.error(
    'EAS projectId belum diatur.\n' +
      'Jalankan `npx eas-cli init` di folder WeddingPlanner terlebih dahulu agar app.json memiliki projectId dan updates.url.'
  );
  process.exit(1);
}

let currentVersion = appJson.expo?.version || '1.0.0';
if (fs.existsSync(buildVersionPath)) {
  const stored = fs.readFileSync(buildVersionPath, 'utf8').trim();
  if (stored) currentVersion = stored;
}

const args = process.argv.slice(2);
const noBump = args.includes('--no-bump');
const bumpMinor = args.includes('--minor');
const bumpMajor = args.includes('--major');
const branchArg = args.find((arg) => arg.startsWith('--branch=') || arg.startsWith('-b='));
const messageArg = args.find((arg) => arg.startsWith('--message=') || arg.startsWith('-m='));
const versionArg = args.find((arg) => arg.startsWith('--version=') || arg.startsWith('-v='));
const positionalMsg = args.filter((arg) => !arg.startsWith('-')).join(' ');

let nextVersion = currentVersion;
if (versionArg) {
  nextVersion = versionArg.split('=')[1].trim();
} else if (!noBump) {
  const parts = currentVersion.split('.').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  if (bumpMajor) {
    parts[0] += 1;
    parts[1] = 0;
    parts[2] = 0;
  } else if (bumpMinor) {
    parts[1] += 1;
    parts[2] = 0;
  } else {
    parts[2] += 1;
  }
  nextVersion = parts.join('.');
}

const branch = branchArg ? branchArg.split('=')[1].trim() : 'production';
const rawMessage = messageArg ? messageArg.slice(messageArg.indexOf('=') + 1).trim() : positionalMsg;
const message = rawMessage || `Wedding Planner OTA v${nextVersion}`;

console.log(`\nPublish OTA Wedding Planner`);
console.log(`Branch / Channel : ${branch}`);
console.log(`Versi JS Bundle  : v${nextVersion}`);
console.log(`Runtime Version  : ${appJson.expo?.version || '1.0.0'} (policy: appVersion)`);
console.log(`Pesan Rilis      : ${message}\n`);

const env = {
  ...process.env,
  NODE_ENV: 'production',
  EXPO_PUBLIC_OTA_VERSION: nextVersion,
};

const isWindows = process.platform === 'win32';
const runNpx = (npxArgs, opts) =>
  spawnSync(isWindows ? 'npx.cmd' : 'npx', npxArgs, { ...opts, shell: isWindows });

const channelCheck = runNpx(['eas-cli', 'channel:view', branch], {
  cwd: projectRoot,
  env,
  stdio: 'ignore',
});

if (channelCheck.status !== 0) {
  console.log(`Membuat channel EAS "${branch}"...`);
  runNpx(['eas-cli', 'channel:create', branch, '--non-interactive'], {
    cwd: projectRoot,
    env,
    stdio: 'inherit',
  });
}

const validEnvs = new Set(['production', 'preview', 'development']);
const envArgs = validEnvs.has(branch) ? ['--environment', branch] : [];

const result = runNpx(
  ['eas-cli', 'update', '--branch', branch, ...envArgs, '--message', message, '--clear-cache'],
  {
    cwd: projectRoot,
    env,
    stdio: 'inherit',
  }
);

if (result.status !== 0) {
  if (result.error) console.error(result.error.message);
  console.error('\nPublish OTA gagal. Pastikan sudah login (`npx eas-cli login`) dan koneksi internet aktif.');
  process.exit(result.status || 1);
}

fs.writeFileSync(buildVersionPath, nextVersion + '\n', 'utf8');
console.log(`\nUpdate OTA v${nextVersion} berhasil dipublikasikan ke branch "${branch}".`);
