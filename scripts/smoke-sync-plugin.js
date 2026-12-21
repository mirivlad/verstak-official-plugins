#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'plugins', 'sync', 'frontend', 'src', 'SyncSettings.svelte');
const source = fs.readFileSync(sourcePath, 'utf8');
const statusSource = fs.readFileSync(path.join(root, 'plugins', 'sync', 'frontend', 'src', 'SyncStatusBar.svelte'), 'utf8');
const entrySource = fs.readFileSync(path.join(root, 'plugins', 'sync', 'frontend', 'src', 'index.js'), 'utf8');

if (!source.includes('settings.lastError')) {
  throw new Error('SyncSettings must render persisted settings.lastError');
}
if (!source.includes('function reportError')) {
  throw new Error('SyncSettings must map technical failures to localized action-specific errors');
}
if (/sanitizeError\(/.test(source) || /\{ error: sanitizeError/.test(source)) {
  throw new Error('SyncSettings must not interpolate raw technical errors into user-facing messages');
}
if (!source.includes("tr('ui.lastSyncError'")) {
  throw new Error('SyncSettings must label the persisted sync error');
}
if (!source.includes("tr('ui.syncConflictItem'")) {
  throw new Error('SyncSettings must hide technical conflict identifiers behind a user-facing summary');
}
if (!source.includes('conflictDetails')) {
  throw new Error('SyncSettings must store sync conflict details after Sync Now');
}
if (!source.includes('Sync conflicts')) {
  throw new Error('SyncSettings must label the conflict details section');
}
if (!source.includes('syncAPI().configure(serverUrl, username, password, vaultId)')) {
  throw new Error('SyncSettings must pass the optional remote vault ID during pairing');
}
if (!source.includes('settings.lastWarning')) {
  throw new Error('SyncSettings must render unresolved scanner warnings');
}
if (!source.includes("tr('ui.remoteVaultHint'")) {
  throw new Error('SyncSettings must explain remote vault restoration');
}
const configureSource = source.match(/async function configureSync\(\)[\s\S]*?\n  function syncResultWarning/)?.[0] || '';
if (/\busername\s*=\s*''/.test(configureSource)) {
  throw new Error('SyncSettings must keep the paired username visible');
}
if (!/syncAPI\(\)\.configure\([\s\S]*api\.settings\.writeAll\(\{ serverUrl, vaultId, username, autoSync, syncInterval \}\)/.test(source)) {
  throw new Error('SyncSettings must persist the paired username after configure');
}
if (!source.includes('$: passwordStored = !!settings?.tokenStored && !password')) {
  throw new Error('SyncSettings must derive a saved-password indication from the device token');
}
if (!source.includes('placeholder={passwordPlaceholder}')) {
  throw new Error('SyncSettings must render the saved-password indication as a placeholder');
}
if (/password\s*=\s*['"](?:•|\*)+['"]/.test(source)) {
  throw new Error('SyncSettings must never store the password placeholder as form data');
}
if (!source.includes('if (passwordStored)') || !source.includes('await syncAPI().status()')) {
  throw new Error('SyncSettings must verify a stored device token without submitting an empty password');
}

if (!statusSource.includes('createSyncController')) {
  throw new Error('SyncStatusBar must own the automatic synchronization controller');
}
if (!statusSource.includes('formatRelativeSyncTime') || !statusSource.includes('formatExactSyncTime')) {
  throw new Error('SyncStatusBar must show relative and exact last-success times');
}
if (!/statusColor\(presentation\)/.test(statusSource) || !/statusText\(presentation, status, locale\)/.test(statusSource) || !/statusTooltip\(presentation, status, locale\)/.test(statusSource)) {
  throw new Error('SyncStatusBar markup must reference changing status and locale so Svelte updates it');
}
// Compile with the plugin's own Svelte and prove the label is re-rendered from
// status and locale. This used to be skipped silently whenever the compiler was
// not at the path Svelte 4 used, which is exactly how a check stops checking.
const syncFrontendRequire = require('module').createRequire(path.join(root, 'plugins', 'sync', 'frontend', 'package.json'));
let svelteCompiler;
try {
  svelteCompiler = syncFrontendRequire('svelte/compiler');
} catch (error) {
  throw new Error('Svelte compiler for the Sync plugin is not installed; run scripts/build.sh first (' + error.message + ')');
}
const compiled = svelteCompiler.compile(statusSource, { filename: 'SyncStatusBar.svelte', generate: 'client' }).js.code;
// Svelte 5 re-runs a template expression only for the signals it reads outside
// $.untrack(...); find the thunk that produces the label text and check those.
const labelThunk = compiled
  .split('() => (')
  .find((chunk) => /\$\.untrack\(\(\) => statusText\(/.test(chunk));
const trackedLabelDeps = labelThunk ? labelThunk.slice(0, labelThunk.indexOf('$.untrack(')) : '';
if (!trackedLabelDeps.includes('$.get(status)') || !trackedLabelDeps.includes('$.get(locale)')) {
  throw new Error('SyncStatusBar must update its label when status or locale changes');
}
if (!/import \{ mount, unmount \} from 'svelte'/.test(entrySource) || !/unmount\(container\.__verstakSyncInstance\)/.test(entrySource)) {
  throw new Error('Sync plugin wrapper must destroy Svelte components and their timers on unmount');
}

class FakeClock {
  constructor(now) {
    this.now = now;
    this.nextId = 1;
    this.timers = new Map();
  }
  setTimeout = (callback, delay) => {
    const id = this.nextId++;
    this.timers.set(id, { at: this.now + Math.max(0, Number(delay) || 0), callback });
    return id;
  };
  clearTimeout = (id) => this.timers.delete(id);
  async advance(milliseconds) {
    const target = this.now + milliseconds;
    while (true) {
      const due = [...this.timers.entries()]
        .filter(([, timer]) => timer.at <= target)
        .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!due) break;
      this.timers.delete(due[0]);
      this.now = due[1].at;
      await due[1].callback();
    }
    this.now = target;
  }
}

function assertKind(deriveSyncState, dto, expected) {
  const actual = deriveSyncState(dto).kind;
  if (actual !== expected) throw new Error(`sync state ${JSON.stringify(dto)} => ${actual}, expected ${expected}`);
}

(async () => {
  const stateModulePath = path.join(root, 'plugins', 'sync', 'frontend', 'src', 'syncState.js');
  const { createSyncController, deriveSyncState, formatSyncError } = await import(pathToFileURL(stateModulePath).href);

  const assert = require('node:assert/strict');
  const ru = require('../plugins/sync/locales/ru.json');
  const tr = (key, params) => (ru[key] || key).replace(/\{(\w+)\}/g, (_, name) => params[name]);
  const failure = 'pull apply failed at sequence 6 for file Профиль/Notes/qqq1.md (test-id): ';
  assert.equal(formatSyncError(new Error(failure + 'parent-not-found: Профиль/Notes'), tr),
    'Операция №6 · Профиль/Notes/qqq1.md — Не найдена родительская папка.');
  assert.match(formatSyncError(failure + 'conflict: remote update would replace unpushed local file', tr), /неотправленные/);
  assert.equal(formatSyncError('push: sync-server:unauthorized', tr), ru['ui.serverError.unauthorized']);
  assert.ok(!formatSyncError(failure + 'unexpected token secret', tr).includes('secret'));
  assert.ok(!formatSyncError('https://user:secret@example.com', tr));

  assertKind(deriveSyncState, { configured: true, revoked: true }, 'revoked');
  assertKind(deriveSyncState, { configured: true, syncing: true }, 'syncing');
  assertKind(deriveSyncState, { configured: true, lastError: 'boom' }, 'error');
  assertKind(deriveSyncState, { configured: false }, 'disabled');
  assertKind(deriveSyncState, { configured: true, connected: true, lastSyncAt: '' }, 'pendingFirst');
  assertKind(deriveSyncState, { configured: true, connected: true, lastSyncAt: '2026-07-20T10:00:00Z', unpushedOps: 3 }, 'pending');
  assertKind(deriveSyncState, { configured: true, connected: false, lastSyncAt: '2026-07-20T10:00:00Z' }, 'disconnected');
  assertKind(deriveSyncState, { configured: true, connected: true, lastSyncAt: '2026-07-20T10:00:00Z' }, 'success');

  const start = Date.parse('2026-07-20T10:00:00Z');
  const clock = new FakeClock(start);
  let status = { configured: true, connected: true, syncing: false, syncInterval: 5, lastSyncAt: '' };
  let syncCalls = 0;
  const controller = createSyncController({
    api: {
      sync: {
        status: async () => ({ ...status }),
        now: async () => {
          syncCalls += 1;
          status = { ...status, lastSyncAt: new Date(clock.now).toISOString() };
        },
      },
      settings: { read: async () => ({ syncStatus: 'disabled' }) },
    },
    now: () => clock.now,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    pollIntervalMs: 60_000,
  });
  await controller.start();
  await clock.advance(0);
  if (syncCalls !== 1) throw new Error('configured first synchronization must run immediately');

  await clock.advance(4 * 60_000);
  if (syncCalls !== 1) throw new Error('automatic synchronization ran before its due time');
  await clock.advance(60_000);
  if (syncCalls !== 2) throw new Error('automatic synchronization did not run at its due time');
  controller.destroy();
  if (clock.timers.size !== 0) throw new Error('destroy did not clear Sync plugin timers');

  const disabledClock = new FakeClock(start);
  let disabledCalls = 0;
  const disabled = createSyncController({
    api: { sync: { status: async () => ({ configured: true, connected: true, syncing: false, syncInterval: 0 }), now: async () => { disabledCalls += 1; } } },
    now: () => disabledClock.now,
    setTimeout: disabledClock.setTimeout,
    clearTimeout: disabledClock.clearTimeout,
  });
  await disabled.start();
  await disabledClock.advance(60 * 60_000);
  disabled.destroy();
  if (disabledCalls !== 0) throw new Error('disabled automatic synchronization created a run');

  const failureClock = new FakeClock(start);
  let failureCalls = 0;
  const failureStatus = { configured: true, connected: true, syncing: false, syncInterval: 5, lastSyncAt: '' };
  const failing = createSyncController({
    api: {
      sync: {
        status: async () => ({ ...failureStatus, lastError: failureCalls ? 'failed' : '' }),
        now: async () => { failureCalls += 1; throw new Error('network down'); },
      },
    },
    now: () => failureClock.now,
    setTimeout: failureClock.setTimeout,
    clearTimeout: failureClock.clearTimeout,
    pollIntervalMs: 60_000,
  });
  await failing.start();
  await failureClock.advance(0);
  if (failureCalls !== 1) throw new Error('overdue automatic synchronization did not run');
  await failureClock.advance(4 * 60_000);
  if (failureCalls !== 1) throw new Error('failed automatic synchronization retried immediately');
  await failureClock.advance(60_000);
  if (failureCalls !== 2) throw new Error('failed automatic synchronization did not retry at the next interval');
  failing.destroy();

  console.log('sync plugin smoke passed');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
