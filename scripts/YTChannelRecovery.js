// Google Drive recovery for the YouTube channel PAT. Background only.
// Public OAuth client IDs are configuration, never client secrets.
const api = globalThis.browser ?? globalThis.chrome;
const firefox = Boolean(api.runtime.getManifest().browser_specific_settings?.gecko);
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FILE = 'enhancer-youtube-pat-recovery.json';
const APP = 'enhancer-youtube-channel-sync';
const PROFILES = Object.freeze({
    "1f657d31dda17c0103007f8c79d6ca9b361cb180b4d1118c761ad48cb34a2492": "tapsa",
    "26d2e51f10dd5900c128e313ef23b5a54745cf31f6339afbef5041905054ae31": "haukkis",
    "3fa5e93de7439a8f3886b614cc15b34c5529816858d521f74628b0311adf8004": "haukkis"
});
// Set this once in the distributed Firefox build, using a Google web OAuth client
// from the SAME Cloud project as BFE. See README-YOUTUBE-CHANNELS.txt.
const FIREFOX_CLIENT_ID = '917254974311-8lrggora35d6b56ghvleg5evhkq4dpal.apps.googleusercontent.com';
const CLIENT_RE = /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/;
const configured = id => CLIENT_RE.test(id || '') && !id.startsWith('000000000000-');
function firefoxRedirect() {
    try {
        const u = new URL(api.identity.getRedirectURL());
        if (!u.hostname.endsWith('.extensions.allizom.org')) return '';
        return 'http://127.0.0.1/mozoauth2/' + u.hostname.split('.')[0];
    } catch { return ''; }
}
export const driveInfo = () => ({ configured: firefox ? configured(FIREFOX_CLIENT_ID) : configured(api.runtime.getManifest().oauth2?.client_id), firefox, redirect: firefox ? firefoxRedirect() : '', supported: !api.extension?.inIncognitoContext && Boolean(firefox ? api.identity?.launchWebAuthFlow && firefoxRedirect() : api.identity?.getAuthToken) });
async function fingerprint(email) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(email || '').trim().toLowerCase()));
    return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('');
}
export async function chromeProfile() {
    if (firefox || !api.identity?.getProfileUserInfo) return null;
    try {
        const info = await api.identity.getProfileUserInfo({ accountStatus: 'ANY' });
        if (!info?.email) return { account: '', profile: '' };
        const account = await fingerprint(info.email);
        return { account, profile: PROFILES[account] || '' };
    } catch { return null; }
}
let session = null;
async function authTimeout(promise, interactive) {
    let timer;
    try {
        return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Google authorization required.')), interactive ? 120000 : 10000); })]);
    } finally { clearTimeout(timer); }
}
async function googleToken(interactive) {
    const info = driveInfo();
    if (!info.supported) throw new Error('Google OAuth is unavailable on this browser. Use the existing Focus Master token or manual setup.');
    if (!info.configured) throw new Error('Google OAuth client ID is not configured in this build. See the README.');
    if (!firefox) {
        const result = await authTimeout(api.identity.getAuthToken({ interactive }), interactive);
        const token = typeof result === 'string' ? result : result?.token;
        if (!token) throw new Error('Google authorization required.');
        return token;
    }
    if (!interactive && session && session.expires > Date.now() + 60000) return session.token;
    const state = crypto.randomUUID();
    const redirect = info.redirect;
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: FIREFOX_CLIENT_ID, redirect_uri: redirect, response_type: 'token', scope: SCOPE, state, prompt: interactive ? 'select_account' : 'none' });
    const result = await authTimeout(api.identity.launchWebAuthFlow({ url: url.href, interactive }), interactive);
    const callback = new URL(result);
    const expected = new URL(redirect);
    if (callback.origin !== expected.origin || callback.pathname !== expected.pathname || callback.search !== expected.search) throw new Error('Google OAuth redirect did not match.');
    const params = new URLSearchParams(callback.hash.slice(1));
    if (params.get('state') !== state || params.has('error') || !params.get('access_token') || params.get('token_type')?.toLowerCase() !== 'bearer') throw new Error('Google authorization was not completed.');
    const token = params.get('access_token');
    session = { token, expires: Date.now() + Math.min(3600, Number(params.get('expires_in')) || 0) * 1000 };
    return token;
}
async function googleFetch(url, token, options = {}) {
    const res = await fetch(url, { ...options, credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { ...(options.headers || {}), Authorization: 'Bearer ' + token } });
    if (!res.ok) {
        if (res.status === 401) {
            session = null;
            if (!firefox) try { await api.identity.removeCachedAuthToken({ token }); } catch {}
        }
        throw new Error('Google Drive request failed (HTTP ' + res.status + ').');
    }
    return res;
}
export async function openDrive(interactive = false) {
    if (firefox) {
        const permissions = await api.permissions.getAll();
        if (!(permissions.data_collection || []).includes('authenticationInfo')) throw new Error('Firefox authentication data permission is required.');
    }
    const token = await googleToken(interactive);
    const request = (url, opts) => googleFetch(url, token, opts);
    const about = await (await request(DRIVE + '/about?fields=user(emailAddress,permissionId,me)')).json();
    const email = String(about.user?.emailAddress || '').trim().toLowerCase();
    const account = await fingerprint(email);
    const profile = PROFILES[account];
    if (!email || !profile || !about.user?.me || !about.user?.permissionId) throw new Error('This Google account is not approved for channel PAT recovery.');
    if (!firefox) {
        const primary = await chromeProfile();
        if (!primary || primary.account !== account) throw new Error('Google Drive account differs from the signed-in Chrome profile.');
    }
    const owner = String(about.user.permissionId);
    const fileUrl = id => DRIVE + '/files/' + encodeURIComponent(id);
    async function files() {
        const result = [];
        let pageToken = '';
        do {
            const query = new URLSearchParams({ spaces: 'appDataFolder', q: "name = '" + FILE + "' and trashed = false", fields: 'nextPageToken,files(id,modifiedTime)', pageSize: '100' });
            if (pageToken) query.set('pageToken', pageToken);
            const payload = await (await request(DRIVE + '/files?' + query)).json();
            result.push(...(payload.files || []));
            pageToken = payload.nextPageToken || '';
        } while (pageToken);
        if (result.length > 1) throw new Error('Multiple PAT recovery files exist. Refusing to choose or overwrite one automatically.');
        return result;
    }
    function valid(value) {
        if (!value || value.schema !== 1 || value.application !== APP || value.account !== account || value.owner !== owner || value.profile !== profile || typeof value.token !== 'string' || !value.token.trim() || value.token.length > 4096) throw new Error('PAT recovery file failed account or format validation.');
        return value.token.trim();
    }
    return {
        account, profile,
        async restore() {
            const [file] = await files();
            if (!file) return '';
            return valid(await (await request(fileUrl(file.id) + '?alt=media')).json());
        },
        async backup(pat) {
            pat = String(pat || '').trim();
            if (!pat || pat.length > 4096) throw new Error('No valid local GitHub PAT to back up.');
            const [file] = await files();
            const value = { schema: 1, application: APP, account, owner, profile, token: pat, updatedAt: Date.now() };
            if (file) {
                // Never overwrite an unexpected or cross-account record.
                valid(await (await request(fileUrl(file.id) + '?alt=media')).json());
                await request(UPLOAD + '/files/' + encodeURIComponent(file.id) + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
            } else {
                // Multipart creation keeps metadata and credential in one request.
                const boundary = 'enhancer-' + crypto.randomUUID();
                const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name: FILE, parents: ['appDataFolder'], mimeType: 'application/json' }) + '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + JSON.stringify(value) + '\r\n--' + boundary + '--\r\n';
                await request(UPLOAD + '/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body });
            }
        },
        async remove() {
            const [file] = await files();
            if (file) {
                valid(await (await request(fileUrl(file.id) + '?alt=media')).json());
                await request(fileUrl(file.id), { method: 'DELETE' });
            }
        }
    };
}
