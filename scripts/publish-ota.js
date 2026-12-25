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

function getFlagValue(flagNames) {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    for (const name of flagNames) {
      if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1).trim();
      if (arg === name && args[i + 1] && !args[i + 1].startsWith('-')) {
        return args[i + 1].trim();
      }
    }
  }
  return null;
}

const flagsWithValue = new Set(['--branch', '-b', '--message', '-m', '--version', '-v']);
const positionalParts = [];
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (flagsWithValue.has(arg)) {
    i += 1;
    continue;
  }
  if (!arg.startsWith('-')) positionalParts.push(arg);
}

const branchVal = getFlagValue(['--branch', '-b']);
const messageVal = getFlagValue(['--message', '-m']);
const versionVal = getFlagValue(['--version', '-v']);
const positionalMsg = positionalParts.join(' ');

let nextVersion = currentVersion;
if (versionVal) {
  nextVersion = versionVal;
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

const branch = branchVal || 'production';
const rawMessage = messageVal || positionalMsg;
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
  const createRes = runNpx(['eas-cli', 'channel:create', branch, '--non-interactive'], {
    cwd: projectRoot,
    env,
    stdio: 'inherit',
  });
  if (createRes.status !== 0) {
    console.error(`\nGagal membuat channel EAS "${branch}". Publish dibatalkan.`);
    process.exit(createRes.status || 1);
  }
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
