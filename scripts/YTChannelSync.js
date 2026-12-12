// Independent YouTube channel lists; no changes to Focus Master's datasets.
const api = globalThis.browser ?? globalThis.chrome;
const KEY = 'enhancer.youtube.channels.v1';
const TOKEN = 'enhancer.youtube.channels.token.v1';
const ALARM = 'enhancer-youtube-channels-sync';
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
function defaults() { return { profile: 'haukkis', enabled: false, useExistingToken: false, legacyImported: false, profiles: { haukkis: empty(), tapsa: empty() } }; }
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
    for (const p of Object.keys(PROFILES)) state.profiles[p] = { ...empty(), ...raw.profiles?.[p] };
    return state;
}
async function save(state) { await api.storage.local.set({ [KEY]: state }); }
let queue = Promise.resolve();
function locked(fn) { const result = queue.then(fn, fn); queue = result.catch(() => {}); return result; }
async function tokenFor(state) {
    const data = await api.storage.local.get([TOKEN, 'bfb:github-token-vault-v1', 'bfb:github-sync-config']);
    if (state.useExistingToken) {
        const vault = data['bfb:github-token-vault-v1'];
        const config = data['bfb:github-sync-config'];
        return String(vault && Object.hasOwn(vault, 'token') ? vault.token : config?.token || '').trim();
    }
    return String(data[TOKEN] || '').trim();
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
        const state = await locked(read);
        if (!state.enabled) return;
        const profile = state.profile;
        const pending = state.profiles[profile].pending.slice();
        try {
            const token = await tokenFor(state);
            if (api.runtime.getManifest().browser_specific_settings?.gecko) {
                const permissions = await api.permissions.getAll();
                if (!['authenticationInfo', 'browsingActivity'].every(item => (permissions.data_collection || []).includes(item))) throw new Error('Firefox data-sharing permission not granted.');
            }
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
    if (action === 'sync') { if (inFlight) await inFlight; await sync(true); return locked(async () => { const state = await read(); return { ...publicState(state), hasToken: Boolean(await tokenFor(state)) }; }); }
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
            state.profile = message.profile; state.enabled = message.enabled === true; state.useExistingToken = message.useExistingToken === true;
            if (typeof message.token === 'string' && message.token.trim()) await api.storage.local.set({ [TOKEN]: message.token.trim() });
            if (message.clearToken === true) await api.storage.local.remove(TOKEN);
            await save(state);
        } else throw new Error('Unknown channel-list operation.');
        const result = publicState(state);
        if (kind === 'manager') result.hasToken = Boolean(await tokenFor(state));
        return result;
    });
    if (action === 'get' && kind === 'youtube') void sync();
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
function start() { api.alarms.create(ALARM, { periodInMinutes: 15 }); void sync(); }
api.runtime.onInstalled.addListener(start);
api.runtime.onStartup.addListener(start);
// Firefox event pages and Chromium service workers may be restarted independently.
void api.alarms.get(ALARM).then(alarm => { if (!alarm) api.alarms.create(ALARM, { periodInMinutes: 15 }); }).catch(() => {});
