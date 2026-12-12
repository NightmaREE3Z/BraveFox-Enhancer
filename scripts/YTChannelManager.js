(function () {
    'use strict';
    const api = globalThis.browser ?? globalThis.chrome;
    const $ = id => document.getElementById(id);
    const firefox = Boolean(api.runtime.getManifest().browser_specific_settings?.gecko);
    let state, busy = false, dirty = false;
    async function send(action, args = {}) {
        const result = await api.runtime.sendMessage({ type: 'ENHANCER_YOUTUBE_CHANNELS', action, ...args });
        if (!result?.ok) throw new Error(result?.error || 'Channel list unavailable.');
        return result;
    }
    function drawList() {
        if (!state) return;
        const q = $('search').value.trim().toLowerCase();
        const entries = state.entries.slice().sort((a,b) => (a.name || a.paths[0]).localeCompare(b.name || b.paths[0]));
        const shown = entries.filter(e => (e.name + ' ' + e.paths.join(' ')).toLowerCase().includes(q));
        $('count').textContent = String(entries.length);
        $('activeProfile').textContent = 'Active list: ' + (state.profile === 'tapsa' ? 'Tapsa' : 'Haukkis');
        $('channels').replaceChildren();
        $('empty').hidden = shown.length > 0;
        for (const entry of shown) {
            const item = document.createElement('li');
            const details = document.createElement('div');
            const name = document.createElement('strong'); name.textContent = entry.name || entry.paths[0];
            const path = document.createElement('small'); path.className = 'muted'; path.textContent = entry.paths.join(' · ') || 'Name-only match';
            details.append(name, path);
            const button = document.createElement('button'); button.className = 'secondary'; button.type = 'button'; button.textContent = 'Unhide';
            button.disabled = busy; button.setAttribute('aria-label', 'Unhide ' + name.textContent);
            button.addEventListener('click', () => perform(async () => { state = await send('remove', { entry, profile: state.profile }); }, 'Channel unhidden.'));
            item.append(details, button); $('channels').append(item);
        }
    }
    function draw() {
        if (!state) return;
        drawList();
        if (!dirty) {
            $('profile').value = state.profile; $('enabled').checked = state.enabled; $('existing').checked = state.useExistingToken;
        }
        $('existingWrap').hidden = !firefox;
        $('tokenWrap').hidden = $('existing').checked && firefox;
        $('tokenStatus').textContent = state.hasToken ? 'A token is available.' : 'No token configured.';
        $('syncState').textContent = state.enabled ? (state.lastError ? 'Sync error' : state.pending ? `${state.pending} pending` : state.lastSync ? 'Synced' : 'Awaiting sync') : 'Local only';
        $('target').textContent = 'Focus-Master / BraveFox / blocker/lists/' + (state.profile === 'tapsa' ? 'blockedYouTubeChannelsDad.json' : 'blockedYouTubeChannels.json');
        $('status').textContent = state.lastError || (state.lastSync ? 'Last successful sync: ' + new Date(state.lastSync).toLocaleString() : 'No successful sync yet.');
        const recovery = state.recovery || {};
        $('driveStatus').textContent = recovery.error || (!recovery.configured ? 'Google OAuth client ID has not been configured. See the README.' : !recovery.supported ? 'Google OAuth is not supported on this browser. Use manual setup or an existing Focus Master token.' : recovery.pending ? 'Updated PAT backup pending.' : recovery.bound ? 'Recovery active for ' + (recovery.profile === 'tapsa' ? 'Tapsa' : 'Haukkis') + (recovery.last ? ' · ' + new Date(recovery.last).toLocaleString() : '') : 'No Google recovery configured on this installation.');
        $('driveRedirect').hidden = !recovery.redirect;
        $('driveRedirect').textContent = recovery.redirect ? 'Firefox OAuth redirect URI: ' + recovery.redirect : '';
        for (const id of ['driveBackup', 'driveRestore', 'driveDelete']) $(id).disabled = busy || dirty || !recovery.configured || !recovery.supported || (id === 'driveBackup' && !state.hasToken);
        $('save').disabled = busy; $('sync').disabled = busy || !state.enabled || dirty; $('clearToken').disabled = busy;
    }
    async function consent(force = false) {
        if (!firefox || (!force && !$('enabled').checked)) return true;
        const requested = { data_collection: ['authenticationInfo', 'browsingActivity'] };
        try {
            return await api.permissions.request(requested);
        } catch { return false; }
    }
    async function perform(fn, success) {
        if (busy) return;
        busy = true; draw();
        try { await fn(); draw(); if (success && !state?.lastError) $('status').textContent = success; }
        catch (e) { $('status').textContent = e.message; }
        finally { const status = $('status').textContent; busy = false; draw(); $('status').textContent = status; }
    }
    $('settings').addEventListener('input', () => { dirty = true; $('tokenWrap').hidden = $('existing').checked && firefox; $('sync').disabled = true; $('clearToken').disabled = false; for (const id of ['driveBackup', 'driveRestore', 'driveDelete']) $(id).disabled = true; });
    $('search').addEventListener('input', drawList);
    $('settings').addEventListener('submit', event => {
        event.preventDefault();
        // Request Firefox data consent directly from the user gesture.
        const permission = consent();
        void perform(async () => {
            if (!await permission) throw new Error('Firefox data-sharing permission was not granted; settings unchanged.');
            const token = $('token').value;
            state = await send('configure', { profile: $('profile').value, enabled: $('enabled').checked, useExistingToken: firefox && $('existing').checked, token });
            $('token').value = ''; dirty = false;
            if (state.enabled) state = await send('sync');
        }, 'Settings saved.');
    });
    $('sync').addEventListener('click', () => perform(async () => { state = await send('sync'); }, 'Synchronization complete.'));
    $('clearToken').addEventListener('click', () => perform(async () => {
        state = await send('configure', { profile: state.profile, enabled: false, useExistingToken: false, clearToken: true });
        $('token').value = ''; dirty = false;
    }, 'Saved channel-sync token removed. Local list retained.'));
    for (const [id, action, message] of [
        ['driveBackup', 'driveBackup', 'Save the current PAT in the authorized Google account’s private Drive app data? This replaces any previous channel-sync PAT backup in that account.'],
        ['driveRestore', 'driveRestore', 'Restore the PAT and matching profile from the authorized Google account? This replaces the local channel-sync token, but retains both local lists.'],
        ['driveDelete', 'driveDelete', 'Delete the PAT backup from the authorized Google account? The local token remains available.']
    ]) {
        $(id).addEventListener('click', () => {
            if (dirty || !confirm(message)) return;
            const permission = consent(true);
            void perform(async () => {
                if (!await permission) throw new Error('Firefox data-sharing permission was not granted.');
                state = await send(action);
                if (action === 'driveRestore') state = await send('sync');
            }, action === 'driveBackup' ? 'Google Drive backup saved.' : action === 'driveRestore' ? 'PAT recovered from Google Drive.' : 'Google Drive backup deleted.');
        });
    }
    api.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes['enhancer.youtube.channels.v1'] && !busy) send('get').then(result => { state = result; draw(); }).catch(() => {});
    });
    void perform(async () => { state = await send('get'); });
})();
