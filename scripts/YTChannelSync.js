import { driveInfo, chromeProfile, openDrive } from './YTChannelRecovery.js';
// Independent YouTube channel lists; no changes to Focus Master's datasets.
const api = globalThis.browser ?? globalThis.chrome;
const KEY = 'enhancer.youtube.channels.v1';
const TOKEN = 'enhancer.youtube.channels.token.v1';
const ALARM = 'enhancer-youtube-channels-sync';
const SYNC_INTERVAL_MINUTES = 1;
const DEBOUNCE = 'enhancer-youtube-channels-push';
const PROFILES = { haukkis: 'blockedYouTubeChannels.json', tapsa: 'blockedYouTubeChannelsDad.json' };
const BASE = 'https://api.github.com/repos/NightmaREE3Z/Focus-Master/contents/';
const BRANCH = 'BraveFox';
const PROFILE = p => Object.hasOwn(PROFILES, p);
const NAME = x => String(x || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
function path(value) {
    try {
        const u = new URL(String(value || ''), 'https://www.youtube.com');
        if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return '';
        const m = decodeURIComponent(u.pathname).match(/^\/(channel\/UC[A-Za-z0-9_-]{22}|@[^/]+|(?:user|c)\/[^/]+)(?:\/|$)/i);
        if (!m || m[1].length > 250) return '';
        return /^channel\//i.test(m[1]) ? '/channel/' + m[1].slice(8) : '/' + m[1].toLowerCase();
    } catch { return ''; }
}
function identity(x) {
    if (!x || typeof x !== 'object') return null;
    const paths = [...new Set((Array.isArray(x.paths) ? x.paths.slice(0, 30) : []).map(path).filter(Boolean))];
    const name = typeof x.name === 'string' ? x.name.trim().slice(0, 300) : '';
    return paths.length || name ? { paths, name } : null;
}
function matches(a, b) {
    return a.paths.some(p => b.paths.includes(p)) || ((!a.paths.length || !b.paths.length) && !!NAME(a.name) && NAME(a.name) === NAME(b.name));
}
function apply(entries, operation) {
    const x = identity(operation.entry);
    if (!x) return entries;
    if (operation.action === 'remove') return entries.filter(e => !matches(e, x));
    const existing = entries.filter(e => matches(e, x));
    return [...entries.filter(e => !matches(e, x)), { paths: [...new Set([...x.paths, ...existing.flatMap(e => e.paths)])], name: x.name || existing[0]?.name || '' }];
}
function normalizeEntries(entries) {
    if (!Array.isArray(entries)) throw new Error('Invalid channel-list format; existing local data preserved.');
    let result = [];
    for (const raw of entries) {
        const entry = identity(raw);
        if (!entry) throw new Error('Invalid channel entry; existing local data preserved.');
        result = apply(result, { action: 'add', entry });
    }
    return result;
}
function empty() { return { entries: [], pending: [], lastSync: 0, lastError: '', imported: false }; }
function driveDefaults() { return { mode: 'auto', account: '', profile: '', pending: false, last: 0, error: '' }; }
function defaults() { return { profile: 'haukkis', enabled: false, useExistingToken: false, legacyImported: false, configured: false, drive: driveDefaults(), profiles: { haukkis: empty(), tapsa: empty() } }; }
async function read() {
    const raw = (await api.storage.local.get(KEY))[KEY];
    if (!raw) {
        const state = defaults();
        // Bundled defaults are read only before any local state exists. Never reimport
        // them after Unhide or replace a stored list during an extension update.
        for (const profile of Object.keys(PROFILES)) {
            try {
                const response = await fetch(api.runtime.getURL('lists/' + PROFILES[profile]));
                if (!response.ok) continue;
                const data = await response.json();
                if (data.schema !== 1) continue;
                for (const entry of normalizeEntries(data.entries)) op(state.profiles[profile], 'add', entry);
            } catch {}
        }
        await save(state);
        return state;
    }
    const state = defaults();
    state.profile = PROFILE(raw.profile) ? raw.profile : state.profile;
    state.enabled = raw.enabled === true;
    state.legacyImported = raw.legacyImported === true || Object.values(raw.profiles || {}).some(p => p.imported === true);
    state.useExistingToken = raw.useExistingToken === true;
    state.drive = { ...driveDefaults(), ...raw.drive };
    state.configured = raw.configured === true || raw.enabled === true || raw.useExistingToken === true;
    for (const p of Object.keys(PROFILES)) state.profiles[p] = { ...empty(), ...raw.profiles?.[p] };
    return state;
}
async function save(state) { await api.storage.local.set({ [KEY]: state }); }
let queue = Promise.resolve();
function locked(fn) { const result = queue.then(fn, fn); queue = result.catch(() => {}); return result; }
async function tokenFor(state) {
    const data = await api.storage.local.get([TOKEN, 'bfb:github-token-vault-v1', 'bfb:github-sync-config']);
    if (state.drive.account && state.drive.profile !== state.profile) return '';
    if (state.useExistingToken) {
        const vault = data['bfb:github-token-vault-v1'];
        const config = data['bfb:github-sync-config'];
        if (state.drive.account && config?.activeProfile !== state.profile) return '';
        return String(vault && Object.hasOwn(vault, 'token') ? vault.token : config?.token || '').trim();
    }
    return String(data[TOKEN] || '').trim();
}
function recoveryStatus(state) {
    return { ...driveInfo(), mode: state.drive.mode, bound: Boolean(state.drive.account), profile: state.drive.profile, pending: state.drive.pending, last: state.drive.last, error: state.drive.error };
}
async function managerState(state) {
    return { ...publicState(state), hasToken: Boolean(await tokenFor(state)), recovery: recoveryStatus(state) };
}
async function requireDataConsent() {
    if (!api.runtime.getManifest().browser_specific_settings?.gecko) return;
    const permissions = await api.permissions.getAll();
    if (!['authenticationInfo', 'browsingActivity'].every(item => (permissions.data_collection || []).includes(item))) throw new Error('Firefox data-sharing permission not granted.');
}
let recoveryFlight = null;
let lastRecoveryAttempt = 0;
function recovery(action, interactive = false) {
    if (recoveryFlight) return interactive ? Promise.reject(new Error('Recovery is already running. Try again shortly.')) : recoveryFlight;
    recoveryFlight = (async () => {
        const before = await locked(read);
        const info = driveInfo();
        if (!interactive && (!info.configured || !info.supported || before.drive.mode === 'off')) return;
        const localToken = await tokenFor(before);
        const isAuto = action === 'auto';
        if (isAuto) {
            const primary = before.drive.account && !info.firefox ? await chromeProfile() : null;
            if (primary?.profile && primary.account !== before.drive.account && !before.drive.pending) action = 'restore';
            else if (before.drive.pending && before.drive.account && localToken) action = 'backup';
            else if (!localToken && !before.useExistingToken && (!before.configured || before.enabled)) action = 'restore';
            else return;
        }
        await requireDataConsent();
        const drive = await openDrive(interactive);
        if (action === 'backup' || action === 'delete') {
            if (before.profile !== drive.profile) throw new Error('Selected blocklist profile does not match the authorized Google account.');
            if (before.drive.account && before.drive.account !== drive.account) throw new Error('This installation is bound to another Google account. Restore from the intended account or disconnect first.');
        }
        if (action === 'backup') {
            if (before.useExistingToken) {
                const config = (await api.storage.local.get('bfb:github-sync-config'))['bfb:github-sync-config'];
                if (config?.activeProfile !== drive.profile) throw new Error('Focus Master profile does not match the authorized Google account.');
            }
            if (!localToken) throw new Error('Save a GitHub PAT before backing it up.');
            // Validate repository access before persisting a credential.
            const check = await request(BASE + 'blocker/lists?ref=' + BRANCH, localToken);
            if (!check.ok) throw new Error('GitHub token validation failed (HTTP ' + check.status + ').');
            await drive.backup(localToken);
        } else if (action === 'restore') {
            const restored = await drive.restore();
            if (!restored) throw new Error('No PAT backup exists for this Google account.');
            const check = await request(BASE + 'blocker/lists?ref=' + BRANCH, restored);
            if (!check.ok) throw new Error('Recovered GitHub token is invalid or lacks repository access (HTTP ' + check.status + ').');
            // If an explicit restore switches account/profile, do not move pending entries.
            await locked(async () => {
                const latest = await read();
                if (latest.drive.mode === 'off' && isAuto) return;
                if (latest.profile !== before.profile || latest.drive.account !== before.drive.account || latest.enabled !== before.enabled || latest.useExistingToken !== before.useExistingToken || await tokenFor(latest) !== localToken) throw new Error('Settings changed during recovery. Retry with the current settings.');
                await api.storage.local.set({ [TOKEN]: restored });
                latest.profile = drive.profile;
                latest.useExistingToken = false;
                latest.enabled = !isAuto || !latest.configured || latest.enabled;
                latest.configured = true;
                latest.drive = { ...driveDefaults(), mode: 'on', account: drive.account, profile: drive.profile, last: Date.now() };
                await save(latest);
                schedulePush();
            });
            return;
        } else if (action === 'delete') {
            await drive.remove();
        } else throw new Error('Unknown recovery operation.');
        await locked(async () => {
            const latest = await read();
            if (latest.profile !== before.profile || latest.drive.account !== before.drive.account || latest.drive.mode !== before.drive.mode) throw new Error('Settings changed during recovery.');
            if (action === 'backup') {
                const unchanged = await tokenFor(latest) === localToken;
                if (latest.useExistingToken && unchanged) {
                    await api.storage.local.set({ [TOKEN]: localToken });
                    latest.useExistingToken = false;
                }
                latest.drive = { ...driveDefaults(), mode: 'on', account: drive.account, profile: drive.profile, last: Date.now(), pending: !unchanged };
            } else latest.drive = { ...driveDefaults(), mode: 'off' };
            await save(latest);
        });
    })().catch(async error => {
        // Never expose OAuth redirect URLs, response bodies, or credentials in logs/UI.
        const message = String(error?.message || 'Recovery failed.');
        const safe = /^(Google (Drive request failed|OAuth is unavailable|OAuth client ID is not configured|authorization required|authorization was not completed|OAuth redirect did not match|Drive account differs)|This (Google account is not approved|installation is bound)|Selected blocklist profile|Focus Master profile|Save a GitHub PAT|No PAT backup|GitHub token validation failed|Recovered GitHub token|PAT recovery file|Multiple PAT recovery files|Settings changed|Firefox (data-sharing|authentication data))/.test(message) ? message : 'Google authorization or recovery failed. Check OAuth configuration, account and connection.';
        await locked(async () => { const latest = await read(); latest.drive.error = safe; await save(latest); });
        if (interactive) throw new Error(safe);
    }).finally(() => { recoveryFlight = null; });
    return recoveryFlight;
}
async function autoRecovery() {
    if (recoveryFlight || Date.now() - lastRecoveryAttempt < 60000) return;
    lastRecoveryAttempt = Date.now();
    await recovery('auto');
}
function publicState(state) {
    const p = state.profiles[state.profile];
    return { profile: state.profile, entries: p.entries, pending: p.pending.length, enabled: state.enabled, useExistingToken: state.useExistingToken, lastSync: p.lastSync, lastError: p.lastError };
}
function op(p, action, entry) {
    p.entries = apply(p.entries, { action, entry });
    p.pending.push({ id: crypto.randomUUID(), action, entry });
}
function schedulePush() {
    try { api.alarms.create(DEBOUNCE, { when: Date.now() + 5000 }); } catch {}
}
function encode(value) {
    const bytes = new TextEncoder().encode(value);
    let result = '';
    for (let i = 0; i < bytes.length; i += 8192) result += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(result);
}
function decode(value) { return new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0))); }
async function request(url, token, options = {}) {
    return fetch(url, { ...options, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', ...(options.body ? { 'Content-Type': 'application/json' } : {}) } });
}
async function remote(profile, token) {
    const url = BASE + 'blocker/lists/' + PROFILES[profile];
    const r = await request(url + '?ref=' + BRANCH, token);
    if (r.status === 404) {
        // Distinguish a missing file from an inaccessible repository/branch.
        const parent = await request(BASE + 'blocker/lists?ref=' + BRANCH, token);
        if (!parent.ok) throw new Error('GitHub repository/branch unavailable (' + parent.status + ').');
        return { url, sha: null, entries: [] };
    }
    if (!r.ok) throw new Error('GitHub download failed (' + r.status + ').');
    const doc = await r.json();
    if (!doc.sha || doc.encoding !== 'base64' || typeof doc.content !== 'string') throw new Error('Unsupported GitHub file response.');
    const data = JSON.parse(decode(doc.content));
    if (data.schema !== 1) throw new Error('Unsupported channel-list schema.');
    return { url, sha: doc.sha, entries: normalizeEntries(data.entries) };
}
let inFlight = null;
let lastAttempt = 0;
function sync(force = false) {
    if (inFlight) return inFlight;
    if (!force && Date.now() - lastAttempt < 60000) return Promise.resolve();
    lastAttempt = Date.now();
    inFlight = (async () => {
        await autoRecovery();
        const state = await locked(read);
        if (!state.enabled) return;
        const profile = state.profile;
        const pending = state.profiles[profile].pending.slice();
        try {
            if (state.drive.account && !driveInfo().firefox) {
                const primary = await chromeProfile();
                if (!primary || primary.account !== state.drive.account) throw new Error('Google account changed or signed out. Restore the matching PAT or disconnect recovery.');
            }
            const token = await tokenFor(state);
            await requireDataConsent();
            if (!token) throw new Error('GitHub token not configured. Local changes are retained.');
            let merged;
            for (let attempt = 0; attempt < 4; attempt++) {
                const file = await remote(profile, token);
                merged = pending.reduce(apply, file.entries);
                if (!pending.length || JSON.stringify(merged) === JSON.stringify(file.entries)) break;
                const body = { message: 'Update YouTube channel blocklist', branch: BRANCH, content: encode(JSON.stringify({ schema: 1, entries: merged }, null, 2) + '\n') };
                if (file.sha) body.sha = file.sha;
                const put = await request(file.url, token, { method: 'PUT', body: JSON.stringify(body) });
                if (put.ok) break;
                if ((put.status === 409 || put.status === 422) && attempt < 3) continue;
                throw new Error('GitHub upload failed (' + put.status + ').');
            }
            await locked(async () => {
                const latest = await read();
                const p = latest.profiles[profile];
                const acknowledged = new Set(pending.map(x => x.id));
                p.pending = p.pending.filter(x => !acknowledged.has(x.id));
                p.entries = p.pending.reduce(apply, merged);
                p.lastSync = Date.now(); p.lastError = '';
                await save(latest);
                if (latest.enabled && (latest.profile !== profile || p.pending.length)) schedulePush();
            });
        } catch (error) {
            await locked(async () => {
                const latest = await read();
                latest.profiles[profile].lastError = String(error?.message || 'Sync failed.');
                await save(latest);
                if (latest.enabled && latest.profile !== profile) schedulePush();
            });
        }
    })().finally(() => { inFlight = null; });
    return inFlight;
}
function senderKind(sender) {
    if (sender.id !== api.runtime.id) return '';
    const url = sender.url || '';
    if (url === api.runtime.getURL('html/YTChannelManager.html')) return 'manager';
    try { const u = new URL(url); if (u.protocol === 'https:' && ['www.youtube.com', 'm.youtube.com'].includes(u.hostname) && (sender.frameId == null || sender.frameId === 0)) return 'youtube'; } catch {}
    return '';
}
async function handle(message, sender) {
    const kind = senderKind(sender);
    if (!kind) throw new Error('Unauthorized channel-list request.');
    const action = message.action;
    if (kind === 'youtube' && !['get', 'add', 'refresh'].includes(action)) throw new Error('Unauthorized operation.');
    if (['driveBackup', 'driveRestore', 'driveDelete'].includes(action)) {
        if (kind !== 'manager') throw new Error('Unauthorized recovery operation.');
        await recovery({driveBackup: 'backup', driveRestore: 'restore', driveDelete: 'delete'}[action], true);
        return locked(async () => managerState(await read()));
    }
    if (action === 'sync') { if (inFlight) await inFlight; await sync(true); return locked(async () => { const state = await read(); return managerState(state); }); }
    if (action === 'refresh') { void sync(); return locked(async () => publicState(await read())); }
    const result = await locked(async () => {
        const state = await read();
        const p = state.profiles[state.profile];
        if (action === 'get') {
            // One-time migration of the prior local-only BFE list; never reimport after removal.
            if (kind === 'youtube' && !state.legacyImported && Array.isArray(message.legacy) && message.legacy.length) {
                for (const raw of message.legacy) { const entry = identity(raw); if (entry && !p.entries.some(e => matches(e, entry))) op(p, 'add', entry); }
                state.legacyImported = true; await save(state); if (state.enabled) schedulePush();
            }
        } else if (action === 'add' || action === 'remove') {
            const entry = identity(message.entry);
            if (!entry) throw new Error('Could not identify channel.');
            if (message.profile && message.profile !== state.profile) throw new Error('Profile changed; reopen the menu.');
            op(p, action, entry); await save(state); if (state.enabled) schedulePush();
        } else if (action === 'configure') {
            if (!PROFILE(message.profile)) throw new Error('Invalid profile.');
            if (state.drive.account && (message.useExistingToken === true) !== state.useExistingToken && message.clearToken !== true) throw new Error('Forget the local token before switching credential sources.');
            if (state.drive.account && message.profile !== state.drive.profile) throw new Error('Restore from the matching Google account or forget the local token before switching profiles.');
            state.configured = true;
            state.profile = message.profile; state.enabled = message.enabled === true; state.useExistingToken = message.useExistingToken === true;
            if (typeof message.token === 'string' && message.token.trim()) {
                await api.storage.local.set({ [TOKEN]: message.token.trim() });
                if (state.drive.mode === 'on' && state.drive.account) state.drive.pending = true;
            }
            if (message.clearToken === true) {
                await api.storage.local.remove(TOKEN);
                state.drive = { ...driveDefaults(), mode: 'off' };
            }
            await save(state);
        } else throw new Error('Unknown channel-list operation.');
        const result = publicState(state);
        if (kind === 'manager') return managerState(state);
        return result;
    });
    if (action === 'get') void sync();
    if (action === 'configure' && result.enabled) schedulePush();
    return result;
}
api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'ENHANCER_YOUTUBE_CHANNELS') return;
    const response = handle(message, sender).then(data => ({ ok: true, ...data }), error => ({ ok: false, error: String(error?.message || 'Channel operation failed.') }));
    if (globalThis.browser) return response;
    response.then(sendResponse);
    return true;
});
api.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM || alarm.name === DEBOUNCE) void sync(true); });
function start() { api.alarms.create(ALARM, { periodInMinutes: SYNC_INTERVAL_MINUTES }); void sync(); }
api.runtime.onInstalled.addListener(start);
api.runtime.onStartup.addListener(start);
if (!driveInfo().firefox && api.identity?.onSignInChanged) api.identity.onSignInChanged.addListener(() => { lastRecoveryAttempt = 0; void sync(true); });
// Firefox event pages and Chromium service workers may be restarted independently.
void api.alarms.get(ALARM).then(alarm => { if (!alarm || alarm.periodInMinutes !== SYNC_INTERVAL_MINUTES) api.alarms.create(ALARM, { periodInMinutes: SYNC_INTERVAL_MINUTES }); }).catch(() => {});
