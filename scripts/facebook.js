// ==UserScript==
// @name         FBCleaner
// @version	 30.1.3
// @date	 2026-12-05
// @description  Makes my Facebook experience less terrible.
// @match        *://*.facebook.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(() => {
'use strict';

// v331: extend The 434's supported-Page policy to wrestling Page timelines.
// Match Page identities, not arbitrary post text, search results or group names.
const FB_WRESTLING_PAGE_SLUG_V331 = /(?:^|[._-])(?:wwe|aew|tna|njpw|prowrestling|wrestling)(?:$|[._-])|^(?:wwe|aew|tna|njpw|prowrestl|wrestl(?:ing|e(?!ss))|allelitewrestling|newjapanprowrestling)/i;
const FB_WRESTLING_PAGE_NAME_V331 = /\b(?:WWE|AEW|TNA|NJPW|Pro[\s-]*Wrestling|Professional Wrestling|Wrestling|All Elite Wrestling|New Japan Pro Wrestling)\b/i;
const FB_WRESTLING_NON_PAGE_ROOTS_V331 = new Set([
    'groups', 'search', 'friends', 'marketplace', 'messages', 'messenger',
    'notifications', 'watch', 'reel', 'reels', 'stories', 'events', 'gaming',
    'settings', 'help', 'share', 'photo', 'photos', 'videos', 'video',
    'permalink.php', 'story.php', 'home.php', 'people', 'pages'
]);
const isFBWrestlingPagePathV331 = (pathname = location.pathname) => {
    const segments = String(pathname || '/').toLowerCase().split('/').filter(Boolean);
    if (segments[0] === 'pages')
        return segments.length >= 2 && segments.length <= 4 &&
            FB_WRESTLING_PAGE_SLUG_V331.test(segments[1]);
    return !!segments.length && segments.length <= 3 &&
        !FB_WRESTLING_NON_PAGE_ROOTS_V331.has(segments[0]) &&
        FB_WRESTLING_PAGE_SLUG_V331.test(segments[0]);
};
let __fbWrestlingPageHeadingCacheV331 = { path: '', at: 0, matched: false };
const isFBWrestlingPageHeadingV331 = (pathname = location.pathname) => {
    try {
        const segments = String(pathname || '/').toLowerCase().split('/').filter(Boolean);
        if (!segments.length || segments.length > (segments[0] === 'pages' ? 4 : 3) ||
            (segments[0] === 'pages' ? segments.length < 2 : FB_WRESTLING_NON_PAGE_ROOTS_V331.has(segments[0]))) return false;
        const path = segments.join('/');
        const now = Date.now();
        if (__fbWrestlingPageHeadingCacheV331.path === path &&
            now - __fbWrestlingPageHeadingCacheV331.at < 400)
            return __fbWrestlingPageHeadingCacheV331.matched;
        const heading = document.querySelector?.('[role="main"] h1, main h1');
        const matched = !!heading && !heading.closest?.('[role="feed"], [role="article"], [role="dialog"]') &&
            FB_WRESTLING_PAGE_NAME_V331.test(String(heading.textContent || '').slice(0, 180));
        __fbWrestlingPageHeadingCacheV331 = { path, at: now, matched };
        return matched;
    } catch (e) { return false; }
};

// v321: actual document-start navigation prehide for refresh and SPA hydration.
// F5 creates a fresh document even while staying on the same URL. The normal
// v37 CSS waits for account detection and for its style node to be injected;
// Facebook can paint these native shortcuts in that interval. Pre-hide ONLY
// the exact global Friends shortcut, and only on the home feed the left-nav
// Friends/Meta AI bookmarks, before React creates either control.
const FB_EARLY_NAV_STYLE_V321 = 'fb-early-nav-prehide-style-v321';
const FB_EARLY_NAV_ACCOUNT_IDS_V327 = new Set(['100005050653554', '1267550854']);
let __fbEarlyNavIdentityTimedOutV321 = false;
const syncFBEarlyNavPrehideV321 = (accountId = '') => {
    try {
        const html = document.documentElement;
        if (!html) return false;
        let style = document.getElementById(FB_EARLY_NAV_STYLE_V321);
        if (!style) {
            style = document.createElement('style');
            style.id = FB_EARLY_NAV_STYLE_V321;
            style.textContent = `
                /* Top navigation: the exact Friends shortcut, including its LI shell.
                   Never suppress other friends links in posts or profile headers. */
                html.fb-nav-early-prehide-v321 li:has(> span > div > a[role="link"][href="/friends/"][aria-label="Kaverit"]),
                html.fb-nav-early-prehide-v321 li:has(> span > div > a[role="link"][href="/friends/"][aria-label="Friends"]),
                html.fb-nav-early-prehide-v321 li:has(> span > div > a[role="link"][href="/friends/"]),
                /* Home feed only: captured left navigation bookmark rows. */
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div > div > div > a[href="https://www.facebook.com/friends/"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div a[aria-label="Friends"][href*="/friends"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div a[aria-label="Kaverit"][href*="/friends"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div > div > div > a[href^="https://www.meta.ai/"][href*="facebook_bookmarks"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div a[aria-label="Meta AI"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div a[href="https://www.meta.ai/"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div span[aria-label="Meta AI"]),
                /* v322: Meta AI may rehydrate a different link wrapper or temporarily
                   drop the bookmark query string. Keep the *bookmark LI* hidden,
                   never arbitrary Meta AI links inside posts/notifications. */
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(a[href*="meta.ai"][href*="facebook_bookmarks"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div > div > div > a[href^="https://www.meta.ai/"][target="_blank"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(> div > div > a[href^="https://www.meta.ai/"][target="_blank"]),
                /* v322: captured 36px Meta AI bookmark sprite before href hydration.
                   Require both its icon asset AND zero-offset frame; other native
                   shortcuts and all non-feed/profile/notification surfaces are safe. */
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(i[data-visualcompletion="css-img"][style*="GROEnPFit1s.webp"][style*="background-position:0 0"][style*="width:36px"][style*="height:36px"]),
                html.fb-nav-early-prehide-v321.fb-nav-early-home-v321 li.html-li:has(i[data-visualcompletion="css-img"][style*="GROEnPFit1s.webp"][style*="background-position: 0px 0px"][style*="width: 36px"][style*="height: 36px"]) {
                    display: none !important;
                    visibility: hidden !important;
                    opacity: 0 !important;
                    pointer-events: none !important;
                    content-visibility: hidden !important;
                    transition: none !important;
                    animation: none !important;
                }
            `;
            (document.head || html).appendChild(style);
        }
        const path = (location.pathname || '/').toLowerCase();
        const messenger = /^\/(?:messages|messenger)(?:\/|$)/.test(path);
        const home = path === '/' || path === '/home.php';
        const cookieId = String(document.cookie || '').match(/(?:^|;\s*)c_user=(\d+)/)?.[1] || '';
        const id = String(accountId || cookieId);
        // v326: the exact top-nav Friends LI also needs hiding on Messenger.
        // Messenger's old anchor-only rule hid the SVG but left a blank LI + tooltip.
        // Preserve both explicit accounts and the bounded unknown-identity fallback;
        // the home-only bookmark selectors still cannot affect Messenger.
        const hide = FB_EARLY_NAV_ACCOUNT_IDS_V327.has(id) ||
            (!id && !__fbEarlyNavIdentityTimedOutV321);
        html.classList.toggle('fb-nav-early-prehide-v321', hide);
        html.classList.toggle('fb-nav-early-home-v321', home && !messenger);
        return true;
    } catch (e) { return false; }
};
if (!syncFBEarlyNavPrehideV321()) {
    try {
        const fbNavRootObserverV321 = new MutationObserver((_, observer) => {
            if (syncFBEarlyNavPrehideV321()) observer.disconnect();
        });
        fbNavRootObserverV321.observe(document, { childList: true });
    } catch (e) {}
}
setTimeout(() => {
    try {
        // Account identity can arrive only in Facebook's hydrated bootstrap data.
        const id = typeof getEarlyLoggedInFacebookAccountFbid === 'function'
            ? getEarlyLoggedInFacebookAccountFbid() : '';
        if (!id) __fbEarlyNavIdentityTimedOutV321 = true;
        syncFBEarlyNavPrehideV321(id);
    } catch (e) {}
}, 3500);

// ===== v327: globally scoped, document-start sponsored/shopping-post prehide =====
// These are real feed-post containers, not generic article/menu/profile wrappers.
// A revealed/cached/approved post is still hidden as soon as Facebook adds the
// sponsored metadata or shopping CTA. React may retain the node; CSS collapses it.
const FB_GLOBAL_AD_PREHIDE_STYLE_V327 = 'fb-global-sponsored-shopping-prehide-v327';
const FB_GLOBAL_POST_SELECTOR_V327 = ':is(div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="feed"] div[aria-posinset], [role="feed"] > [role="article"])';
const FB_GLOBAL_AD_DISCLOSURE_CSS_V327 = [
    'a[href^="/ads/about/"]',
    'a[href*="facebook.com/ads/about/"]',
    'a[aria-label="Sponsoroitu" i]',
    'a[aria-label="Sponsored" i]',
    // Label-only recommendations are scoped to feed-post badges, not text/captions.
    'a[aria-label="Suositeltu" i]',
    'a[aria-label="Recommended" i]'
].join(', ');
const FB_GLOBAL_BUY_CTA_CSS_V327 = [
    '[data-ad-rendering-role^="cta-"] a[aria-label="Osta nyt" i]',
    '[data-ad-rendering-role^="cta-"] a[aria-label="Osta" i]',
    '[data-ad-rendering-role^="cta-"] a[aria-label="Buy now" i]',
    '[data-ad-rendering-role^="cta-"] a[aria-label="Buy" i]',
    '[data-ad-rendering-role^="cta-"] a[aria-label="Shop now" i]',
    '[data-ad-rendering-role^="cta-"] button[aria-label="Osta nyt" i]',
    '[data-ad-rendering-role^="cta-"] button[aria-label="Osta" i]',
    '[data-ad-rendering-role^="cta-"] button[aria-label="Buy now" i]',
    '[data-ad-rendering-role^="cta-"] button[aria-label="Buy" i]',
    '[data-ad-rendering-role^="cta-"] button[aria-label="Shop now" i]',
    'a[aria-label="Osta nyt" i]',
    'a[aria-label="Osta" i]',
    'a[aria-label="Buy now" i]',
    'a[aria-label="Buy" i]',
    'button[aria-label="Osta nyt" i]',
    'button[aria-label="Osta" i]',
    'button[aria-label="Buy now" i]',
    'button[aria-label="Buy" i]',
    'a[aria-label="Shop now" i]',
    'button[aria-label="Shop now" i]',
    '[role="button"][aria-label="Osta nyt" i]',
    '[role="button"][aria-label="Osta" i]',
    '[role="button"][aria-label="Buy now" i]',
    '[role="button"][aria-label="Buy" i]',
    '[role="button"][aria-label="Shop now" i]'
].join(', ');
const syncFBGlobalAdPrehideV327 = () => {
    try {
        const html = document.documentElement;
        if (!html) return false;
        if (document.getElementById(FB_GLOBAL_AD_PREHIDE_STYLE_V327)) return true;
        const style = document.createElement('style');
        style.id = FB_GLOBAL_AD_PREHIDE_STYLE_V327;
        style.textContent = `
            /* Both accounts, every real Facebook feed surface. No placeholder/flash. */
            ${FB_GLOBAL_POST_SELECTOR_V327}:has(:is(${FB_GLOBAL_AD_DISCLOSURE_CSS_V327})),
            ${FB_GLOBAL_POST_SELECTOR_V327}:has(:is(${FB_GLOBAL_BUY_CTA_CSS_V327})) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                content-visibility: hidden !important;
                transition: none !important;
                animation: none !important;
            }
        `;
        (document.head || html).appendChild(style);
        return true;
    } catch (e) { return false; }
};
if (!syncFBGlobalAdPrehideV327()) {
    try {
        const fbAdInitialStyleObserverV327 = new MutationObserver((_, observer) => {
            if (syncFBGlobalAdPrehideV327()) observer.disconnect();
        });
        fbAdInitialStyleObserverV327.observe(document, { childList: true });
    } catch (e) {}
}

// v313 diagnostic console entry: define this before the main startup routine.
// The audit remains read-only; initialization failures must not erase its entry point.
try {
    window.__FBCleanerPassiveCaptionAuditV313 = () => {
        try { return auditFBPassiveCaptionsV313(); }
        catch (e) { return { mode: 'READ-ONLY', error: 'audit-not-initialized' }; }
    };
} catch (e) {}

// ===== v332: keep mounted background feeds outside native modal immunity =====
const FB_MODAL_NATIVE_ROOT_V332 = '[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], [data-pagelet="MediaViewer_Sidebar"], [data-pagelet="TahoeRightRail"], [data-pagelet="MediaViewerPhoto"], [data-pagelet*="Notification" i]';
const FB_MODAL_FEED_UNIT_V332 = '[role="feed"] div[aria-posinset], [role="feed"] > [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]';
const FB_MODAL_OPEN_ROOT_V332 = '[role="dialog"]:not([aria-hidden="true"]):not([hidden]), [data-pagelet="MediaViewerPhoto"]:not([hidden]):not([aria-hidden="true"]), [data-pagelet="TahoeRightRail"]:not([hidden]):not([aria-hidden="true"]), [data-pagelet="MediaViewer_Sidebar"]:not([hidden]):not([aria-hidden="true"])';
const FB_MODAL_BACKGROUND_UNIT_V332 = `:is(${FB_MODAL_FEED_UNIT_V332}):not(:where(:is(${FB_MODAL_NATIVE_ROOT_V332}) *)):not(:has(:is(${FB_MODAL_NATIVE_ROOT_V332}):not([role="menu"]):not([role="tooltip"]):not([role="listbox"])))`;
const isFBMediaViewerPathV332 = () => /^\/(?:photo|photos)(?:\.php)?(?:\/|$)/i.test(location.pathname || '');
const isFBBackgroundFeedContentV332 = element => {
    try {
        if (!element?.closest || element.closest(FB_MODAL_NATIVE_ROOT_V332)) return false;
        return !!element.closest(`[role="feed"], ${FB_MODAL_FEED_UNIT_V332}`);
    } catch (e) { return false; }
};
const isFBLocalFeedCommentV332 = element => {
    try {
        if (!isFBBackgroundFeedContentV332(element)) return false;
        if (element.matches?.(`[role="feed"], ${FB_MODAL_FEED_UNIT_V332}`)) return false;
        const article = element.closest('[role="article"]');
        if (article?.parentElement?.closest('[role="article"]')) return true;
        return !!element.closest('[data-testid*="comment" i], [aria-label*="comment" i], [aria-label*="komment" i], [aria-label*="reply" i], [aria-label*="vastaa" i]');
    } catch (e) { return false; }
};
const isFBBackgroundFeedContainerV332 = element => {
    try {
        if (!element?.closest || element.closest(FB_MODAL_NATIVE_ROOT_V332)) return false;
        if (isFBBackgroundFeedContentV332(element)) return true;
        return !!element.querySelector?.(FB_MODAL_BACKGROUND_UNIT_V332);
    } catch (e) { return false; }
};
const syncFBModalMediaRouteV332 = () => {
    try { document.documentElement?.classList.toggle('fb-modal-media-route-v332', isFBMediaViewerPathV332()); }
    catch (e) {}
};

// ===== v311: immediate paint boundary for undecided feed posts =====
// Content-bearing cards are concealed from document-start until the canonical
// scanner approves or bans them. Unlike the experimental v103 gate, this adds
// NO post-height placeholder and NO requirement for a network full-caption match.
// Native Facebook skeletons without real post content retain their own paint.
const FB_EARLY_FEED_GATE_STYLE_V311 = 'fb-early-feed-gate-v311';
const syncFBEarlyFeedGateV311 = () => {
    try {
        const html = document.documentElement;
        if (!html) return false;
        const path = (location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
        const home = path === '/' || path === '/home.php';
        const paramsV331 = new URLSearchParams(location.search);
        const notificationOpenedPostV331 = paramsV331.has('notif_id') ||
            paramsV331.has('notif_t') || paramsV331.get('ref') === 'notif';
        const supported = !notificationOpenedPostV331 && (['/four3four', '/itsstillrealtousdammit',
            '/prowrestlingworld', '/weirdimagesworthseeing']
            .some(page => path === page || path.startsWith(page + '/')) ||
            isFBWrestlingPagePathV331(path) || isFBWrestlingPageHeadingV331(path));
        const postSurface = !notificationOpenedPostV331 &&
            !/^\/(?:messages|messenger|notifications|ilmoitukset|search)(?:\/|$)/.test(path);
        syncFBModalMediaRouteV332();
        html.classList.toggle('fb-early-home-feed-v311', home);
        html.classList.toggle('fb-early-supported-page-v311', supported);
        html.classList.toggle('fb-early-post-surface-v331', postSurface);
        // v327: protect the exact known PYMK profile module for BOTH accounts.
        // Dad's additional policy applies to profile-like routes only; it does not
        // enable the broad Haukkis-only cosmetics on Dad's account.
        const ownProfile = path === '/haukkis' || path === '/100005050653554' ||
            (path === '/profile.php' && new URLSearchParams(location.search).get('id') === '100005050653554');
        let accountId = '';
        try { accountId = String(document.cookie || '').match(/(?:^|;\s*)c_user=(\d+)/)?.[1] || ''; }
        catch (e) {}
        if (!accountId) {
            try { accountId = getEarlyLoggedInFacebookAccountFbid(); }
            catch (e) {}
        }
        const segment = path.split('/').filter(Boolean)[0] || '';
        const nonProfileRootV327 = new Set([
            'home.php', 'friends', 'groups', 'pages', 'marketplace', 'search',
            'messages', 'messenger', 'notifications', 'watch', 'video', 'videos',
            'reel', 'reels', 'stories', 'events', 'gaming', 'settings', 'help',
            'share', 'photo', 'photos', 'permalink.php', 'story.php', 'people'
        ]);
        const profileLikeV327 = (path === '/profile.php' &&
                /^\d{5,}$/.test(new URLSearchParams(location.search).get('id') || '')) ||
            (!!segment && !nonProfileRootV327.has(segment) && !segment.endsWith('.php') &&
                path.split('/').filter(Boolean).length <= 2);
        html.classList.toggle('fb-early-own-pymk-v318', ownProfile && accountId === '100005050653554');
        // Unknown identity is conservatively prehidden too: don't reveal a carousel
        // just because the account cookie/Relay identity arrives after the first paint.
        html.classList.toggle('fb-early-dad-profile-pymk-v327',
            profileLikeV327 && (!accountId || accountId === '1267550854'));
        if (document.getElementById(FB_EARLY_FEED_GATE_STYLE_V311)) return true;
        const style = document.createElement('style');
        style.id = FB_EARLY_FEED_GATE_STYLE_V311;
        style.textContent = `
            /* v318: Captured own-profile PYMK has an h2 heading, NOT an aria-label.
               Match its precise outer carousel shell, not generic profile classes. */
            html.fb-early-own-pymk-v318 [role="main"] div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo,
            html.fb-strict-element-hiding-v37 [role="main"] div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo,
            /* Dad: same verified whole-carousel shell, not generic profile posts. */
            html.fb-early-dad-profile-pymk-v327 [role="main"] div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo,
            html.fb-early-dad-profile-pymk-v327 [role="main"] [role="region"][aria-label="Ihmisiä, jotka saatat tuntea"],
            html.fb-early-dad-profile-pymk-v327 [role="main"] [role="region"][aria-label="People You May Know"],
            html.fb-early-dad-profile-pymk-v327 [role="main"] .fb-dad-profile-pymk-banned-v327 {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                content-visibility: hidden !important;
                animation: none !important;
                transition: none !important;
            }
            /* Hide the captured PYMK *feed carousel* before classification; JS then
               bans the whole FeedUnit and collapses its safe one-post slot. */
            html.fb-early-home-feed-v311 [role="feed"] div[data-pagelet^="FeedUnit_"]:has([role="region"][aria-label="Ihmisiä, jotka saatat tuntea"]),
            html.fb-early-home-feed-v311 [role="feed"] div[data-pagelet^="FeedUnit_"]:has([role="region"][aria-label="People You May Know"]) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
            /* v332: a modal is not a new policy for its retained background feed.
               Match only real feed units OUTSIDE native surfaces, even if React changes
               the URL or applies aria-hidden to the background. The ancestor opacity
               prevents a descendant's comment immunity from painting through the gate. */
            html:is(:has(:is(${FB_MODAL_OPEN_ROOT_V332})), .fb-modal-media-route-v332):not(.fb-messenger-native-v54) ${FB_MODAL_BACKGROUND_UNIT_V332}:not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-trusted-profile-post-v50):not(.fb-post-banned):not(.fb-element-banned):not(:has(.fb-post-approved, .fb-feed-unit-approved)):is(:not(:has([data-visualcompletion="loading-state"])), :has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"])) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                animation: none !important;
                transition: none !important;
            }
            /* Terminal bans remain stronger than native reveal CSS. Scope to posts,
               not comment rows, and do not make a recycled DOM node permanently banned. */
            :is(html, #fb-modal-background-priority-v332) ${FB_MODAL_BACKGROUND_UNIT_V332}:is(.fb-post-banned, .fb-element-banned, .fb-feed-slot-banned-v49) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                content-visibility: hidden !important;
            }
            /* Only feed post units, never header, search, comments, dialogs or chat. */
            html.fb-early-home-feed-v311 :is([role="feed"] div[aria-posinset], [role="feed"] > [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]):not(:has(.fb-post-approved, .fb-feed-unit-approved)):is(:not(:has([data-visualcompletion="loading-state"])), :has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"])),
            html.fb-early-supported-page-v311 :is([role="feed"] div[aria-posinset], [role="feed"] > [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]):not(:has(.fb-post-approved, .fb-feed-unit-approved)):is(:not(:has([data-visualcompletion="loading-state"])), :has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"])),
            /* All genuine Facebook post feeds receive the same document-start paint gate.
               No navigation, Messenger, comment dialogs or React loading skeletons. */
            html.fb-early-post-surface-v331:not(.fb-trusted-profile-timeline-v50) :is([role="feed"] div[aria-posinset], [role="feed"] > [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]):not(:has(.fb-post-approved, .fb-feed-unit-approved)):has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]),
            /* v317: link-preview-only Page articles may have no story_message. Gate them too. */
            html.fb-early-supported-page-v311 [role="main"] [role="article"]:not(:where([role="article"] [role="article"], [role="dialog"] [role="article"], [data-pagelet*="Comment" i] [role="article"], [data-pagelet*="Notification" i] [role="article"])):has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"], [data-ad-rendering-role="profile_name"], a[href] img, [role="link"] img, video, [data-ad-rendering-role*="attachment" i]):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]):not(:has(.fb-post-approved, .fb-feed-unit-approved)),
            html.fb-early-post-surface-v331:not(.fb-trusted-profile-timeline-v50) [role="main"] [role="article"]:not(:where([role="article"] [role="article"], [role="dialog"] [role="article"], [data-pagelet*="Comment" i] [role="article"], [data-pagelet*="Notification" i] [role="article"])):has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]):not(:has(.fb-post-approved, .fb-feed-unit-approved)) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }
        `;
        (document.head || html).appendChild(style);
        return true;
    } catch (e) { return false; }
};
if (!syncFBEarlyFeedGateV311()) {
    try {
        const initialGateObserverV311 = new MutationObserver((_, observer) => {
            if (syncFBEarlyFeedGateV311()) observer.disconnect();
        });
        initialGateObserverV311.observe(document, { childList: true });
    } catch (e) {}
}

// ============================================================
// BRAVEFOX FACEBOOK.JS NAVIGATION INDEX (v67)
// Search these exact labels to jump around this single-file build:
//   [LIFECYCLE]        timers, observers, cleanup, throttling
//   [NATIVE-SURFACES]  notifications, comments, dialogs, Stories
//   [PROFILE-POLICY]   own/Dad/trusted/isolated profile decisions
//   [ZERO-GLIMPSE]     friends cards, likes rows, profile screening
//   [POST-SCANNER]     one-shot feed hydration and post decisions
//   [SEARCH]           Facebook search result filtering
//   [COSMETICS]        recommendations, Meta AI, Reels, sidebars
//   [SPA-RUNTIME]      history hooks, MutationObserver, scheduler
// ============================================================

// === CHROME DEV CONSOLE LOGGING ===
const DEBUG = false;
function devLog(message) {
    if (DEBUG) console.log('[FACEBOOK.JS]', message);
}

// ===== v37: shared-PC account scope =====
// Safety filtering stays global. Broader suggestion/cosmetic removal belongs to
// Haukkis' account and explicitly supported high-risk pages/profiles; Dad's
// home feed has no separate Liity/Seuraa/Tykkää CTA rule or toggle.
const FB_STRICT_ELEMENT_ACCOUNT_IDS = new Set(['100005050653554']);
const FB_SPECIFIC_URL_SURFACES = [
    'https://www.facebook.com/four3four',
    'https://www.facebook.com/ItsStillRealToUsDammit',
    'https://www.facebook.com/prowrestlingworld',
    'https://www.facebook.com/weirdimagesworthseeing'
];
const FB_SPECIFIC_PROFILE_IDS = new Set(['100000639309471', '1150630468']);
let __fbElementHidingAccountEnabled = false;

// v43: account identity is stable for the life of the page. Cookie lookup stays cheap,
// while the expensive HTML fallback is cached and rate-limited instead of serializing
// 160-250 KB of the document from every scanner.
let __fbCachedLoggedInAccountFbid = '';
let __fbNextAccountHtmlProbeAt = 0;

const getCachedLoggedInFacebookAccountFbid = (htmlLimit = 180000) => {
    try {
        const cookieMatch = String(document.cookie || '').match(/(?:^|;\s*)c_user=(\d+)/);
        if (cookieMatch && cookieMatch[1]) {
            __fbCachedLoggedInAccountFbid = cookieMatch[1];
            return cookieMatch[1];
        }
    } catch (e) {}

    if (__fbCachedLoggedInAccountFbid) return __fbCachedLoggedInAccountFbid;

    const now = Date.now();
    if (now < __fbNextAccountHtmlProbeAt) return '';

    try {
        const html = document.documentElement
            ? String(document.documentElement.innerHTML || '').slice(0, htmlLimit)
            : '';
        // v61: document-start can run before Facebook has emitted ACCOUNT_ID/USER_ID.
        // Do not turn that empty early probe into an 8-second blind spot; retry quickly
        // until there is enough hydrated markup to justify the normal cooldown.
        __fbNextAccountHtmlProbeAt = now + (html.length < 12000 ? 180 : 8000);
        const patterns = [
            /["']ACCOUNT_ID["']\s*[:=]\s*["'](\d+)["']/i,
            /["']USER_ID["']\s*[:=]\s*["'](\d+)["']/i,
            /["']actorID["']\s*[:=]\s*["'](\d+)["']/i,
            /["']userID["']\s*[:=]\s*["'](\d+)["']/i,
            /["']viewerID["']\s*[:=]\s*["'](\d+)["']/i
        ];
        for (let i = 0; i < patterns.length; i++) {
            const match = html.match(patterns[i]);
            if (match && match[1]) {
                __fbCachedLoggedInAccountFbid = match[1];
                return match[1];
            }
        }
    } catch (e) {
        __fbNextAccountHtmlProbeAt = now + 350;
    }
    return '';
};

const getEarlyLoggedInFacebookAccountFbid = () =>
    getCachedLoggedInFacebookAccountFbid(160000);

// ===== v82: Facebook-native skeleton handoff outside React-owned FeedUnits =====
// Preserve a detached visual copy ONLY of Facebook's genuine loading markup. Keeping
// it in an independent, pointer-free overlay lets it survive React replacing a post node.
// The overlay does not approve content, change filter decisions, or reserve feed layout.
const __fbNativeSkeletonSnapshotByPostV81 = new WeakMap();
const __fbNativeSkeletonSnapshotsV82 = new Set();
const __fbNativeSkeletonTraceV82 = [];
const FB_NATIVE_SKELETON_COPY_CLASS_V81 = 'fb-native-skeleton-copy-v81';
const FB_NATIVE_SKELETON_OWNER_CLASS_V81 = 'fb-native-skeleton-copy-owner-v81';
const FB_NATIVE_SKELETON_MAX_AGE_V82 = 20000;
let __fbNativeSkeletonSyncQueuedV82 = false;
let __fbNativeSkeletonSweepTimerV82 = 0;
let __fbNativeSkeletonSequenceV82 = 0;

// v86: A genuine Facebook skeleton can become unpainted via a class/style change
// without any childList mutation. Observe only the small set of captured skeletons
// and their paint-relevant ancestors; never watch attributes across the whole feed.
let __fbNativeSkeletonPaintObserverV86 = null;
function refreshFBNativeSkeletonPaintWatchV86() {
    try {
        if (!__fbNativeSkeletonPaintObserverV86) {
            __fbNativeSkeletonPaintObserverV86 = new MutationObserver(() => {
                if (__fbNativeSkeletonSnapshotsV82.size) queueFBNativeSkeletonReconcileV82();
            });
        }
        __fbNativeSkeletonPaintObserverV86.disconnect();
        const observed = new Set();
        for (const entry of __fbNativeSkeletonSnapshotsV82) {
            if (!entry.post?.isConnected) continue;
            let node = entry.post.querySelector?.('[data-visualcompletion="loading-state"]') || entry.post;
            for (let depth = 0; node && depth < 14; depth++, node = node.parentElement) {
                if (observed.has(node)) continue;
                observed.add(node);
                __fbNativeSkeletonPaintObserverV86.observe(node, {
                    attributes: true,
                    attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
                });
            }
        }
    } catch (e) {}
}

function traceFBNativeSkeletonV82(event, entry = null, extra = '', detail = null) {
    try {
        if (!isFBHomeFeedSurface() && event !== 'route-clear') return;
        __fbNativeSkeletonTraceV82.push({
            at: Math.round(performance.now()),
            event,
            slot: entry?.id || 0,
            connected: !!entry?.post?.isConnected,
            shown: !!entry?.mounted?.isConnected,
            extra: String(extra).slice(0, 100),
            ...(detail ? { detail } : {})
        });
        if (__fbNativeSkeletonTraceV82.length > 220) __fbNativeSkeletonTraceV82.shift();
        let holder = document.getElementById('fb-native-skeleton-trace-v82');
        if (!holder && document.head) {
            holder = document.createElement('script');
            holder.type = 'application/json';
            holder.id = 'fb-native-skeleton-trace-v82';
            document.head.appendChild(holder);
        }
        if (holder) holder.textContent = JSON.stringify(__fbNativeSkeletonTraceV82);
    } catch (e) {}
}

function ensureFBFeedNativeSkeletonHandoffStyleV81() {
    try {
        if (document.getElementById('fb-native-skeleton-handoff-style-v81')) return;
        const style = document.createElement('style');
        style.id = 'fb-native-skeleton-handoff-style-v81';
        style.textContent = `
            #fb-native-skeleton-portal-v82 {
                position: fixed !important;
                inset: 0 !important;
                z-index: 110 !important;
                pointer-events: none !important;
                overflow: visible !important;
                width: 0 !important;
                height: 0 !important;
                visibility: visible !important;
                opacity: 1 !important;
            }
            #fb-native-skeleton-portal-v82 .${FB_NATIVE_SKELETON_COPY_CLASS_V81} {
                position: fixed !important;
                box-sizing: border-box !important;
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                overflow: hidden !important;
                pointer-events: none !important;
                user-select: none !important;
                contain: paint !important;
                z-index: 1 !important;
            }
            #fb-native-skeleton-portal-v82 .${FB_NATIVE_SKELETON_COPY_CLASS_V81},
            #fb-native-skeleton-portal-v82 .${FB_NATIVE_SKELETON_COPY_CLASS_V81} * {
                pointer-events: none !important;
                user-select: none !important;
            }
        `;
        (document.head || document.documentElement || document.body)?.appendChild(style);
    } catch (e) {}
}

function getFBNativeSkeletonPortalV82() {
    try {
        if (!document.body) return null;
        let portal = document.getElementById('fb-native-skeleton-portal-v82');
        if (!portal) {
            portal = document.createElement('div');
            portal.id = 'fb-native-skeleton-portal-v82';
            portal.setAttribute('aria-hidden', 'true');
            portal.setAttribute('inert', '');
            document.body.appendChild(portal);
        }
        return portal;
    } catch (e) { return null; }
}

function getFBNativeSkeletonRectV82(post) {
    try {
        const r = post?.getBoundingClientRect?.();
        if (!r || r.width < 180 || r.height < 85 || r.height > 1500 ||
            r.width > Math.max(850, window.innerWidth * 0.8) ||
            r.bottom < -300 || r.top > window.innerHeight + 550) return null;
        return { x: r.left, y: r.top, w: r.width, h: r.height, scrollY: window.scrollY };
    } catch (e) { return null; }
}

function findFBNativeSkeletonEntryV82(post) {
    try { return post ? __fbNativeSkeletonSnapshotByPostV81.get(post) : null; }
    catch (e) { return null; }
}

function forgetFBNativeSkeletonSnapshotV81(post, reason = 'finished') {
    try {
        const entry = findFBNativeSkeletonEntryV82(post);
        if (!entry) return;
        traceFBNativeSkeletonV82(reason, entry);
        try { entry.mounted?.remove(); } catch (e) {}
        entry.mounted = null;
        entry.template = null;
        __fbNativeSkeletonSnapshotsV82.delete(entry);
        __fbNativeSkeletonSnapshotByPostV81.delete(post);
        refreshFBNativeSkeletonPaintWatchV86();
        if (!__fbNativeSkeletonSnapshotsV82.size && __fbNativeSkeletonSweepTimerV82) {
            clearInterval(__fbNativeSkeletonSweepTimerV82);
            __fbNativeSkeletonSweepTimerV82 = 0;
        }
    } catch (e) {}
}

function clearFBNativeSkeletonSnapshotsV82(reason = 'route-clear') {
    try {
        for (const entry of Array.from(__fbNativeSkeletonSnapshotsV82)) {
            forgetFBNativeSkeletonSnapshotV81(entry.post, reason);
        }
        document.getElementById('fb-native-skeleton-portal-v82')?.remove();
    } catch (e) {}
}

function captureFBNativeSkeletonSnapshotV81(post) {
    try {
        if (!post?.isConnected || !isFBHomeFeedSurface() || isFBNoPostScanUrl() ||
            isFBInsideEmbeddedChatSurfaceV56(post) || isFBCommentSurfaceElement(post) ||
            isNotificationPanelElement(post) || post.classList?.contains('fb-post-approved') ||
            post.classList?.contains('fb-post-banned')) return;
        // Only genuine Facebook skeletons, never posts with real content or progress-only widgets.
        if (!isFBNativeHydrationOnlyPost(post, false) ||
            !post.querySelector?.('[data-visualcompletion="loading-state"]') ||
            post.querySelector(FB_STABLE_POST_CONTENT_SELECTOR_V52) ||
            (post.querySelectorAll?.('*').length || 0) > 240) return;
        if (findFBNativeSkeletonEntryV82(post)) return;
        if (__fbNativeSkeletonSnapshotsV82.size >= 8) return;
        const rect = getFBNativeSkeletonRectV82(post);
        if (!rect) return;
        const template = post.cloneNode(true);
        for (const node of [template, ...template.querySelectorAll('*')]) {
            if (node.nodeType !== 1) continue;
            node.removeAttribute('id');
            for (const attr of ['data-pagelet', 'aria-posinset',
                'data-fbid', 'data-profileid', 'data-profile-id', 'data-userid',
                'data-ownerid', 'data-pageid', 'data-page-id', 'data-hovercard',
                'data-store', 'data-ft', 'data-fb-v25-scan-complete',
                'data-fb-v46-approved-key', 'data-fb-v67-terminal-key', 'href',
                'tabindex', 'onclick', 'onmousedown']) node.removeAttribute(attr);
            if (['SCRIPT', 'IFRAME', 'STYLE', 'LINK', 'VIDEO', 'AUDIO', 'INPUT',
                'TEXTAREA', 'BUTTON', 'FORM'].includes(node.tagName)) { node.remove(); continue; }
            if (['article', 'feed', 'progressbar'].includes(node.getAttribute('role'))) node.removeAttribute('role');
            if (node.classList) node.classList.remove('fb-post-screening-v47',
                'fb-post-resume-screening-v60', 'fb-feed-unit-approved', 'fb-post-approved',
                'fb-post-scanning', 'fb-native-skeleton-visible-v65',
                FB_NATIVE_SKELETON_OWNER_CLASS_V81, FB_NATIVE_SKELETON_COPY_CLASS_V81);
        }
        const entry = {
            id: ++__fbNativeSkeletonSequenceV82, post, template, mounted: null, rect,
            createdAt: performance.now(), pageHref: window.location.href,
            feed: post.closest?.('[role="feed"]') || null,
            pos: post.getAttribute?.('aria-posinset') || '',
            detachedAt: 0
        };
        __fbNativeSkeletonSnapshotByPostV81.set(post, entry);
        __fbNativeSkeletonSnapshotsV82.add(entry);
        refreshFBNativeSkeletonPaintWatchV86();
        traceFBNativeSkeletonV82('captured', entry, '', {
            x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h),
            pos: entry.pos, nativePaint: getFBFeedVisualPaintV84(post.querySelector('[data-visualcompletion="loading-state"]'))
        });
        queueFBNativeSkeletonReconcileV82();
    } catch (e) {}
}

function positionFBNativeSkeletonSnapshotV82(entry) {
    try {
        if (!entry?.mounted?.isConnected) return;
        const rect = entry.post.isConnected ? getFBNativeSkeletonRectV82(entry.post) : null;
        if (rect) entry.rect = rect;
        const last = entry.rect;
        if (!last) return;
        const y = rect ? rect.y : last.y - (window.scrollY - last.scrollY);
        entry.mounted.style.left = `${last.x}px`;
        entry.mounted.style.top = `${y}px`;
        entry.mounted.style.width = `${last.w}px`;
        entry.mounted.style.height = `${last.h}px`;
        entry.mounted.style.display = y > window.innerHeight + 120 || y + last.h < -120 ? 'none' : 'block';
    } catch (e) {}
}

function showFBNativeSkeletonSnapshotWhilePendingV81(post) {
    try {
        const entry = findFBNativeSkeletonEntryV82(post);
        if (!entry?.template) return;
        if (post.classList?.contains('fb-post-approved') ||
            post.classList?.contains('fb-post-banned') ||
            post.getAttribute?.('data-fb-v25-scan-complete') === '1') {
            forgetFBNativeSkeletonSnapshotV81(post, 'terminal');
            return;
        }
        if (entry.mounted?.isConnected) return;
        const portal = getFBNativeSkeletonPortalV82();
        if (!portal) return;
        const visual = document.createElement('div');
        visual.className = FB_NATIVE_SKELETON_COPY_CLASS_V81;
        visual.setAttribute('aria-hidden', 'true');
        visual.appendChild(entry.template.cloneNode(true));
        entry.mounted = visual;
        portal.appendChild(visual);
        positionFBNativeSkeletonSnapshotV82(entry);
        traceFBNativeSkeletonV82('retained-native', entry);
        queueFBNativeSkeletonReconcileV82();
    } catch (e) {}
}

function reconcileFBNativeSkeletonSnapshotsV82() {
    try {
        if (!__fbNativeSkeletonSnapshotsV82.size) return;
        if (!isFBHomeFeedSurface() || document.hidden) {
            clearFBNativeSkeletonSnapshotsV82('route-clear');
            return;
        }
        const now = performance.now();
        // Only a small, bounded set of visible feed units is considered for replacement.
        const units = Array.from(document.querySelectorAll(
            '[role="feed"] div[aria-posinset], [role="feed"] div[data-pagelet^="FeedUnit_"], [role="feed"] > [role="article"]'
        )).slice(0, 80);
        for (const entry of Array.from(__fbNativeSkeletonSnapshotsV82)) {
            if (window.location.href !== entry.pageHref || now - entry.createdAt > FB_NATIVE_SKELETON_MAX_AGE_V82) {
                forgetFBNativeSkeletonSnapshotV81(entry.post, 'expired-or-route');
                continue;
            }
            if (entry.post.isConnected) {
                if (entry.post.classList.contains('fb-post-approved') ||
                    entry.post.classList.contains('fb-post-banned') ||
                    entry.post.getAttribute('data-fb-v25-scan-complete') === '1') {
                    forgetFBNativeSkeletonSnapshotV81(entry.post, 'finished');
                    continue;
                }
                // A native loading card is still visible: never cover it with the copy.
                const nativePresent = entry.post.querySelector('[data-visualcompletion="loading-state"]') &&
                    isFBNativeHydrationOnlyPost(entry.post, false);
                if (nativePresent && entry.post.classList.contains('fb-native-skeleton-visible-v65')) {
                    // v86: a mounted marker does NOT guarantee a visible skeleton. Its own
                    // style, or a parent gate, can hide it while the feed still reserves space.
                    const native = entry.post.querySelector('[data-visualcompletion="loading-state"]');
                    const paint = getFBFeedVisualPaintV84(native);
                    if (!paint.painted && entry.lastNativeHiddenReason !== paint.why) {
                        entry.lastNativeHiddenReason = paint.why;
                        traceFBNativeSkeletonV82('native-mounted-but-unpainted-v84', entry, '', { paint });
                    }
                    if (!paint.painted && paint.why !== 'outside-viewport-or-zero-size') {
                        // The original is visually absent, but its markup is still loading-only.
                        // Show the *captured Facebook markup* above the invisible original.
                        if (!entry.mounted) showFBNativeSkeletonSnapshotWhilePendingV81(entry.post);
                    } else {
                        entry.mounted?.remove();
                        entry.mounted = null;
                    }
                } else {
                    // The marker can disappear before the full post scanner runs. This
                    // handoff must protect the newly hydrated content at that boundary.
                    if (entry.post.classList.contains('fb-native-skeleton-visible-v65')) {
                        entry.post.classList.remove('fb-native-skeleton-visible-v65');
                        applyFBPostScreeningClassV60(entry.post, true);
                    }
                    if (!entry.mounted) showFBNativeSkeletonSnapshotWhilePendingV81(entry.post);
                }
            } else {
                if (!entry.detachedAt) {
                    entry.detachedAt = now;
                    traceFBNativeSkeletonV82('react-detached', entry);
                }
                if (!entry.mounted) showFBNativeSkeletonSnapshotWhilePendingV81(entry.post);
                // Match only a fresh post occupying the removed card's physical location.
                // Never borrow approval from a distant neighboring post.
                let replacement = null;
                let bestDistance = Infinity;
                for (const candidate of units) {
                    if (!candidate.isConnected || candidate === entry.post ||
                        !candidate.closest?.('[role="feed"]')) continue;
                    if (entry.feed?.isConnected && candidate.closest('[role="feed"]') !== entry.feed) continue;
                    const r = candidate.getBoundingClientRect();
                    const expectedY = entry.rect.y - (window.scrollY - entry.rect.scrollY);
                    const distance = Math.abs(r.top - expectedY);
                    if (distance > 110 || Math.abs(r.width - entry.rect.w) > 75 || r.height < 50) continue;
                    const candidatePos = candidate.getAttribute('aria-posinset') || '';
                    if (entry.pos && candidatePos && entry.pos !== candidatePos) continue;
                    if (distance < bestDistance) { replacement = candidate; bestDistance = distance; }
                }
                if (replacement) {
                    __fbNativeSkeletonSnapshotByPostV81.delete(entry.post);
                    entry.post = replacement;
                    __fbNativeSkeletonSnapshotByPostV81.set(replacement, entry);
                    refreshFBNativeSkeletonPaintWatchV86();
                    traceFBNativeSkeletonV82('react-replacement', entry);
                    if (replacement.classList.contains('fb-post-approved') ||
                        replacement.classList.contains('fb-post-banned') ||
                        replacement.getAttribute('data-fb-v25-scan-complete') === '1') {
                        forgetFBNativeSkeletonSnapshotV81(replacement, 'replacement-decided');
                        continue;
                    }
                }
            }
            positionFBNativeSkeletonSnapshotV82(entry);
        }
    } catch (e) {}
}

function queueFBNativeSkeletonReconcileV82() {
    try {
        if (__fbNativeSkeletonSyncQueuedV82 || !__fbNativeSkeletonSnapshotsV82.size) return;
        __fbNativeSkeletonSyncQueuedV82 = true;
        requestAnimationFrame(() => {
            __fbNativeSkeletonSyncQueuedV82 = false;
            reconcileFBNativeSkeletonSnapshotsV82();
        });
        if (!__fbNativeSkeletonSweepTimerV82) {
            __fbNativeSkeletonSweepTimerV82 = setInterval(() => {
                if (__fbNativeSkeletonSnapshotsV82.size) reconcileFBNativeSkeletonSnapshotsV82();
                else {
                    clearInterval(__fbNativeSkeletonSweepTimerV82);
                    __fbNativeSkeletonSweepTimerV82 = 0;
                }
            }, 400);
        }
    } catch (e) {}
}

ensureFBFeedNativeSkeletonHandoffStyleV81();
window.addEventListener('scroll', queueFBNativeSkeletonReconcileV82, { passive: true });
window.addEventListener('resize', queueFBNativeSkeletonReconcileV82, { passive: true });


// ===== v84: bounded home-feed visual/slot diagnostics (read-only) =====
// Capture visible geometry, CSS blocking ancestors, native-loader paint state,
// React slot replacement and blank gaps. No post text, URLs, React DOM rewrites,
// additional approvals, or changes to filtering/portal decisions.
const __fbFeedVisualSlotIdsV84 = new WeakMap();
const __fbFeedVisualLastStateV84 = new Map();
let __fbFeedVisualNextSlotIdV84 = 0;
let __fbFeedVisualSampleTimerV84 = 0;
let __fbFeedVisualStartedAtV84 = 0;
let __fbFeedVisualLastSummaryAtV84 = 0;
let __fbFeedVisualLastGapKeyV84 = '';
let __fbFeedVisualSampleCountV84 = 0;
const FB_FEED_VISUAL_SLOT_QUERY_V84 = '[role="feed"] div[aria-posinset], [role="feed"] div[data-pagelet^="FeedUnit_"], [role="feed"] > [role="article"]';

function getFBFeedVisualSlotIdV84(element) {
    try {
        if (!element) return 0;
        let id = __fbFeedVisualSlotIdsV84.get(element);
        if (!id) {
            id = ++__fbFeedVisualNextSlotIdV84;
            __fbFeedVisualSlotIdsV84.set(element, id);
        }
        return id;
    } catch (e) { return 0; }
}

function getFBFeedVisualPaintV84(element) {
    try {
        if (!element || !element.isConnected) return { painted: false, why: 'detached' };
        const r = element.getBoundingClientRect();
        let node = element;
        let blocker = '';
        let depth = 0;
        for (; node && depth < 14; node = node.parentElement, depth++) {
            const cs = getComputedStyle(node);
            const hidden = cs.display === 'none' ? 'display-none' :
                cs.visibility === 'hidden' || cs.visibility === 'collapse' ? 'visibility-hidden' :
                Number(cs.opacity) <= 0.01 ? 'opacity-zero' :
                cs.contentVisibility === 'hidden' ? 'content-visibility-hidden' : '';
            if (hidden) {
                blocker = `${depth}:${node.tagName.toLowerCase()}${node.getAttribute?.('data-pagelet') ? '[pagelet]' : ''}:${hidden}`;
                break;
            }
        }
        const onscreen = r.width > 2 && r.height > 2 && r.bottom > 0 &&
            r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
        return {
            painted: !blocker && onscreen,
            why: blocker || (!onscreen ? 'outside-viewport-or-zero-size' : 'paint-eligible'),
            x: Math.round(r.left), y: Math.round(r.top),
            w: Math.round(r.width), h: Math.round(r.height)
        };
    } catch (e) { return { painted: false, why: 'paint-check-error' }; }
}

function getFBFeedVisualSlotStateV84(slot) {
    try {
        const loadingMarker = slot.querySelector?.('[data-visualcompletion="loading-state"]');
        const owner = loadingMarker ? (getFBFeedUnitWrapper(loadingMarker) || slot) : slot;
        const nativePaint = loadingMarker ? getFBFeedVisualPaintV84(loadingMarker) : null;
        const shellPaint = getFBFeedVisualPaintV84(slot);
        const matchedEntry = findFBNativeSkeletonEntryV82(owner) || findFBNativeSkeletonEntryV82(slot);
        const approved = slot.matches?.('.fb-post-approved, .fb-feed-unit-approved') ||
            slot.getAttribute?.('data-fb-v25-scan-complete') === '1' && !slot.matches?.('.fb-post-banned, .fb-element-banned');
        const banned = !!slot.matches?.('.fb-post-banned, .fb-element-banned, .fb-feed-slot-banned-v49');
        const marked = owner?.classList?.contains('fb-native-skeleton-visible-v65') || false;
        const stable = !!slot.querySelector?.('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"], a[href*="/posts/"], video');
        const pending = !!slot.matches?.('.fb-post-screening-v47, .fb-post-resume-screening-v60') ||
            !!slot.querySelector?.('.fb-post-screening-v47, .fb-post-resume-screening-v60');
        const heldCopy = !!matchedEntry?.mounted?.isConnected;
        const copyPaint = heldCopy ? getFBFeedVisualPaintV84(matchedEntry.mounted) : null;
        const state = banned ? 'banned' : approved ? 'approved' :
            loadingMarker && nativePaint?.painted ? 'native-loading-visible' :
            heldCopy && copyPaint?.painted ? 'copy-visible' :
            loadingMarker ? 'native-present-not-visible' :
            pending ? 'pending-no-native' : 'undecided-no-native';
        const reason = loadingMarker && !nativePaint?.painted ? nativePaint?.why :
            matchedEntry && !heldCopy ? 'captured-but-copy-not-mounted' :
            !matchedEntry && loadingMarker ? 'native-never-captured' :
            !matchedEntry && pending ? 'pending-without-snapshot' :
            heldCopy && !copyPaint?.painted ? copyPaint?.why :
            shellPaint.why;
        return {
            id: getFBFeedVisualSlotIdV84(slot), state, reason,
            native: !!loadingMarker, nativeMarked: marked, nativePaint,
            pending, approved: !!approved, banned, stable,
            captureId: matchedEntry?.id || 0, copyMounted: heldCopy, copyPaint,
            shellPaint, pos: slot.getAttribute?.('aria-posinset') || '',
            pagelet: !!slot.getAttribute?.('data-pagelet')
        };
    } catch (e) { return null; }
}

function getFBFeedVisualSlotSnapshotV84() {
    try {
        const chosen = new Set();
        const slots = [];
        const markers = document.querySelectorAll('[role="feed"] [data-visualcompletion="loading-state"]');
        // Include actual native skeleton owners first even if Facebook didn't add an aria-posinset.
        for (let i = 0; i < markers.length && chosen.size < 10; i++) {
            const owner = getFBFeedUnitWrapper(markers[i]);
            if (owner?.isConnected) chosen.add(owner);
        }
        const candidates = document.querySelectorAll(FB_FEED_VISUAL_SLOT_QUERY_V84);
        for (let i = 0; i < candidates.length && chosen.size < 20; i++) {
            const el = getFBFeedUnitWrapper(candidates[i]) || candidates[i];
            if (!el?.isConnected || chosen.has(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 150 || r.height < 30 || r.bottom < -150 || r.top > window.innerHeight + 300) continue;
            chosen.add(el);
        }
        for (const el of chosen) {
            if (slots.length >= 12) break;
            const state = getFBFeedVisualSlotStateV84(el);
            if (state && state.shellPaint?.w >= 150) slots.push(state);
        }
        slots.sort((a,b) => (a.shellPaint?.y ?? 0) - (b.shellPaint?.y ?? 0));
        return slots;
    } catch (e) { return []; }
}

function sampleFBFeedVisualSlotsV84() {
    try {
        if (!isFBHomeFeedSurface() || isFBMessengerPath() || document.hidden) return;
        __fbFeedVisualSampleCountV84++;
        const states = getFBFeedVisualSlotSnapshotV84();
        const active = new Set();
        const visible = states.filter(s => s.shellPaint.y + s.shellPaint.h >= 0 &&
            s.shellPaint.y <= window.innerHeight);
        for (const state of states) {
            active.add(state.id);
            const signature = [state.state, state.reason, state.nativeMarked, state.captureId,
                state.copyMounted, state.shellPaint?.why].join('|');
            const last = __fbFeedVisualLastStateV84.get(state.id);
            if (signature !== last) {
                __fbFeedVisualLastStateV84.set(state.id, signature);
                traceFBNativeSkeletonV82('slot-state-v84', null, '', state);
            }
        }
        for (const [id] of __fbFeedVisualLastStateV84) {
            if (active.has(id)) continue;
            __fbFeedVisualLastStateV84.delete(id);
            traceFBNativeSkeletonV82('slot-left-sample-v84', null, '', { id });
        }
        const gaps = [];
        // The first missing card often manifests as white space above the first FeedUnit.
        const feed = document.querySelector('[role="feed"]');
        if (feed && visible.length) {
            const fr = feed.getBoundingClientRect();
            const px = Math.round(visible[0].shellPaint.y - fr.top);
            if (px >= 125 && px < 1400 && fr.width >= 150) {
                gaps.push({ after: 'feed-start', before: visible[0].id, px, y: Math.round(fr.top) });
            }
        }
        for (let i = 0; i < visible.length - 1; i++) {
            const a = visible[i], b = visible[i+1];
            const px = Math.round(b.shellPaint.y - (a.shellPaint.y + a.shellPaint.h));
            if (px >= 125 && px < 1400) gaps.push({ after: a.id, before: b.id, px,
                y: Math.round(a.shellPaint.y + a.shellPaint.h) });
        }
        // Which kind of DOM container occupies a blank space? Never log its text or links.
        for (const gap of gaps) {
            const midpoint = gap.y + gap.px / 2;
            const hit = midpoint >= 0 && midpoint < window.innerHeight
                ? document.elementFromPoint(Math.min(window.innerWidth - 1, Math.max(0, (visible[0]?.shellPaint.x || 0) + 80)), midpoint)
                : null;
            gap.hit = hit ? {
                tag: hit.tagName.toLowerCase(), role: hit.getAttribute('role') || '',
                pagelet: !!hit.closest?.('[data-pagelet]'),
                positioned: !!hit.closest?.('[aria-posinset]')
            } : null;
        }
        const gapKey = JSON.stringify(gaps.map(g => [g.after,g.before,Math.round(g.px / 50)]));
        if (gapKey !== __fbFeedVisualLastGapKeyV84) {
            __fbFeedVisualLastGapKeyV84 = gapKey;
            if (gaps.length) traceFBNativeSkeletonV82('visual-gap-v84', null, '', { gaps });
        }
        const now = performance.now();
        if (now - __fbFeedVisualLastSummaryAtV84 >= 2500 || __fbFeedVisualSampleCountV84 === 1) {
            __fbFeedVisualLastSummaryAtV84 = now;
            traceFBNativeSkeletonV82('feed-summary-v84', null, '', {
                sampled: states.length, visible: visible.length,
                native: states.filter(s=>s.native).length,
                pendingNoNative: states.filter(s=>s.state==='pending-no-native').length,
                blanks: states.filter(s=>s.state==='pending-no-native' || s.state==='native-present-not-visible').map(s=>s.id),
                gaps, retained: Array.from(__fbNativeSkeletonSnapshotsV82).map(e => ({
                    id:e.id, connected:e.post?.isConnected || false,
                    shown:!!e.mounted?.isConnected,
                    reason: e.post?.isConnected ? 'original-connected' : 'original-detached',
                    paint: e.mounted?.isConnected ? getFBFeedVisualPaintV84(e.mounted) : null
                }))
            });
        }
    } catch (e) { /* Diagnostics must never interrupt Facebook filtering. */ }
}

function installFBFeedVisualDiagnosticsV84() {
    try {
        if (__fbFeedVisualSampleTimerV84 || !isFBHomeFeedSurface()) return;
        __fbFeedVisualStartedAtV84 = performance.now();
        traceFBNativeSkeletonV82('visual-trace-start-v84', null, '', { version: 84, mode: 'read-only' });
        sampleFBFeedVisualSlotsV84();
        __fbFeedVisualSampleTimerV84 = addInterval(() => {
            // Watch initial hydration long enough to catch late arrivals, then stop.
            if (performance.now() - __fbFeedVisualStartedAtV84 > 70000 || __fbCleanupRan) {
                clearInterval(__fbFeedVisualSampleTimerV84);
                __fbTimers.intervals.delete(__fbFeedVisualSampleTimerV84);
                __fbFeedVisualSampleTimerV84 = 0;
                traceFBNativeSkeletonV82('visual-trace-stop-v84');
                return;
            }
            sampleFBFeedVisualSlotsV84();
        }, 350);
    } catch (e) {}
}

// ===== v54: Messenger full-page native territory =====
// All facebook.com/messages* and facebook.com/messenger* routes are Facebook-owned UI.
// Only the explicitly allowed top-navigation cleanup and Haukkis-only hidden-contact rows
// may be touched there; feed/post/profile/content scanners must stay completely out.
function isFBMessengerPath(inputUrl = window.location.href) {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const host = String(url.hostname || '').toLowerCase();
        if (!/(^|\.)facebook\.com$/.test(host)) return false;
        return /^\/(?:messages|messenger)(?:\/|$)/i.test(String(url.pathname || '/'));
    } catch (e) {
        return /^\/(?:messages|messenger)(?:\/|$)/i.test(String(inputUrl || ''));
    }
}

// ===== v56: embedded Messenger chat tabs are native territory too =====
// Facebook's small bottom-right chat tabs reuse role="article" for individual messages.
// Feed scanners must never claim those rows merely because the current URL is still /.
const FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56 = [
    '[data-pagelet="MWChatTabHeader"]',
    '[data-pagelet="MAWSecureThreadDetailWrapper"]',
    '[data-pagelet="MWV2MessageList"]',
    '[data-pagelet="MWMessageRow"]',
    '[role="log"][aria-label*="Viestit keskustelussa" i]',
    '[role="log"][aria-label*="Messages in conversation" i]'
].join(',');

const isFBInsideEmbeddedChatSurfaceV56 = (element) => {
    try {
        const node = element?.nodeType === 1 ? element : element?.parentElement;
        return !!(node?.closest && node.closest(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56));
    } catch (e) {
        return false;
    }
};

const getFBEmbeddedChatRootV56 = (element) => {
    try {
        const seed = element?.nodeType === 1 ? element : element?.parentElement;
        if (!seed) return null;
        let marker = seed.closest?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56) || null;
        if (!marker && seed.matches?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56)) marker = seed;
        if (!marker && seed.querySelector) marker = seed.querySelector(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56);
        if (!marker) return null;

        let node = marker;
        let fallback = marker.closest?.('[data-pagelet="MAWSecureThreadDetailWrapper"], [data-pagelet="MWV2MessageList"]') || marker;
        for (let depth = 0; node && node !== document.body && depth < 12; depth++, node = node.parentElement) {
            if (!node.querySelector) continue;
            const hasHeader = !!node.querySelector('[data-pagelet="MWChatTabHeader"]');
            const hasThread = !!node.querySelector('[data-pagelet="MAWSecureThreadDetailWrapper"]');
            if (hasHeader && hasThread) return node;
        }
        return fallback;
    } catch (e) {
        return null;
    }
};

const isFBEmbeddedChatMutationNodeV56 = (element) => {
    try {
        if (!element || element.nodeType !== 1) return false;
        if (isFBInsideEmbeddedChatSurfaceV56(element)) return true;
        const marker = element.matches?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56)
            ? element
            : element.querySelector?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56);
        if (!marker) return false;

        // Do not classify a huge page wrapper as "chat-only" just because one chat tab is open.
        const articles = element.querySelectorAll?.('[role="article"]') || [];
        for (let i = 0; i < articles.length && i < 80; i++) {
            if (!isFBInsideEmbeddedChatSurfaceV56(articles[i])) return false;
        }
        return true;
    } catch (e) {
        return false;
    }
};

const containsNonEmbeddedChatFeedCandidateV56 = (root, selector) => {
    try {
        if (!root || root.nodeType !== 1) return false;
        if (root.matches?.(selector) && !isFBInsideEmbeddedChatSurfaceV56(root)) return true;
        const nodes = root.querySelectorAll?.(selector) || [];
        for (let i = 0; i < nodes.length && i < 120; i++) {
            if (!isFBInsideEmbeddedChatSurfaceV56(nodes[i])) return true;
        }
    } catch (e) {}
    return false;
};

const isFBStrictElementAccount = () => {
    try { return FB_STRICT_ELEMENT_ACCOUNT_IDS.has(getEarlyLoggedInFacebookAccountFbid()); }
    catch (e) { return false; }
};

const isSupportedFacebookPage = (inputUrl, pages) => {
    try {
        const url = new URL(inputUrl || window.location.href, window.location.origin);
        return pages.some(pageUrl => {
            try {
                const page = new URL(pageUrl, window.location.origin);
                if (url.host !== page.host) return false;
                const basePath = page.pathname.replace(/\/+$/, '');
                const currentPath = url.pathname.replace(/\/+$/, '');
                return currentPath === basePath || currentPath.startsWith(basePath + '/');
            } catch (e) { return false; }
        });
    } catch (e) { return false; }
};

const isCurrentSpecificProfileSurface = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        for (const profileId of FB_SPECIFIC_PROFILE_IDS) {
            if ((url.pathname === '/profile.php' && url.searchParams.get('id') === profileId) ||
                url.pathname === `/${profileId}` || url.pathname === `/${profileId}/`) {
                return true;
            }
        }
    } catch (e) {}
    return false;
};

const isCurrentSpecificUrlSurface = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, location.origin);
        if (!/(^|\.)facebook\.com$/i.test(url.hostname)) return false;
        if (url.searchParams.has('notif_id') || url.searchParams.has('notif_t') ||
            url.searchParams.get('ref') === 'notif') return false;
        if (isSupportedFacebookPage(inputUrl, FB_SPECIFIC_URL_SURFACES)) return true;
        return isFBWrestlingPagePathV331(url.pathname) ||
            (url.href === window.location.href && isFBWrestlingPageHeadingV331(url.pathname));
    }
    catch (e) { return false; }
};

const refreshFBElementHidingAccountScope = () => {
    try {
        __fbElementHidingAccountEnabled = isFBStrictElementAccount();
        syncFBEarlyNavPrehideV321(getEarlyLoggedInFacebookAccountFbid());
        if (document.documentElement) {
            const messengerNative = isFBMessengerPath(window.location.href);
            document.documentElement.classList.toggle('fb-messenger-native-v54', messengerNative);
            document.documentElement.classList.toggle('fb-strict-element-hiding-v37', __fbElementHidingAccountEnabled && !messengerNative);
            document.documentElement.classList.toggle('fb-isolated-identity-prehide-v56', __fbElementHidingAccountEnabled);
        }
        return __fbElementHidingAccountEnabled;
    } catch (e) {
        return false;
    }
};

const isFBCosmeticElementHidingAllowed = () => {
    try {
        // v54: full-page Messenger is native territory. Its tiny allow-list is handled by
        // runFBMessengerNativeMaintenance(), never by the broad cosmetic scrubbers.
        if (isFBMessengerPath(window.location.href)) return false;
        // Always keep the hard/supported page scrubbers alive, regardless of account.
        if (isCurrentSpecificUrlSurface(window.location.href) || isCurrentSpecificProfileSurface(window.location.href)) return true;
        if (refreshFBElementHidingAccountScope()) return true;
    } catch (e) {}
    return false;
};

refreshFBElementHidingAccountScope();

if (DEBUG) {
console.log('[FBCleaner] chrome.storage.local available inside facebook.js:',
    typeof chrome !== 'undefined' && !!chrome.storage && !!chrome.storage.local
);

if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['wrestling_women_urls'], (result) => {
        console.log('[FBCleaner] wrestling_women_urls from extension storage:', result);
    });
}
}

// ===== Memory/observer/timer lifecycle tracking (added) =====
const __fbTimers = {
    intervals: new Set(),
    timeouts: new Set(),
    idleCallbacks: new Set(), // track rIC ids to avoid leaks in SPAs
};
const __fbObservers = new Set();
const __fbEventCleanups = new Set();
let __fbCleanupRan = false;

function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    __fbTimers.intervals.add(id);
    return id;
}
function addTimeout(fn, ms) {
    const id = setTimeout(() => {
        __fbTimers.timeouts.delete(id);
        fn();
    }, ms);
    __fbTimers.timeouts.add(id);
    return id;
}
function addIdleCallback(fn, options) {
    // Track requestIdleCallback so we can cancel on cleanup (prevents leaks on SPA navigations)
    if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(() => {
            try { fn(); } finally { __fbTimers.idleCallbacks.delete(id); }
        }, options);
        __fbTimers.idleCallbacks.add(id);
        return id;
    } else {
        // Fallback is tracked via __fbTimers.timeouts
        return addTimeout(fn, 0);
    }
}
function trackObserver(observer) {
    __fbObservers.add(observer);
    return observer;
}
function onWindowEvent(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    __fbEventCleanups.add(() => target.removeEventListener(type, handler, options));
}

function cleanup() {
    if (__fbCleanupRan) return;
    __fbCleanupRan = true;
    try {
        __fbTimers.intervals.forEach(id => { try { clearInterval(id); } catch {} });
        __fbTimers.intervals.clear();

        __fbTimers.timeouts.forEach(id => { try { clearTimeout(id); } catch {} });
        __fbTimers.timeouts.clear();

        if (typeof window.cancelIdleCallback === 'function') {
            __fbTimers.idleCallbacks.forEach(id => { try { window.cancelIdleCallback(id); } catch {} });
        }
        __fbTimers.idleCallbacks.clear();

        __fbObservers.forEach(obs => { try { obs.disconnect(); } catch {} });
        __fbObservers.clear();

        __fbEventCleanups.forEach(fn => { try { fn(); } catch {} });
        __fbEventCleanups.clear();

        // Remove injected style to free memory in long-lived SPA sessions
        try {
            const s = document.getElementById('fb-inline-style');
            if (s) s.remove();
        } catch {}
        try {
            const s2 = document.getElementById('fb-specific-url-style');
            if (s2) s2.remove();
        } catch {}
        try {
            const s3 = document.getElementById('fb-specific-profile-style');
            if (s3) s3.remove();
        } catch {}
        try {
            const s4 = document.getElementById('fb-specific-url-prehide-style');
            if (s4) s4.remove();
        } catch {}
        try {
            const s5 = document.getElementById('fb-safe-noglimpse-bootstrap-v2');
            if (s5) s5.remove();
        } catch {}
        try {
            document.getElementById('fb-native-skeleton-handoff-style-v81')?.remove();
            clearFBNativeSkeletonSnapshotsV82('cleanup');
        } catch {}
        try {
            const s6 = null;
            if (s6) s6.remove();
        } catch {}
        try {
            const s7 = document.getElementById('fb-likes-overlay-softgate-style-v5');
            if (s7) s7.remove();
        } catch {}
        try {
            const s8 = document.getElementById('fb-top-search-dropdown-protect-style-v9');
            if (s8) s8.remove();
        } catch {}
        try {
            const s9 = document.getElementById('fb-top-search-dropdown-native-guard-v10');
            if (s9) s9.remove();
        } catch {}
        try {
            const s10 = document.getElementById('fb-top-search-dropdown-native-guard-v11');
            if (s10) s10.remove();
        } catch {}
        try {
            const s11 = document.getElementById('fb-video-overlay-smooth-style-v42');
            if (s11) s11.remove();
        } catch {}
        try {
            const profileOverlay = document.getElementById('fb-profile-screening-overlay-v44');
            if (profileOverlay) profileOverlay.remove();
        } catch {}
        try {
            const embeddedChatIdentityStyle = document.getElementById('fb-embedded-chat-identity-style-v56');
            if (embeddedChatIdentityStyle) embeddedChatIdentityStyle.remove();
        } catch {}

        devLog('Cleanup complete.');
    } catch (e) {
        console.log('[FACEBOOK.JS] cleanup error: ' + e.message);
    }
}

// Pause background intervals when hidden (saves CPU/memory)
let __fbIntervalsRunning = false;
function stopIntervals() {
    __fbTimers.intervals.forEach(id => { try { clearInterval(id); } catch {} });
    __fbTimers.intervals.clear();
    __fbIntervalsRunning = false;
}
function startIntervals(schedulerFn) {
    if (__fbIntervalsRunning) return;
    schedulerFn();
    __fbIntervalsRunning = true;
}

// Throttle helper (added)
function createThrottle(fn, wait) {
    let last = 0;
    let trailingTimeout = null;
    return function throttled(...args) {
        const now = performance.now();
        const remaining = wait - (now - last);
        const call = () => { last = performance.now(); fn.apply(this, args); };
        if (remaining <= 0) {
            if (trailingTimeout) { clearTimeout(trailingTimeout); __fbTimers.timeouts.delete(trailingTimeout); trailingTimeout = null; }
            call();
        } else if (!trailingTimeout) {
            trailingTimeout = addTimeout(call, remaining);
        }
    };
}

// Variable to cache redirects
let lastRedirect = null;
let isRedirecting = false;

// v25.4.23: notification-opened post/photo/reel/video URLs are Facebook-native territory.
// They must never be redirected back home or scanned as ordinary post/media pages.
function isNotificationOpenedPostUrl(inputUrl = window.location.href) {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const hasNotifSignal =
            url.searchParams.has('notif_id') ||
            url.searchParams.has('notif_t') ||
            url.searchParams.get('ref') === 'notif' ||
            /(?:^|[?&])notif_/i.test(String(inputUrl || ''));
        if (!hasNotifSignal) return false;

        const path = (url.pathname || '').toLowerCase();
        if (/\/(notifications|ilmoitukset)(?:\/|$)/i.test(path)) return true;

        return (
            /\/(photo|photos|posts|permalink|videos|video|watch|reel|share|story\.php)(?:\/|$|\?)/i.test(path) ||
            url.searchParams.has('fbid') ||
            url.searchParams.has('story_fbid') ||
            url.searchParams.has('v')
        );
    } catch (e) {
        const raw = String(inputUrl || '').toLowerCase();
        return raw.includes('notif_id=') || raw.includes('notif_t=') || raw.includes('ref=notif');
    }
}

// ===== v25.4.25: notification panel hard immunity =====
// Notification dropdowns/pages are Facebook-native territory. They should never be scanned,
// hidden, approved/denied, or redirected by post/profile/link scrubbers.
const fbNotifNorm = (value = '') => {
    try {
        return String(value || '')
            .replace(/[\u200B-\u200D\uFEFF]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    } catch (e) {
        return '';
    }
};

const clearFBHideStyles = (element) => {
    try {
        if (!element || !element.style) return;
        [
            'display', 'visibility', 'opacity', 'pointer-events', 'position',
            'left', 'right', 'top', 'bottom', 'inset', 'height', 'width',
            'min-height', 'min-width', 'max-height', 'max-width',
            'overflow', 'content-visibility', 'margin', 'padding', 'border'
        ].forEach(prop => {
            try { element.style.removeProperty(prop); } catch (e) {}
        });
    } catch (e) {}
};

// v34 layout-safe unhide for native FB territory.
// Do NOT strip position/display/width/margins from notification/comment containers unless
// FBCleaner itself previously hard-collapsed that exact node. Facebook uses inline/layout
// rules all over these surfaces; removing them turns the UI into cursed plain text soup.
const hasFBCleanerHardHideClass = (element) => {
    try {
        if (!element || !element.classList) return false;
        return element.classList.contains('fb-element-banned') ||
               element.classList.contains('fb-post-banned') ||
               element.classList.contains('fb-search-banned') ||
               element.classList.contains('fb-profile-card-banned') ||
               element.classList.contains('fb-group-suggestions-banned') ||
               element.classList.contains('fb-specific-url-nonfeed-hidden-v26');
    } catch (e) {
        return false;
    }
};

const clearFBCleanerHideStylesOnly = (element) => {
    try {
        if (!element || !element.style) return;
        if (!hasFBCleanerHardHideClass(element)) return;
        [
            'display', 'visibility', 'opacity', 'pointer-events', 'position',
            'left', 'right', 'top', 'bottom', 'inset', 'height', 'width',
            'min-height', 'min-width', 'max-height', 'max-width',
            'overflow', 'content-visibility', 'margin', 'padding', 'border'
        ].forEach(prop => {
            try { element.style.removeProperty(prop); } catch (e) {}
        });
    } catch (e) {}
};

const notificationTextLooksLikePanel = (text) => {
    const t = fbNotifNorm(text);
    if (!t) return false;
    const hasHeader = t.includes('ilmoitukset') || t.includes('notifications');
    if (!hasHeader) return false;
    return t.includes('kaikki') || t.includes('lukematon') || t.includes('aiemmat') ||
           t.includes('näytä kaikki') || t.includes('unread') || t.includes('earlier') ||
           t.includes('see all') || t.includes('all');
};

// v88: Facebook's bottom-left "New notification" toast is NOT the top-right
// Notifications panel. It uses role=complementary, just like the contacts rail.
// Recognize its own heading + action/announcement signals, not arbitrary popup text.
const isFBNotificationToastV88 = (element) => {
    try {
        const toast = element?.closest?.('[role="complementary"]');
        if (!toast || toast.closest('[data-pagelet="RightRail"], [role="feed"], [role="main"]')) return false;
        const title = fbNotifNorm(toast.querySelector('h2, [role="heading"]')?.textContent || '');
        if (title !== 'uusi ilmoitus' && title !== 'new notification') return false;
        return !!toast.querySelector('[role="alert"], [aria-label*="Merkitse luetuksi" i], [aria-label*="Mark as read" i]');
    } catch (e) { return false; }
};

const isNotificationPanelElement = (element) => {
    try {
        if (!element || !element.closest) return false;
        if (isFBNotificationToastV88(element)) return true;

        // v318: some notification rows hydrate before their outer popup gets its
        // Finnish/English aria-label. Their intrinsic notification permalink is enough
        // to protect them; do not give general feed links the same exemption.
        const notificationRow = element.closest('[role="listitem"]');
        if (notificationRow && !notificationRow.closest('[role="feed"]') &&
            notificationRow.querySelector('a[href*="notif_id="], a[href*="notif_t="], a[href*="ref=notif"]')) return true;
        if (element.matches?.('a[href*="notif_id="], a[href*="notif_t="], a[href*="ref=notif"]') &&
            !element.closest('[role="feed"]')) return true;

        // Full notifications page.
        if (/\/(notifications|ilmoitukset)(?:\/|$)/i.test(location.pathname || '')) {
            if (element.closest('[role="main"], main, [data-pagelet*="Notification" i]')) return true;
        }

        // Direct aria/data signals.
        if (element.closest('[data-pagelet*="Notification" i], [aria-label*="Ilmoitukset" i], [aria-label*="Notifications" i]')) return true;

        // Top-right popup/dialog: detect by local text only, not by current URL.
        let node = element;
        for (let depth = 0; node && node !== document.body && node !== document.documentElement && depth < 10; depth++, node = node.parentElement) {
            if (!node || node.nodeType !== 1) continue;
            const aria = node.getAttribute ? (node.getAttribute('aria-label') || '') : '';
            const role = node.getAttribute ? (node.getAttribute('role') || '') : '';
            const localText = (aria + ' ' + (node.innerText || node.textContent || '')).slice(0, 2500);
            const plausibleContainer = /^(dialog|menu|list|region|complementary)$/i.test(role) ||
                (node.matches && node.matches('[role="dialog"], [role="menu"], [role="list"], [role="region"], div'));
            if (plausibleContainer && notificationTextLooksLikePanel(localText)) return true;
        }
    } catch (e) {}
    return false;
};

const protectNotificationSurfaces = (root = document) => {
    try {
        const scanRoot = (root && root.querySelectorAll) ? root : document;
        const panels = [];
        const fullNotificationsPage = /\/(notifications|ilmoitukset)(?:\/|$)/i.test(location.pathname || '');
        const add = (panel) => {
            if (!panel || panels.includes(panel)) return;
            panels.push(panel);
        };

        if (fullNotificationsPage) {
            add(document.querySelector('[role="main"], main') || document.body);
        }

        if (scanRoot.nodeType === 1 && isNotificationPanelElement(scanRoot)) {
            add(scanRoot.closest?.('[data-pagelet*="Notification" i], [aria-label*="Ilmoitukset" i], [aria-label*="Notifications" i], [role="dialog"], [role="menu"], [role="region"], [role="list"], [role="complementary"]') || scanRoot);
        }

        // The full notifications route already has one authoritative root. Avoid walking the
        // entire page again looking for nested dialog/list/region candidates inside that root.
        if (!fullNotificationsPage || scanRoot.nodeType === 1) {
            const selector = '[data-pagelet*="Notification" i], [aria-label*="Ilmoitukset" i], [aria-label*="Notifications" i], [role="dialog"], [role="menu"], [role="region"], [role="list"], [role="complementary"]';
            const candidates = scanRoot.querySelectorAll ? scanRoot.querySelectorAll(selector) : [];
            for (let i = 0; i < candidates.length && panels.length < 8; i++) {
                const candidate = candidates[i];
                if (isNotificationPanelElement(candidate)) add(candidate);
            }
        }

        panels.slice(0, 8).forEach(panel => {
            try {
                const panelWasIdentityHidden = panel.getAttribute?.('data-fb-isolated-identity-hide-v56') === '1';
                const panelWasHardHidden = hasFBCleanerHardHideClass(panel) || panelWasIdentityHidden;
                if (panelWasHardHidden) clearFBCleanerHideStylesOnly(panel);
                panel.removeAttribute?.('data-fb-isolated-identity-hide-v56');
                panel.classList.add('fb-notifications-protected', 'fb-post-approved');
                panel.classList.remove('fb-element-banned', 'fb-post-banned', 'fb-search-banned', 'fb-profile-card-banned');

                // Root-level protection is enough for CSS inheritance. Only repair descendants
                // that this script actually marked; never stamp every node in Facebook's panel.
                const touched = panel.querySelectorAll?.([
                    '.fb-element-banned', '.fb-post-banned', '.fb-search-banned', '.fb-profile-card-banned',
                    '.fb-post-pending', '.fb-post-scanning', '.fb-post-expanding',
                    '.fb-specific-url-nonfeed-hidden-v26', '[data-fb-isolated-identity-hide-v56="1"]'
                ].join(',')) || [];
                for (let i = 0; i < touched.length && i < 120; i++) {
                    const el = touched[i];
                    try {
                        const hadHardHide = hasFBCleanerHardHideClass(el);
                        if (hadHardHide) clearFBCleanerHideStylesOnly(el);
                        el.removeAttribute?.('data-fb-isolated-identity-hide-v56');
                        el.classList.add('fb-post-approved');
                        el.classList.remove(
                            'fb-element-banned', 'fb-post-banned', 'fb-search-banned', 'fb-profile-card-banned',
                            'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding',
                            'fb-specific-url-nonfeed-hidden-v26'
                        );
                    } catch (e) {}
                }
            } catch (e) {}
        });
    } catch (e) {}
};

// ===== v33: Comments / notification-opened post hard immunity =====
// Facebook uses role="article" for comments too. The feed no-glimpse gate must never
// collapse comments or notification-opened posts, but nav/top/side-button cleanup can still run.
const fbSafeUrl = (inputUrl = window.location.href) => {
    try { return new URL(inputUrl, window.location.origin); }
    catch (e) { return null; }
};

const isFBNotificationsPath = (inputUrl = window.location.href) => {
    try {
        const url = fbSafeUrl(inputUrl);
        if (!url) return false;
        return /\/(notifications|ilmoitukset)(?:\/|$)/i.test(url.pathname || '');
    } catch (e) {
        return /\/(notifications|ilmoitukset)(?:\/|$)/i.test(String(inputUrl || ''));
    }
};

const isFBCommentUrl = (inputUrl = window.location.href) => {
    try {
        const raw = String(inputUrl || '').toLowerCase();
        const url = fbSafeUrl(inputUrl);
        if (!url) return raw.includes('comment_id') || raw.includes('reply_comment_id') || raw.includes('focused_comment_id') || raw.includes('comment_tracking') || raw.includes('/comments');
        const combined = (url.pathname + ' ' + url.search + ' ' + url.hash + ' ' + raw).toLowerCase();
        return url.searchParams.has('comment_id') ||
               url.searchParams.has('reply_comment_id') ||
               url.searchParams.has('focused_comment_id') ||
               url.searchParams.has('comment_tracking') ||
               /(?:^|[?&#])comment_id=/i.test(raw) ||
               /(?:^|[?&#])reply_comment_id=/i.test(raw) ||
               /(?:^|[?&#])focused_comment_id=/i.test(raw) ||
               combined.includes('comment_tracking') ||
               /\/(comments|comment)(?:\/|$)/i.test(url.pathname || '');
    } catch (e) {
        const raw = String(inputUrl || '').toLowerCase();
        return raw.includes('comment_id') || raw.includes('reply_comment_id') || raw.includes('focused_comment_id') || raw.includes('comment_tracking') || raw.includes('/comments');
    }
};

const isFBNoPostScanUrl = (inputUrl = window.location.href) => {
    try {
        return isNotificationOpenedPostUrl(inputUrl) || isFBNotificationsPath(inputUrl) || isFBMessengerPath(inputUrl);
    } catch (e) {
        return false;
    }
};

const updateFBCommentImmunityClasses = () => {
    try {
        if (!document.documentElement) return;
        const commentUrl = isFBCommentUrl(window.location.href);
        const noPostScan = isFBNoPostScanUrl(window.location.href);
        document.documentElement.classList.toggle('fb-comment-url-immunity-v33', commentUrl);
        document.documentElement.classList.toggle('fb-native-post-noscan-v33', noPostScan);
    } catch (e) {}
};

// v35: active comment overlay detector and low-cost handoff.
// Opening comments from the feed often keeps the URL as /, so URL checks alone miss it.
// When this is true, active post/comment crawlers pause; nav/side cleanup remains alive.
const isFBActiveCommentOverlay = (root = document) => {
    try {
        const scanRoot = (root && root.querySelectorAll) ? root : document;
        const dialogs = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.('[role="dialog"]')) dialogs.push(scanRoot);
        scanRoot.querySelectorAll?.('[role="dialog"]').forEach(dialog => dialogs.push(dialog));

        for (let i = 0; i < dialogs.length; i++) {
            const dialog = dialogs[i];
            if (!dialog || dialog.hidden || dialog.getAttribute?.('aria-hidden') === 'true' || isNotificationPanelElement(dialog)) continue;
            const aria = dialog.getAttribute?.('aria-label') || '';
            const text = String(dialog.textContent || '').slice(0, 1800);
            if (commentTextLooksLikeCommentUI(aria + ' ' + text)) return true;
            if (dialog.querySelector?.('[aria-label*="comment" i], [aria-label*="komment" i], [aria-label*="reply" i], [aria-label*="vastaa" i], [contenteditable="true"]')) return true;
        }
    } catch (e) {}
    return false;
};

const isInsideFBActiveCommentOverlay = (element) => {
    try {
        const dialog = element && element.closest ? element.closest('[role="dialog"]') : null;
        return !!(dialog && isFBActiveCommentOverlay(dialog));
    } catch (e) { return false; }
};

const updateFBCommentOverlayClass = () => {
    try {
        if (!document.documentElement) return false;
        const active = isFBActiveCommentOverlay(document);
        document.documentElement.classList.toggle('fb-comment-overlay-active-v35', active);
        return active;
    } catch (e) { return false; }
};

const clearFBHideAndScanClasses = (element) => {
    try {
        if (!element || !element.classList) return;
        // A feed post (or a main wrapper containing the feed) is never a native comment scope.
        if (isFBBackgroundFeedContainerV332(element) && !isFBLocalFeedCommentV332(element)) return;
        const hadFBCleanerHardHide = hasFBCleanerHardHideClass(element);
        if (hadFBCleanerHardHide) clearFBCleanerHideStylesOnly(element);
        element.classList.add('fb-comments-protected', 'fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed');
        element.classList.remove(
            'fb-element-banned', 'fb-post-banned', 'fb-search-banned', 'fb-profile-card-banned',
            'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-group-suggestions-banned',
            'fb-specific-url-nonfeed-hidden-v26'
        );
        if (element.removeAttribute) {
            element.removeAttribute('data-fb-v25-scan-complete');
            element.removeAttribute('data-fb-v31-cache-decision');
        }
    } catch (e) {}
};

const commentTextLooksLikeCommentUI = (text = '') => {
    try {
        const t = fbNotifNorm(text);
        if (!t) return false;
        return /\b(comment|comments|reply|replies|write a comment|view more comments|most relevant|newest|all comments)\b/i.test(t) ||
               /\b(kommentti|kommentit|kommentoi|vastaa|vastaukset|kirjoita kommentti|näytä lisää kommentteja|osuvimmat|uusimmat|kaikki kommentit)\b/i.test(t);
    } catch (e) {
        return false;
    }
};

const isFBCommentSurfaceElement = (element) => {
    try {
        if (!element || !element.closest) return false;
        // v36: On real /search/ pages, [role="article"] means a search result/post result.
        // Do not let comment immunity protect these from search filtering.
        if (/\/search(?:\/|$)/i.test(location.pathname || '') && element.closest('[role="main"]')) return false;
        // Background FeedUnits must not inherit route-wide notification immunity.
        // Real nested comment rows still use the local checks below.
        const backgroundPostV332 = isFBBackgroundFeedContentV332(element);
        if (backgroundPostV332 && (element.matches?.(FB_MODAL_FEED_UNIT_V332) ||
            (element.matches?.('[role="article"]') && !element.parentElement?.closest('[role="article"]')))) return false;
        if (!backgroundPostV332 && element.matches?.('[role="main"]') && isFBBackgroundFeedContainerV332(element)) return false;
        if (element.classList && element.classList.contains('fb-comments-protected')) return true;
        // Notifications have their own native-protection layer. Do not also mark them as
        // comment surfaces, or we risk forcing hidden notification internals visible.
        if (isNotificationPanelElement(element)) return false;

        // Direct comment/reply UI signals.
        if (element.closest('[data-testid*="comment" i], [aria-label*="comment" i], [aria-label*="komment" i], [title*="comment" i], [title*="komment" i]')) return true;
        if (element.closest('[aria-label*="reply" i], [aria-label*="vastaa" i], [title*="reply" i], [title*="vastaa" i]')) return true;

        // Facebook comment rows are commonly role=article nested under the post article.
        const article = element.closest('[role="article"]');
        if (article && article.parentElement && article.parentElement.closest('[role="article"]')) return true;

        // Comment dialogs / media sidebars: detect locally so background feed can keep filtering.
        const dialog = element.closest('[role="dialog"], [data-pagelet="MediaViewer_Sidebar"], [data-pagelet="TahoeRightRail"]');
        if (dialog) {
            const localText = ((dialog.getAttribute && dialog.getAttribute('aria-label')) || '') + ' ' + String(dialog.textContent || '').slice(0, 2600);
            if (commentTextLooksLikeCommentUI(localText)) return true;
            if (element.closest('ul[role="list"], [role="list"], [role="listitem"]')) return true;
        }

        // Full comment/permalink URLs: the opened post/comment surface is native territory.
        if (isFBCommentUrl(window.location.href)) {
            if (element.closest('[role="dialog"], [data-pagelet="MediaViewer_Sidebar"], [data-pagelet="TahoeRightRail"], [data-pagelet="MediaViewerPhoto"]')) return true;
            if (element.closest('[role="main"]') && !backgroundPostV332 && !isFBBackgroundFeedContainerV332(element)) return true;
        }

        // Notification-opened posts/pages are also native territory.
        if (isFBNoPostScanUrl(window.location.href)) {
            if (element.closest('[role="dialog"], [data-pagelet="MediaViewer_Sidebar"], [data-pagelet="TahoeRightRail"], [data-pagelet="MediaViewerPhoto"]')) return true;
            if (element.closest('[role="main"]') && !backgroundPostV332 && !isFBBackgroundFeedContainerV332(element)) return true;
        }
    } catch (e) {}
    return false;
};

const protectFBCommentSurfaces = (root = document) => {
    try {
        if (/\/search(?:\/|$)/i.test(location.pathname || '')) return;
        updateFBCommentImmunityClasses();

        const nativeUrl = isFBNoPostScanUrl(window.location.href) || isFBCommentUrl(window.location.href);
        const activeOverlay = !!(
            document.documentElement?.classList.contains('fb-comment-overlay-active-v35') ||
            isFBActiveCommentOverlay(root)
        );

        // Feed comments are already excluded by isInsideComment/isFBCommentSurfaceElement.
        // Avoid re-querying every nested article on ordinary pages.
        if (root === document && !nativeUrl && !activeOverlay) return;

        const scanRoot = (root && root.querySelectorAll) ? root : document;
        if (isFBNotificationsPath(window.location.href)) return;
        if (scanRoot.nodeType === 1 && isNotificationPanelElement(scanRoot)) return;

        const scopes = [];
        const addScope = (el) => {
            if (!el || scopes.includes(el) || isNotificationPanelElement(el) || (isFBBackgroundFeedContainerV332(el) && !isFBLocalFeedCommentV332(el))) return;
            scopes.push(el);
        };

        if (scanRoot.nodeType === 1 && isFBCommentSurfaceElement(scanRoot)) {
            if (isFBLocalFeedCommentV332(scanRoot)) {
                // Restore only the actual nested comment or comment control, never its post.
                const article = scanRoot.closest?.('[role="article"]');
                addScope(article && isFBLocalFeedCommentV332(article) ? article : scanRoot);
            } else {
                addScope(scanRoot.closest?.('[role="dialog"], [data-pagelet="MediaViewer_Sidebar"], [data-pagelet="TahoeRightRail"], [role="main"]') || scanRoot);
            }
        }

        if (activeOverlay) {
            const dialogs = scanRoot.querySelectorAll ? scanRoot.querySelectorAll('[role="dialog"]') : [];
            for (let i = 0; i < dialogs.length && scopes.length < 6; i++) {
                if (isFBActiveCommentOverlay(dialogs[i])) addScope(dialogs[i]);
            }
        }

        if (nativeUrl) {
            const nativeScopes = scanRoot.querySelectorAll ? scanRoot.querySelectorAll([
                '[role="main"]', '[role="dialog"]',
                '[data-pagelet="MediaViewer_Sidebar"]', '[data-pagelet="TahoeRightRail"]',
                '[data-pagelet="MediaViewerPhoto"]'
            ].join(',')) : [];
            for (let i = 0; i < nativeScopes.length && scopes.length < 8; i++) addScope(nativeScopes[i]);
        }

        const selectors = [
            '[data-testid*="comment" i]', '[aria-label*="comment" i]', '[aria-label*="komment" i]',
            '[title*="comment" i]', '[title*="komment" i]', '[aria-label*="reply" i]',
            '[aria-label*="vastaa" i]', '[role="article"] [role="article"]'
        ].join(',');

        scopes.slice(0, 8).forEach(scope => {
            try {
                if (isFBCommentSurfaceElement(scope)) clearFBHideAndScanClasses(scope);
                const candidates = scope.querySelectorAll?.(selectors) || [];
                let repaired = 0;
                for (let i = 0; i < candidates.length && repaired < 60; i++) {
                    const candidate = candidates[i];
                    if (!isFBCommentSurfaceElement(candidate)) continue;
                    const row = candidate.closest?.('[role="article"]') || candidate;
                    clearFBHideAndScanClasses(row);
                    repaired++;
                }

                const touched = scope.querySelectorAll?.('.fb-element-banned, .fb-post-banned, .fb-post-pending, .fb-post-scanning, .fb-post-expanding, .fb-specific-url-nonfeed-hidden-v26') || [];
                for (let i = 0; i < touched.length && i < 80; i++) clearFBHideAndScanClasses(touched[i]);
            } catch (e) {}
        });
    } catch (e) {}
};

updateFBCommentImmunityClasses();

const triggerRedirect = (reason = '') => {
    try {
        if (isNotificationOpenedPostUrl(window.location.href)) {
            devLog('Skipping redirect on notification-opened post/photo/reel/video page' + (reason ? ': ' + reason : ''));
            return;
        }
        if (isRedirecting) return;
        isRedirecting = true;
        lastRedirect = window.location.href;
        devLog('Redirecting to Facebook home' + (reason ? ': ' + reason : ''));

        try { stopIntervals(); } catch (e) {}
        try { __fbObservers.forEach(obs => { try { obs.disconnect(); } catch (e) {} }); } catch (e) {}

        let blackout = document.getElementById('fbcleaner-redirect-blackout');
        if (!blackout && document.documentElement) {
            blackout = document.createElement('div');
            blackout.id = 'fbcleaner-redirect-blackout';
            blackout.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:2147483647;';
            try { document.documentElement.appendChild(blackout); } catch (e) {}
        }

        window.onbeforeunload = null;
        window.location.replace('https://www.facebook.com/');
    } catch (e) {
        try { window.location.href = 'https://www.facebook.com/'; } catch (ignored) {}
    }
};

const isFBSearchPagePath = () => {
    try {
        return /\/search(?:\/|$)/i.test(location.pathname || '');
    } catch (e) {
        return false;
    }
};

const updateFBSearchPageClass = () => {
    try {
        const active = isFBSearchPagePath();

        // 25.1.5-style behavior: search hiding class belongs on body only.
        // Clear it from html so the top-left native search dropdown cannot get caught
        // by stale body.is-search-page CSS after SPA navigation.
        if (document.documentElement) {
            document.documentElement.classList.remove('is-search-page');
        }
        if (document.body) {
            document.body.classList.toggle('is-search-page', active);
        }
    } catch (e) {}
};

updateFBSearchPageClass();

// ============================================================
// [PROFILE-POLICY] v50: one authoritative profile trust/isolation layer
// ============================================================
// The same facebook.js runs on both PCs. Own/Dad profiles are built-in trusted
// timelines. The two named friends lists teach a persistent union of profile keys.
// Haukkis-only isolated identities override that trust, including learned vanity aliases.
const FB_PROFILE_POLICY = {
    storageKey: 'bravefox_fb_trusted_profile_keys_v50',
    isolatedAliasStorageKey: 'bravefox_fb_isolated_alias_keys_v50',
    syncMetaKey: 'bravefox_fb_profile_policy_sync_meta_v50',
    syncTrustedPrefix: 'bravefox_fb_trusted_chunk_v50_',
    syncAliasPrefix: 'bravefox_fb_isolated_alias_chunk_v50_',
    cacheVersion: 1,
    maxKeys: 3000,
    syncChunkSize: 120,
    savePending: false,
    sanitizePending: false,
    loaded: false
};

const FB_BUILTIN_TRUSTED_PROFILE_KEYS = new Set([
    'id:100005050653554', 'user:haukkis',
    'id:1267550854', 'user:tapio.haukirauma'
]);
const FB_FRIEND_LIST_OWNER_KEYS = new Set(FB_BUILTIN_TRUSTED_PROFILE_KEYS);
const __fbTrustedProfileKeys = new Set(FB_BUILTIN_TRUSTED_PROFILE_KEYS);
const __fbIsolatedProfileKeys = new Set();
const __fbIsolatedAliasKeys = new Set();

const normalizeFBProfileKey = (value = '') => {
    try {
        const raw = String(value || '').trim().toLowerCase();
        if (!raw) return '';
        if (/^(?:id|user):/.test(raw)) return raw;
        if (/^\d{5,}$/.test(raw)) return 'id:' + raw;
        return 'user:' + raw.replace(/^\/+|\/+$/g, '');
    } catch (e) { return ''; }
};

const FB_RESERVED_PROFILE_SEGMENTS = new Set([
    '', 'home.php', 'profile.php', 'friends', 'friends_all', 'friends_mutual',
    'friends_with_upcoming_birthdays', 'groups', 'pages', 'marketplace',
    'messages', 'messenger', 'notifications', 'ilmoitukset', 'search', 'photo',
    'photos', 'videos', 'video', 'watch', 'reel', 'reels', 'stories', 'events',
    'gaming', 'settings', 'help', 'share', 'people', 'permalink.php', 'story.php'
]);

const getFBProfileKeysFromUrl = (inputUrl = window.location.href) => {
    const keys = new Set();
    try {
        const url = new URL(inputUrl, window.location.origin);
        const queryId = url.searchParams.get('id');
        if (queryId && /^\d{5,}$/.test(queryId)) keys.add('id:' + queryId);

        const parts = (url.pathname || '/').split('/').filter(Boolean).map(part => {
            try { return decodeURIComponent(part); } catch (e) { return part; }
        });
        const first = String(parts[0] || '').toLowerCase();
        if (first && !first.endsWith('.php') && !FB_RESERVED_PROFILE_SEGMENTS.has(first)) {
            if (/^\d{5,}$/.test(first)) keys.add('id:' + first);
            else keys.add('user:' + first);
        }
        if (first === 'people' && parts.length >= 3) {
            const last = String(parts[parts.length - 1] || '');
            if (/^\d{5,}$/.test(last)) keys.add('id:' + last);
        }
    } catch (e) {}
    return keys;
};

// v319: profile-post author screening, driven by the existing content / identity rules.
// Read ONLY the first profile link in the post's author heading, not the second
// profile (timeline recipient), mentioned users, links in captions, or comments.
// Optional exact author preferences use opaque normalized-profile fingerprints.
const FB_BLOCKED_POST_AUTHOR_FINGERPRINTS_V319 = new Set([
    '8184e681e2e620d2'
]);

const getFBPrimaryAuthorFingerprintV319 = (profileKey) => {
    try {
        let hash = 0xcbf29ce484222325n;
        const key = normalizeFBProfileKey(profileKey);
        if (!key) return '';
        // Profile keys are ASCII in the captured layout; TextEncoder handles other aliases.
        for (const byte of new TextEncoder().encode(key)) {
            hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
        }
        return hash.toString(16).padStart(16, '0');
    } catch (e) { return ''; }
};

const isFBBlockedPrimaryPostAuthorV319 = (post) => {
    try {
        if (!post?.querySelector || isNotificationPanelElement(post) || isFBCommentSurfaceElement(post)) return false;
        const heading = post.querySelector('[data-ad-rendering-role="profile_name"] :is(h2, h3)');
        const authorLink = heading?.querySelector('a[href]');
        if (!authorLink) return false;
        const authorHref = authorLink.getAttribute('href') || '';
        const authorName = (authorLink.textContent || '').trim();
        // Reuse the same blocked terms, URL and FBID tests as the main scanner.
        if (authorName && matchesAnyActiveRegex(authorName)) return true;
        if (matchesAnyBlockedFbid(authorHref) || matchesBlockedUrlCandidates(authorHref) ||
            isFBBlockedProfileAliasUrl(authorHref)) return true;
        if (!isFBStrictElementAccount()) return false;
        for (const key of getFBProfileKeysFromUrl(authorHref)) {
            if (FB_BLOCKED_POST_AUTHOR_FINGERPRINTS_V319.has(getFBPrimaryAuthorFingerprintV319(key))) return true;
        }
    } catch (e) {}
    return false;
};

// v57: explicit high-risk/specific surfaces must never be promoted into the
// learned trusted-profile pool. This is intentionally key-based as well as route-based so
// /posts and /timeline subroutes cannot inherit a stale trusted alias from storage.
const FB_NEVER_TRUSTED_PROFILE_KEYS = (() => {
    const keys = new Set();
    try {
        FB_SPECIFIC_URL_SURFACES.forEach(surfaceUrl => {
            getFBProfileKeysFromUrl(surfaceUrl).forEach(key => keys.add(normalizeFBProfileKey(key)));
        });
        FB_SPECIFIC_PROFILE_IDS.forEach(profileId => {
            const raw = String(profileId || '').trim();
            if (!raw) return;
            const key = normalizeFBProfileKey(/^\d{5,}$/.test(raw) ? ('id:' + raw) : ('user:' + raw));
            if (key) keys.add(key);
        });
    } catch (e) {}
    return keys;
})();

const isFBNeverTrustedProfileKey = (key) => {
    try { return FB_NEVER_TRUSTED_PROFILE_KEYS.has(normalizeFBProfileKey(key)); }
    catch (e) { return false; }
};

const getFBProfileKeysFromElement = (element) => {
    const keys = new Set();
    const addKey = (key) => { const normalized = normalizeFBProfileKey(key); if (normalized) keys.add(normalized); };
    const addUrl = (value) => getFBProfileKeysFromUrl(value).forEach(addKey);
    const inspect = (node) => {
        try {
            if (!node) return;
            addUrl(node.href || node.getAttribute?.('href') || '');
            const attrs = ['data-fbid', 'data-profileid', 'data-profile-id', 'data-userid', 'data-ownerid', 'data-pageid', 'data-page-id'];
            attrs.forEach(attr => {
                const value = node.getAttribute?.(attr) || '';
                if (/^\d{5,}$/.test(value)) addKey('id:' + value);
            });
            const packed = [node.getAttribute?.('data-hovercard'), node.getAttribute?.('data-store'), node.getAttribute?.('data-ft')].filter(Boolean).join(' ');
            const idPattern = /(?:profile_?id|user_?id|actor_?id|owner_?id|fbid|id)[^0-9]{0,12}(\d{5,})/gi;
            let match;
            let count = 0;
            while ((match = idPattern.exec(packed)) && count++ < 8) addKey('id:' + match[1]);
        } catch (e) {}
    };
    inspect(element);
    try {
        const nodes = element?.querySelectorAll?.('a[href], [data-fbid], [data-profileid], [data-profile-id], [data-userid], [data-ownerid], [data-pageid], [data-page-id], [data-hovercard], [data-store], [data-ft]') || [];
        for (let i = 0; i < nodes.length && i < 80; i++) inspect(nodes[i]);
    } catch (e) {}
    return keys;
};

const isFBFriendsSurfacePath = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const value = `${url.pathname || ''}${url.search || ''}${url.hash || ''}`;
        return /\/(?:friends|friends_all|friends_mutual|friends_with_upcoming_birthdays)(?:[/?#]|$)/i.test(value) ||
               (url.pathname === '/profile.php' && /^(?:friends|friends_all|friends_mutual|friends_with_upcoming_birthdays)$/i.test(url.searchParams.get('sk') || ''));
    } catch (e) { return false; }
};

// v72: the 3-column Friends preview on Haukkis' overview is not a /friends route.
// Only enable its additional card screening while logged in to the strict account.
const isFBOwnProfileOverviewV72 = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const path = (url.pathname || '/').replace(/\/+$/, '').toLowerCase();
        return (path === '/haukkis' || path === '/100005050653554' ||
            (path === '/profile.php' && url.searchParams.get('id') === '100005050653554')) &&
            !isFBMessengerPath(inputUrl);
    } catch (e) { return false; }
};

const getFBFriendsListOwnerKeys = (inputUrl = window.location.href) => {
    try {
        if (!isFBFriendsSurfacePath(inputUrl)) return new Set();
        return getFBProfileKeysFromUrl(inputUrl);
    } catch (e) { return new Set(); }
};

const isSupportedFriendListOwner = (inputUrl = window.location.href) => {
    try {
        const keys = getFBFriendsListOwnerKeys(inputUrl);
        for (const key of keys) if (FB_FRIEND_LIST_OWNER_KEYS.has(key)) return true;
    } catch (e) {}
    return false;
};

const initializeFBIsolatedProfileIds = (ids = []) => {
    try {
        ids.forEach(id => {
            const key = normalizeFBProfileKey('id:' + String(id || '').trim());
            if (key) __fbIsolatedProfileKeys.add(key);
        });
    } catch (e) {}
};

const getFBStorageArea = (name) => {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage[name]) return chrome.storage[name];
    } catch (e) {}
    return null;
};

const mergeFBProfilePolicyPayload = (payload) => {
    try {
        const trusted = Array.isArray(payload?.[FB_PROFILE_POLICY.storageKey]) ? payload[FB_PROFILE_POLICY.storageKey] : [];
        const aliases = Array.isArray(payload?.[FB_PROFILE_POLICY.isolatedAliasStorageKey]) ? payload[FB_PROFILE_POLICY.isolatedAliasStorageKey] : [];
        trusted.slice(0, FB_PROFILE_POLICY.maxKeys).forEach(key => {
            const normalized = normalizeFBProfileKey(key);
            if (!normalized) return;
            if (isFBNeverTrustedProfileKey(normalized)) {
                // v57: ignore stale learned trust for explicitly protected/high-risk surfaces
                // and rewrite storage once loading has completed.
                FB_PROFILE_POLICY.sanitizePending = true;
                return;
            }
            __fbTrustedProfileKeys.add(normalized);
        });
        aliases.slice(0, FB_PROFILE_POLICY.maxKeys).forEach(key => {
            const normalized = normalizeFBProfileKey(key);
            if (normalized) __fbIsolatedAliasKeys.add(normalized);
        });
    } catch (e) {}
};

const chunkFBProfilePolicyKeys = (values = []) => {
    const chunks = [];
    const size = FB_PROFILE_POLICY.syncChunkSize;
    for (let i = 0; i < values.length; i += size) chunks.push(values.slice(i, i + size));
    return chunks;
};

const loadFBProfilePolicyCache = () => {
    let pending = 0;
    const done = () => {
        pending--;
        if (pending > 0) return;
        FB_PROFILE_POLICY.loaded = true;
        try {
            if (FB_PROFILE_POLICY.sanitizePending) {
                FB_PROFILE_POLICY.sanitizePending = false;
                saveFBProfilePolicyCache();
            }
        } catch (e) {}
        try { updateFBHomeFeedGateClass(); } catch (e) {}
        try { scheduleRunAllFilters(); } catch (e) {}
    };

    const local = getFBStorageArea('local');
    if (local?.get) {
        pending++;
        try {
            local.get([FB_PROFILE_POLICY.storageKey, FB_PROFILE_POLICY.isolatedAliasStorageKey], payload => {
                try { mergeFBProfilePolicyPayload(payload || {}); } finally { done(); }
            });
        } catch (e) { done(); }
    }

    const sync = getFBStorageArea('sync');
    if (sync?.get) {
        pending++;
        const baseKeys = [FB_PROFILE_POLICY.storageKey, FB_PROFILE_POLICY.isolatedAliasStorageKey, FB_PROFILE_POLICY.syncMetaKey];
        try {
            sync.get(baseKeys, payload => {
                try { mergeFBProfilePolicyPayload(payload || {}); } catch (e) {}
                const meta = payload?.[FB_PROFILE_POLICY.syncMetaKey];
                const trustedCount = Math.max(0, Number(meta?.trustedChunks) || 0);
                const aliasCount = Math.max(0, Number(meta?.aliasChunks) || 0);
                const chunkKeys = [];
                for (let i = 0; i < trustedCount; i++) chunkKeys.push(FB_PROFILE_POLICY.syncTrustedPrefix + i);
                for (let i = 0; i < aliasCount; i++) chunkKeys.push(FB_PROFILE_POLICY.syncAliasPrefix + i);
                if (!chunkKeys.length) {
                    done();
                    return;
                }
                try {
                    sync.get(chunkKeys, chunkPayload => {
                        try {
                            const merged = {
                                [FB_PROFILE_POLICY.storageKey]: [],
                                [FB_PROFILE_POLICY.isolatedAliasStorageKey]: []
                            };
                            for (let i = 0; i < trustedCount; i++) {
                                const chunk = chunkPayload?.[FB_PROFILE_POLICY.syncTrustedPrefix + i];
                                if (Array.isArray(chunk)) merged[FB_PROFILE_POLICY.storageKey].push(...chunk);
                            }
                            for (let i = 0; i < aliasCount; i++) {
                                const chunk = chunkPayload?.[FB_PROFILE_POLICY.syncAliasPrefix + i];
                                if (Array.isArray(chunk)) merged[FB_PROFILE_POLICY.isolatedAliasStorageKey].push(...chunk);
                            }
                            mergeFBProfilePolicyPayload(merged);
                        } finally { done(); }
                    });
                } catch (e) { done(); }
            });
        } catch (e) { done(); }
    }

    if (!pending) FB_PROFILE_POLICY.loaded = true;
};

const saveFBProfilePolicyCache = () => {
    try {
        if (FB_PROFILE_POLICY.savePending) return;
        FB_PROFILE_POLICY.savePending = true;
        addTimeout(() => {
            FB_PROFILE_POLICY.savePending = false;
            const trusted = Array.from(__fbTrustedProfileKeys)
                .filter(key => !isFBNeverTrustedProfileKey(key))
                .slice(0, FB_PROFILE_POLICY.maxKeys);
            const aliases = Array.from(__fbIsolatedAliasKeys).slice(0, FB_PROFILE_POLICY.maxKeys);
            const localPayload = {
                [FB_PROFILE_POLICY.storageKey]: trusted,
                [FB_PROFILE_POLICY.isolatedAliasStorageKey]: aliases
            };

            const local = getFBStorageArea('local');
            try { local?.set?.(localPayload, () => { try { void chrome.runtime?.lastError; } catch (e) {} }); } catch (e) {}

            const sync = getFBStorageArea('sync');
            if (!sync?.set || !sync?.get) return;
            const trustedChunks = chunkFBProfilePolicyKeys(trusted);
            const aliasChunks = chunkFBProfilePolicyKeys(aliases);
            try {
                sync.get(FB_PROFILE_POLICY.syncMetaKey, previousPayload => {
                    const previous = previousPayload?.[FB_PROFILE_POLICY.syncMetaKey] || {};
                    const data = {
                        [FB_PROFILE_POLICY.syncMetaKey]: {
                            version: FB_PROFILE_POLICY.cacheVersion,
                            trustedChunks: trustedChunks.length,
                            aliasChunks: aliasChunks.length
                        }
                    };
                    trustedChunks.forEach((chunk, index) => { data[FB_PROFILE_POLICY.syncTrustedPrefix + index] = chunk; });
                    aliasChunks.forEach((chunk, index) => { data[FB_PROFILE_POLICY.syncAliasPrefix + index] = chunk; });
                    sync.set(data, () => {
                        try { if (chrome.runtime?.lastError) return; } catch (e) {}
                        const stale = [FB_PROFILE_POLICY.storageKey, FB_PROFILE_POLICY.isolatedAliasStorageKey];
                        const oldTrusted = Math.max(0, Number(previous.trustedChunks) || 0);
                        const oldAliases = Math.max(0, Number(previous.aliasChunks) || 0);
                        for (let i = trustedChunks.length; i < oldTrusted; i++) stale.push(FB_PROFILE_POLICY.syncTrustedPrefix + i);
                        for (let i = aliasChunks.length; i < oldAliases; i++) stale.push(FB_PROFILE_POLICY.syncAliasPrefix + i);
                        try { sync.remove?.(stale, () => { try { void chrome.runtime?.lastError; } catch (e) {} }); } catch (e) {}
                    });
                });
            } catch (e) {}
        }, 350);
    } catch (e) {}
};

const isFBProfileKeyIsolatedForCurrentAccount = (key) => {
    try {
        const accountId = getCachedLoggedInFacebookAccountFbid(160000);
        if (accountId !== '100005050653554') return false;
        const normalized = normalizeFBProfileKey(key);
        return __fbIsolatedProfileKeys.has(normalized) || __fbIsolatedAliasKeys.has(normalized);
    } catch (e) { return false; }
};

const isFBProfileUrlIsolatedForCurrentAccount = (inputUrl = window.location.href) => {
    try {
        for (const key of getFBProfileKeysFromUrl(inputUrl)) {
            if (isFBProfileKeyIsolatedForCurrentAccount(key)) return true;
        }
    } catch (e) {}
    return false;
};

const isFBTrustedProfileRoute = (inputUrl = window.location.href) => {
    try {
        // v57: explicit protected/high-risk surfaces always beat learned or built-in trust.
        // This prevents pages such as /four3four from bypassing the post/link scanner.
        if (isCurrentSpecificUrlSurface(inputUrl) || isCurrentSpecificProfileSurface(inputUrl)) return false;

        const keys = getFBProfileKeysFromUrl(inputUrl);
        if (!keys.size) return false;
        for (const key of keys) if (isFBNeverTrustedProfileKey(key)) return false;
        for (const key of keys) if (FB_BUILTIN_TRUSTED_PROFILE_KEYS.has(key)) return true;

        // Unknown logged-in account at document-start: fail closed for learned profiles.
        const accountId = getCachedLoggedInFacebookAccountFbid(160000);
        if (!accountId) return false;
        for (const key of keys) {
            if (isFBProfileKeyIsolatedForCurrentAccount(key)) return false;
        }
        for (const key of keys) if (__fbTrustedProfileKeys.has(key)) return true;
    } catch (e) {}
    return false;
};

const isFBTrustedProfileTimelineSurface = (inputUrl = window.location.href) => {
    try {
        if (!isFBTrustedProfileRoute(inputUrl) || isFBProfileUrlIsolatedForCurrentAccount(inputUrl)) return false;
        const url = new URL(inputUrl, window.location.origin);
        if (url.pathname === '/profile.php') {
            const sk = String(url.searchParams.get('sk') || '').toLowerCase();
            return !sk || sk === 'timeline' || sk === 'posts';
        }
        const parts = (url.pathname || '/').split('/').filter(Boolean);
        if (parts.length <= 1) return true;
        const sub = String(parts[1] || '').toLowerCase();
        return sub === 'posts' || sub === 'timeline';
    } catch (e) { return false; }
};

const releaseFBTrustedTimelinePosts = (root = document) => {
    try {
        if (!isFBTrustedProfileTimelineSurface()) return false;
        document.documentElement?.classList.add('fb-trusted-profile-timeline-v50');
        const scanRoot = root?.querySelectorAll ? root : document;
        scrubFBBlockedStandaloneProfileAuthorsV325(scanRoot, 80);
        const selector = [
            'div[data-pagelet^="FeedUnit_"]:not(.fb-trusted-profile-post-v50)',
            'div[data-pagelet^="TimelineFeedUnit_"]:not(.fb-trusted-profile-post-v50)',
            // Author identity can hydrate after trust approval: inspect its first header link.
            'div[data-pagelet^="TimelineFeedUnit_"].fb-trusted-profile-post-v50:has([data-ad-rendering-role="profile_name"] h2 a[href], [data-ad-rendering-role="profile_name"] h3 a[href])',
            'div[data-pagelet^="FeedUnit_"].fb-trusted-profile-post-v50:has([data-ad-rendering-role="profile_name"] h2 a[href], [data-ad-rendering-role="profile_name"] h3 a[href])',
            '[role="feed"] > [role="article"]:not(.fb-trusted-profile-post-v50)',
            '[role="feed"] .fb-post-screening-v47',
            '[role="feed"] .fb-post-resume-screening-v60',
            '[role="feed"] .fb-post-banned',
            '[role="feed"] .fb-element-banned'
        ].join(',');
        const nodes = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.(selector)) nodes.push(scanRoot);
        scanRoot.querySelectorAll?.(selector).forEach(node => { if (nodes.length < 160) nodes.push(node); });
        const seen = new WeakSet();
        nodes.forEach(seed => {
            try {
                const post = getFBFeedUnitWrapper(seed) || seed;
                if (!post || seen.has(post)) return;
                seen.add(post);
                // Blocked post-author rules win even on otherwise trusted timelines.
                // Do not release an already banned unit or reapprove it on every mutation.
                if (isFBBlockedPrimaryPostAuthorV319(post)) {
                    if (!post.classList.contains('fb-post-banned')) {
                        banPostAfterScan(post, 'blocked primary post author v319 (trusted timeline)');
                    }
                    return;
                }
                const alreadyClean = post.classList?.contains('fb-trusted-profile-post-v50') &&
                    post.getAttribute?.('data-fb-v25-scan-complete') === 'trusted-profile-v50' &&
                    !post.matches?.('.fb-post-banned, .fb-element-banned, .fb-post-screening-v47, .fb-post-pending, .fb-post-scanning, .fb-post-expanding');
                if (alreadyClean) return;

                // Canonical posts under the trusted profile's feed cannot be notification or
                // comment panels. Avoid repeatedly reading ancestor/feed text to rediscover that.
                if (!post.closest?.('[role="feed"]') &&
                    (isNotificationPanelElement(post) || isFBCommentSurfaceElement(post))) return;
                const wasHardHidden = hasFBCleanerHardHideClass(post);
                if (wasHardHidden) clearFBCleanerHideStylesOnly(post);
                releaseFBFeedSlot(post);
                post.classList.remove(
                    'fb-post-banned', 'fb-element-banned', 'fb-group-suggestions-banned',
                    'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-post-screening-v47', 'fb-post-resume-screening-v60'
                );
                post.classList.add('fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed', 'fb-trusted-profile-post-v50');
                post.setAttribute('data-fb-v25-scan-complete', 'trusted-profile-v50');
                post.removeAttribute('data-fb-v47-screen-start');
                post.removeAttribute('data-fb-v31-cache-type');
                post.removeAttribute('data-fb-v31-cache-decision');
                post.style?.removeProperty('--fb-v47-screen-height');
                post.querySelectorAll?.([
                    '[role="article"]:not(.fb-trusted-profile-post-v50)',
                    '[role="article"].fb-post-banned',
                    '[role="article"].fb-element-banned',
                    '[role="article"].fb-post-screening-v47',
                    '[role="article"].fb-post-resume-screening-v60'
                ].join(',')).forEach(article => {
                    try {
                        const hidden = hasFBCleanerHardHideClass(article);
                        if (hidden) clearFBCleanerHideStylesOnly(article);
                        article.classList.remove('fb-post-banned', 'fb-element-banned', 'fb-post-screening-v47', 'fb-post-resume-screening-v60', 'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding');
                        article.classList.add('fb-post-approved', 'fb-trusted-profile-post-v50');
                    } catch (e) {}
                });
                try { __fbElementDecisionCache.delete(post); } catch (e) {}
                try { __fbPostHydrationState.delete(post); } catch (e) {}
            } catch (e) {}
        });
        return true;
    } catch (e) { return false; }
};

const isLikelyFBPersonProfileUrl = (inputUrl = '') => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        if (!/(^|\.)facebook\.com$/i.test(url.hostname || '')) return false;
        const keys = getFBProfileKeysFromUrl(url.href);
        if (!keys.size) return false;
        const first = String((url.pathname || '/').split('/').filter(Boolean)[0] || '').toLowerCase();
        return first === 'people' || first === 'profile.php' ||
               Array.from(keys).some(key => key.startsWith('id:') || key.startsWith('user:'));
    } catch (e) { return false; }
};

const findFBFriendCardForTrust = (link) => {
    try {
        if (!link?.closest || !isLikelyFBPersonProfileUrl(link.href || link.getAttribute?.('href') || '')) return null;
        const main = link.closest('[role="main"], main');
        if (!main) return null;
        const modern = link.closest('div.x78zum5.xdt5ytf.x12upk82');
        if (modern && modern !== main && !modern.querySelector('h1, [role="feed"], [role="navigation"]')) return modern;

        let node = link;
        let best = null;
        for (let depth = 0; node && node !== main && depth < 10; depth++, node = node.parentElement) {
            if (!node.matches?.('div, li, [role="listitem"], [role="row"]')) continue;
            if (node.querySelector?.('h1, [role="feed"], [role="navigation"], [data-pagelet="ProfileHeader"]')) break;
            const profileLinks = Array.from(node.querySelectorAll?.('a[href]') || [])
                .filter(anchor => isLikelyFBPersonProfileUrl(anchor.href || anchor.getAttribute?.('href') || ''));
            if (profileLinks.length >= 1 && profileLinks.length <= 4) best = node;
            if (profileLinks.length > 4) break;
        }
        return best;
    } catch (e) { return null; }
};

const learnFBTrustedProfilesFromFriendsSurface = (root = document) => {
    try {
        if (!isSupportedFriendListOwner()) return 0;
        const scanRoot = root?.querySelectorAll ? root : document;
        let scanBase = null;

        if (scanRoot === document) {
            scanBase = document.querySelector('[role="main"], main');
        } else if (scanRoot.nodeType === 1) {
            if (scanRoot.matches?.('[role="main"], main')) scanBase = scanRoot;
            else if (scanRoot.closest?.('[role="main"], main')) scanBase = scanRoot;
            else scanBase = scanRoot.querySelector?.('[role="main"], main') || null;
        }
        if (!scanBase) return 0;

        const links = [];
        if (scanBase.nodeType === 1 && scanBase.matches?.('a[href]')) links.push(scanBase);
        const descendants = scanBase.querySelectorAll?.('a[href]') || [];
        const maxLinks = scanRoot === document ? 1800 : 220;
        for (let i = 0; i < descendants.length && links.length < maxLinks; i++) links.push(descendants[i]);

        const cards = new Set();
        for (let i = 0; i < links.length && i < maxLinks; i++) {
            const card = findFBFriendCardForTrust(links[i]);
            if (card) cards.add(card);
        }

        let changed = 0;
        for (const card of cards) {
            const keys = getFBProfileKeysFromElement(card);
            if (!keys.size) continue;
            const hasIsolatedId = Array.from(keys).some(key => __fbIsolatedProfileKeys.has(key));
            if (hasIsolatedId) {
                keys.forEach(key => {
                    if (!__fbIsolatedAliasKeys.has(key)) {
                        __fbIsolatedAliasKeys.add(key);
                        changed++;
                    }
                });
            }
            keys.forEach(key => {
                // v57: never learn explicit high-risk/specific pages as trusted friends.
                if (isFBNeverTrustedProfileKey(key)) return;
                if (!__fbTrustedProfileKeys.has(key)) {
                    __fbTrustedProfileKeys.add(key);
                    changed++;
                }
            });
        }
        if (changed) saveFBProfilePolicyCache();
        return changed;
    } catch (e) { return 0; }
};

loadFBProfilePolicyCache();

// ===== HOME FEED ZERO-GLIMPSE GATE v23 =====
// Keep this narrow: home feed only. Profile/timeline pages have their own protections.
const isFBHomeFeedSurface = () => {
    try {
        const path = (location.pathname || '/').toLowerCase();
        const search = (location.search || '').toLowerCase();
        const host = (location.hostname || '').toLowerCase();
        if (!host.includes('facebook.com')) return false;
        return path === '/' || path === '/home.php' || (path === '/' && search.includes('sk=h_chr'));
    } catch (e) {
        return false;
    }
};

// v322: Dad receives ONLY the front-page outsider Page/Group header CTA rule.
// His trusted timelines, group pages, notifications and all other sites/routes
// must never inherit the strict account's cosmetic/identity filters.
const FB_DAD_HOME_FEED_CTA_ACCOUNT_IDS_V322 = new Set(['1267550854']);
const isFBDadHomeFeedCTAPolicyV322 = () => {
    try {
        return isFBHomeFeedSurface() && !isFBMessengerPath(window.location.href) &&
            FB_DAD_HOME_FEED_CTA_ACCOUNT_IDS_V322.has(getEarlyLoggedInFacebookAccountFbid());
    } catch (e) { return false; }
};

// v60: returning from a background tab gets a bounded recovery lane before the
// normal zero-glimpse screening gate rechecks recycled FeedUnits.
let __fbFeedResumeRecoveryActiveV60 = false;
let __fbFeedResumeRecoveryStartedAtV60 = 0;
let __fbFeedResumeLastMutationAtV60 = 0;
let __fbFeedResumeRecoveryTimerV60 = 0;
const FB_FEED_RESUME_MIN_MS_V60 = 900;
const FB_FEED_RESUME_MAX_MS_V60 = 2200;
const FB_FEED_RESUME_QUIET_MS_V60 = 320;

const isFBFeedResumeRecoveryActiveV60 = () => {
    try { return __fbFeedResumeRecoveryActiveV60 && !document.hidden; }
    catch (e) { return false; }
};

const updateFBHomeFeedGateClass = () => {
    try {
        if (!document.documentElement) return;
        syncFBEarlyFeedGateV311();
        syncFBEarlyNavPrehideV321(getEarlyLoggedInFacebookAccountFbid());
        document.documentElement.classList.toggle('fb-home-feed-unit-softgate-v23', isFBHomeFeedSurface());

        // v50: trusted own/Dad/friend timelines are native territory. They never enter
        // the one-shot post screening lane, preventing empty virtual slots and profile-post loss.
        const trustedTimeline = isFBTrustedProfileTimelineSurface(window.location.href);
        const messengerNative = isFBMessengerPath(window.location.href);
        const feedGateAllowed = !messengerNative && !trustedTimeline && !isFBSearchPagePath() &&
            !isCurrentSpecificUrlSurface() && !isFBNoPostScanUrl(window.location.href) &&
            !isFBFeedResumeRecoveryActiveV60();
        document.documentElement.classList.toggle('fb-messenger-native-v54', messengerNative);
        document.documentElement.classList.toggle('fb-feed-screening-gate-v46', feedGateAllowed);
        document.documentElement.classList.toggle('fb-trusted-profile-timeline-v50', trustedTimeline);
        if (trustedTimeline) releaseFBTrustedTimelinePosts(document);
        // A FeedUnit snapshot belongs to the home feed only; discard it on an SPA exit.
        if (!isFBHomeFeedSurface()) {
            clearFBNativeSkeletonSnapshotsV82('route-clear');
        }
    } catch (e) {}
};

updateFBHomeFeedGateClass();

// ===== SAFE ZERO-GLIMPSE BOOTSTRAP v2 =====
// This replaces the too-broad "hide feed until approved" idea.
// It does NOT hide the whole feed/page. It only prehides the Friends/Kaverit nav entry
// and, on friends-list surfaces, keeps unprocessed profile cards invisible until the scanner approves/bans them.

const updateFBFriendsSoftGate = () => {
    try {
        if (!document.documentElement) return;
        const strict = refreshFBElementHidingAccountScope();
        document.documentElement.classList.toggle('fb-friends-card-softgate-v2', strict && isFBFriendsSurfacePath());
        document.documentElement.classList.toggle('fb-own-friends-preview-softgate-v72', strict && isFBOwnProfileOverviewV72());
    } catch (e) {}
};

const injectFBSafeNoGlimpseBootstrap = () => {
    try {
        let style = document.getElementById('fb-safe-noglimpse-bootstrap-v2');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-safe-noglimpse-bootstrap-v2';
        }

        style.textContent = `
            /* v322: only hide navigation shortcut rows. Facebook notification links
               can point to /friends/?notif_id=... and MUST remain fully native. */
            html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]),
            html.fb-strict-element-hiding-v37 li.html-li:has(> div > div > div > a[href="https://www.facebook.com/friends/"]),
            html.fb-strict-element-hiding-v37 li:has(> div a[aria-label="Kaverit"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 li:has(> div a[aria-label="Friends"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 li:has(> div a[href^="/friends/"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] [role="listitem"]:has(a[aria-label="Kaverit"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] [role="listitem"]:has(a[aria-label="Friends"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] [role="listitem"]:has(a[href^="/friends/"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] li:has(a[aria-label="Kaverit"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] li:has(a[aria-label="Friends"][href*="/friends"]),
            html.fb-strict-element-hiding-v37 div[role="navigation"] li:has(a[href^="/friends/"]) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                position: absolute !important;
                left: -9999px !important;
                top: -9999px !important;
                width: 0 !important;
                min-width: 0 !important;
                max-width: 0 !important;
                height: 0 !important;
                min-height: 0 !important;
                max-height: 0 !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
                content-visibility: hidden !important;
            }

            /* v87: right-rail contacts get the same no-glimpse contract as feed cards.
               The rail starts covered until its own rows are screened. Thereafter, a newly
               hydrated contact/avatar row remains hidden until a local allow/block decision.
               Never apply this to Messenger, dialogs, the feed or Dad's account. */
            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) [data-pagelet="RightRail"]:not(.fb-contact-rail-ready-v87),
            /* v88: only genuine contact rails get the veil. The old :not(:has(RightRail))
               accidentally hid Facebook's unrelated bottom-left notification toast. */
            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) [role="complementary"]:not(:has([data-pagelet="RightRail"]))[aria-label*="Yhteystiedot" i]:not(.fb-contact-rail-ready-v87),
            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) [role="complementary"]:not(:has([data-pagelet="RightRail"]))[aria-label*="Contacts" i]:not(.fb-contact-rail-ready-v87) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }

            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) :is([data-pagelet="RightRail"], [role="complementary"]:has([data-pagelet="RightRail"]), [role="complementary"][aria-label*="Yhteystiedot" i], [role="complementary"][aria-label*="Contacts" i]) [role="button"]:has(img, svg image, i[data-visualcompletion="css-img"]):not(:has([role="button"] img, [role="button"] svg image, [role="button"] i[data-visualcompletion="css-img"])):not(.fb-contact-rail-approved-v87):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) :is([data-pagelet="RightRail"], [role="complementary"]:has([data-pagelet="RightRail"]), [role="complementary"][aria-label*="Yhteystiedot" i], [role="complementary"][aria-label*="Contacts" i]) [role="listitem"]:has(img, svg image, i[data-visualcompletion="css-img"]):not(:has([role="button"] img, [role="button"] svg image, [role="button"] i[data-visualcompletion="css-img"])):not(.fb-contact-rail-approved-v87):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-strict-element-hiding-v37.fb-home-feed-unit-softgate-v23:not(.fb-messenger-native-v54) :is([data-pagelet="RightRail"], [role="complementary"]:has([data-pagelet="RightRail"]), [role="complementary"][aria-label*="Yhteystiedot" i], [role="complementary"][aria-label*="Contacts" i]) a[href*="/messages/t/"]:not(.fb-contact-rail-approved-v87):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }

            /* Friends/profile cards: friends page only.
               v60: prehide the current card shell as soon as ANY profile-identity carrier exists.
               The final scanner still owns approve/ban decisions; this only closes the paint gap before
               absolute facebook.com URLs/url signatures finish hydrating. */
            html.fb-friends-card-softgate-v2 div.x78zum5.xdt5ytf.x12upk82:has(a[role="link"][href]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x78zum5.xdt5ytf.x12upk82:has([data-fbid], [data-profileid], [data-profile-id], [data-userid], [data-ownerid]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x78zum5.xdt5ytf.x12upk82:has([aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x78zum5.xdt5ytf.x12upk82:has(a[data-fbcleaner-urlsig*="facebook.com"]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x12upk82.xod5an3:has(a[role="link"][href]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x12upk82.xod5an3:has([data-fbid], [data-profileid], [data-profile-id], [data-userid], [data-ownerid]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x12upk82.xod5an3:has([aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 div.x12upk82.xod5an3:has(a[data-fbcleaner-urlsig*="facebook.com"]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            /* v72: structural fallbacks for FB's newer card markup without x12upk82. */
            html.fb-friends-card-softgate-v2 [role="main"] [role="listitem"]:has(a[href], [aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 [role="main"] [role="row"]:has(a[href], [aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 [role="main"] div:has(> [aria-label*="Lisää vaihtoehtoja kaverille" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-friends-card-softgate-v2 [role="main"] div:has(> [aria-label*="More options for friend" i]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-own-friends-preview-softgate-v72 [role="main"] [data-pagelet*="ProfileAppSection" i] [role="listitem"]:has(a[href]):not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned),
            html.fb-own-friends-preview-softgate-v72 [role="main"] .fb-own-friends-preview-card-v72:not(.fb-profile-card-approved):not(.fb-profile-card-banned):not(.fb-element-banned) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }

            html.fb-friends-card-softgate-v2 div.x78zum5.xdt5ytf.x12upk82.fb-profile-card-approved,
            html.fb-friends-card-softgate-v2 div.x12upk82.xod5an3.fb-profile-card-approved,
            html.fb-friends-card-softgate-v2 [role="main"] [role="listitem"].fb-profile-card-approved,
            html.fb-friends-card-softgate-v2 [role="main"] [role="row"].fb-profile-card-approved,
            html.fb-own-friends-preview-softgate-v72 [role="main"] .fb-own-friends-preview-card-v72.fb-profile-card-approved {
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
            }
        `;

        if (!style.isConnected) {
            (document.head || document.documentElement).appendChild(style);
        }
    } catch (e) {}
};

const releaseFBFriendsSoftGateV2Soon = () => {
    try {
        addTimeout(() => {
            try {
                // v22: do not fail-open while still on a friends-list surface.
                // The scanner should approve safe cards and hard-hide banned cards instead.
                if (document.documentElement && !isFBFriendsSurfacePath()) {
                    document.documentElement.classList.remove('fb-friends-card-softgate-v2');
                }
            } catch (e) {}
        }, 1800);
    } catch (e) {
        try {
            setTimeout(() => {
                if (document.documentElement && !isFBFriendsSurfacePath()) document.documentElement.classList.remove('fb-friends-card-softgate-v2');
            }, 1800);
        } catch (ignored) {}
    }
};

updateFBFriendsSoftGate();
injectFBSafeNoGlimpseBootstrap();
releaseFBFriendsSoftGateV2Soon();
[80, 220, 520, 1100].forEach(delay => addTimeout(() => {
    try {
        if (!(isFBFriendsSurfacePath() || isFBOwnProfileOverviewV72())) return;
        refreshAccountScopedFilters();
        updateFBFriendsSoftGate();
        refreshFBFriendsIdentityAttributeObserverV61();
        if (__fbStrictAccountEnabled) scrubBlockedFriendAndContactCards(document);
    } catch (e) {}
}, delay));

// v320: recognize native reactions lists, including the single-visible-person
// variant whose row offers "Add Friend" instead of "Message". Do NOT recognize
// dialogs just because somebody's name appears with the word "like": notifications
// and comments share those signals. A reaction-badge-on-avatar row is distinct.
const FB_REACTION_AVATAR_LINK_SELECTOR_V320 =
    'div[data-visualcompletion="ignore-dynamic"] > [aria-disabled] a[href*="facebook.com/"][aria-label]';
const FB_REACTION_ROW_SELECTOR_V320 =
    'div[data-visualcompletion="ignore-dynamic"]:has(> [aria-disabled]):has(a[href*="facebook.com/"][aria-label] img[width="16"][height="16"])';

const isFBCapturedReactionAvatarV320 = (link) => {
    try {
        if (!link?.matches?.('a[href*="facebook.com/"][aria-label]')) return false;
        // Reaction badge is the small icon rendered inside this person's avatar link.
        if (!link.querySelector('img[width="16"][height="16"]')) return false;
        const label = normalizeFBText(link.getAttribute('aria-label') || '').toLowerCase();
        return /(?:\breacted\b|\bliked\b|\bloved\b|\bcare\b|\baha\b|\bwow\b|\bangry\b|\bsad\b|\bihastui\b|\btykk[aä]si\b|\breagoi\b|\bh[aä]mm[aä]styi\b|\bsuuttui\b|\bnauroi\b)/i.test(label);
    } catch (e) { return false; }
};

// v43/v320: authoritative reaction/likes dialog classifier.
const isFBLikesOverlayDialog = (dialog) => {
    try {
        if (!dialog || !dialog.isConnected || !dialog.querySelectorAll) return false;
        if (isNotificationPanelElement(dialog) || isFBActiveCommentOverlay(dialog)) return false;

        const profileLinks = dialog.querySelectorAll('a[href*="facebook.com/"]');
        if (!profileLinks.length) return false;

        // Strong positive signature of the captured React reaction row, including
        // one-person dialogs with no Message button or human-readable heading.
        for (const link of dialog.querySelectorAll(FB_REACTION_AVATAR_LINK_SELECTOR_V320)) {
            if (isFBCapturedReactionAvatarV320(link)) return true;
        }

        if (profileLinks.length < 2) return false;
        const hasMessageAction = !!dialog.querySelector('[aria-label="Viesti"], [aria-label="Message"], [role="button"][aria-label*="viesti" i], [role="button"][aria-label*="message" i]');
        const hasReactionControl = !!dialog.querySelector('[aria-label*="reaction" i], [aria-label*="reaktio" i], [aria-label*="like" i], [aria-label*="tykkä" i]');
        const headingText = Array.from(dialog.querySelectorAll('[role="heading"], h1, h2, h3'))
            .slice(0, 6)
            .map(el => String(el.textContent || ''))
            .join(' ')
            .toLowerCase();
        const headingLooksRight = /reaction|reacted|likes|people who|reaktio|tykkä|kaikki/.test(headingText);

        return (hasMessageAction && (hasReactionControl || headingLooksRight)) ||
               (hasReactionControl && headingLooksRight);
    } catch (e) {
        return false;
    }
};

const markFBLikesOverlayDialogs = () => {
    try {
        const dialogs = document.querySelectorAll('[role="dialog"]');
        let marked = 0;
        for (let i = 0; i < dialogs.length && i < 12; i++) {
            const dialog = dialogs[i];
            const active = isFBLikesOverlayDialog(dialog);
            dialog.classList.toggle('fb-likes-overlay-dialog-v43', active);
            if (active) marked++;
        }
        return marked;
    } catch (e) {
        return 0;
    }
};

// ===== LIKES / REACTIONS OVERLAY SOFTGATE v5 =====
// Narrow softgate: only compact profile rows inside reaction/likes dialogs are hidden while being scanned.
// Safe rows are approved immediately. Banned rows stay hard-hidden. The gate auto-releases to avoid blank overlays.
const injectFBLikesOverlaySoftGateCSS = () => {
    try {
        let style = document.getElementById('fb-likes-overlay-softgate-style-v5');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-likes-overlay-softgate-style-v5';
        }

        style.textContent = `
            /* v320: zero-glimpse for the reaction-avatar row captured in the popup.
               This structural gate is present at document-start, BEFORE the dialog gets
               a JS marker. Notifications lack the [aria-disabled] avatar + 16px badge
               combination, so no notification list or whole dialog is concealed. */
            [role="dialog"] ${FB_REACTION_ROW_SELECTOR_V320}:not(.fb-likes-overlay-row-approved):not(.fb-likes-overlay-row-banned):not(.fb-element-banned) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }

            html.fb-likes-overlay-softgate-v5 [role="dialog"].fb-likes-overlay-dialog-v43 div[data-visualcompletion="ignore-dynamic"]:has(a[href*="facebook.com/"]):not(.fb-likes-overlay-row-approved):not(.fb-likes-overlay-row-banned):not(.fb-element-banned) {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }

            [role="dialog"] .fb-likes-overlay-row-banned,
            [role="dialog"] .fb-likes-overlay-row-banned * {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                position: absolute !important;
                left: -9999px !important;
                top: -9999px !important;
                width: 0 !important;
                min-width: 0 !important;
                max-width: 0 !important;
                height: 0 !important;
                min-height: 0 !important;
                max-height: 0 !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
                content-visibility: hidden !important;
            }
        `;

        if (!style.isConnected) {
            (document.head || document.documentElement).appendChild(style);
        }
    } catch (e) {}
};

const activateFBLikesOverlaySoftGate = () => {
    try {
        injectFBLikesOverlaySoftGateCSS();
        if (!markFBLikesOverlayDialogs()) {
            document.documentElement?.classList.remove('fb-likes-overlay-softgate-v5');
            return false;
        }

        document.documentElement?.classList.add('fb-likes-overlay-softgate-v5');
        const release = () => document.documentElement?.classList.remove('fb-likes-overlay-softgate-v5');
        addTimeout(release, 650);
        addTimeout(release, 1200);
        return true;
    } catch (e) {
        return false;
    }
};

injectFBLikesOverlaySoftGateCSS();

// ENHANCED: Inject CSS immediately for instant hiding - REMOVED body visibility hidden to prevent white screen
// UPDATED: Re-added broad default hiding to prevent flashes, only show approved posts
const injectInlineCSS = () => {
    try {
        devLog('Injecting inline CSS with instant search hiding and anti-flashing');
        let style = document.getElementById('fb-inline-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-inline-style';
        }
        style.textContent = `
        /* INSTANT SEARCH HIDING - real /search/ results only.
           Keep this scoped under [role="main"] so Facebook's native top-left search dropdown
           in the banner keeps its own layout and does not need artificial approval/protection. */
        body.is-search-page [role="main"] [role="article"]:not(.fb-search-approved),
        body.is-search-page [role="main"] li[role="row"]:not(.fb-search-approved),
        body.is-search-page [role="main"] a[aria-describedby]:not(.fb-search-approved),
        body.is-search-page [role="main"] div[role="option"]:not(.fb-search-approved),
        body.is-search-page [role="main"] div[data-testid="search-result"]:not(.fb-search-approved),
        body.is-search-page [role="main"] div[role="presentation"] a:not(.fb-search-approved) {
            visibility: hidden !important;
            opacity: 0 !important;
            display: none !important;
            pointer-events: none !important;
        }

        /* Show only approved real /search/ page results. */
        body.is-search-page [role="main"] [role="article"].fb-search-approved,
        body.is-search-page [role="main"] li[role="row"].fb-search-approved,
        body.is-search-page [role="main"] a[aria-describedby].fb-search-approved,
        body.is-search-page [role="main"] div[role="option"].fb-search-approved,
        body.is-search-page [role="main"] div[data-testid="search-result"].fb-search-approved,
        body.is-search-page [role="main"] div[role="presentation"] a.fb-search-approved {
            visibility: visible !important;
            opacity: 1 !important;
            display: block !important;
            pointer-events: auto !important;
        }

        /* Permanently hide banned search results */
        .fb-search-banned {
            visibility: hidden !important;
            display: none !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
        }

        /* Permanently hide banned posts and elements */
        .fb-post-banned,
        .fb-element-banned {
            visibility: hidden !important;
            display: none !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
        }

        /* v49: Facebook can keep a virtualized feed slot at the banned post's old
           media height even after the inner FeedUnit is display:none or removed.
           Collapse the safe one-post slot as well; JS releases this class whenever
           Facebook recycles that slot for a newly approved post. */
        /* v50 trusted profile timelines: JS removes stale scanner state; this CSS is the
           paint-time safety net so a recycled approved profile post cannot remain transparent. */
        html.fb-trusted-profile-timeline-v50 [role="feed"] .fb-trusted-profile-post-v50,
        html.fb-trusted-profile-timeline-v50 [role="feed"] .fb-post-approved,
        html.fb-trusted-profile-timeline-v50 div[data-pagelet^="TimelineFeedUnit_"].fb-post-approved,
        html.fb-trusted-profile-timeline-v50 div[data-pagelet^="FeedUnit_"].fb-post-approved {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            position: static !important;
            left: auto !important;
            top: auto !important;
            width: auto !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            content-visibility: visible !important;
        }

        /* v63: geometry-preserving no-glimpse hydration gate.
           Keep Facebook's virtualized slot at its native size while hiding its contents.
           Collapsing every pending slot to 1px made the feed continuously reflow as cards
           were approved, which fought Facebook's scroll anchoring and caused visible jank. */
        .fb-native-post-hydrating-v52:not(.fb-feed-slot-banned-v49):not(.fb-post-approved[data-fb-v25-scan-complete="1"]),
        html.fb-trusted-profile-timeline-v50 [role="feed"] .fb-native-post-hydrating-v52:not(.fb-feed-slot-banned-v49):not(.fb-post-approved[data-fb-v25-scan-complete="1"]) {
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        /* v64 fail-safe: legacy parent-slot markers are bookkeeping only and may never hide UI. */
        .fb-feed-slot-screening-v51:not(.fb-feed-slot-banned-v49),
        .fb-feed-slot-hydrating-v52:not(.fb-feed-slot-banned-v49) {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
        }

        /* v65 trusted timelines are native territory: leave Facebook's loading skeletons alone. */

        .fb-feed-slot-banned-v49 {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            width: 0 !important;
            height: 0 !important;
            min-width: 0 !important;
            min-height: 0 !important;
            max-width: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            overflow: hidden !important;
            content-visibility: hidden !important;
        }

        /* ANTI-FLASHING: Hide critical elements by default immediately with content-visibility */
        html.fb-strict-element-hiding-v37 div[aria-label="People You May Know"],
        html.fb-strict-element-hiding-v37 div[aria-label="Ihmisiä, jotka saatat tuntea"],
        html.fb-strict-element-hiding-v37 [role="article"]:has([aria-label="Liity ryhmään"]):has([aria-label*="Poista ehdotettu ryhmä"]),
        html.fb-strict-element-hiding-v37 [role="article"]:has([aria-label="Join group"]):has([aria-label*="Remove suggested group"]),
        html.fb-strict-element-hiding-v37 [role="article"]:has([aria-label="Liity ryhmään"]):has(a[href*="/groups/"]),
        html.fb-strict-element-hiding-v37 [role="article"]:has([aria-label="Join group"]):has(a[href*="/groups/"]),
        html.fb-strict-element-hiding-v37 div[aria-label="Sinulle ehdotettua"]:has([aria-label="Liity ryhmään"]),
        html.fb-strict-element-hiding-v37 div[aria-label="Suggested for you"]:has([aria-label="Join group"]),
        html.fb-strict-element-hiding-v37 div[role="none"].x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.xl56j7k.x6s0dn4.xozqiw3.x1q0g3np.x14ldlfn.x1b1wa69.xws8118.x5fzff1.x972fbf.x10w94by.x1qhh985.x14e42zd.x9f619.x1qhmfi1.x1r1pt67.x7at6mh.xkde5i4,
        html.fb-strict-element-hiding-v37 div[role="none"]:has(svg[viewBox="0 0 16 16"] path[d^="M6.938 5.647"]),
        html.fb-strict-element-hiding-v37 a[href="https://www.facebook.com/friends/suggestions/"],
        html.fb-strict-element-hiding-v37 div[aria-label="Näytä suosituksia"],
        html.fb-strict-element-hiding-v37 [aria-label="Näytä suositukset"],
        html.fb-strict-element-hiding-v37 [role="button"][aria-label="Näytä suositukset"],
        /* v19: zero-glimpse hide the Finnish "Remove from friends" menu item.
           html.fb-strict-element-hiding-v37 Facebook exposes this dropdown as role="menuitem" with a specific remove-person SVG,
           html.fb-strict-element-hiding-v37 so hide by structure/icon before JS text scanning gets a paint chance. */
        html.fb-strict-element-hiding-v37 div[role="menuitem"]:has(svg path[d^="M9.248 1a4.248"]),
        html.fb-strict-element-hiding-v37 div[role="menuitem"]:has(svg path[d*="18.78 17.72"]),
        html.fb-strict-element-hiding-v37 a[aria-label="Meta AI"],
        html.fb-strict-element-hiding-v37 div[aria-label="Meta AI"],
        html.fb-strict-element-hiding-v37 a[href="/Meta AI/"],
        html.fb-strict-element-hiding-v37 li:has(a[aria-label="Kaverit"][href*="/friends"]),
        html.fb-strict-element-hiding-v37 li:has(a[aria-label="Friends"][href*="/friends"]),
        html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]),
        html.fb-strict-element-hiding-v37 div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12 2.5a9.5"]),
        html.fb-strict-element-hiding-v37 div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12%202.5a9.5"]),
        html.fb-strict-element-hiding-v37 a[aria-label="Näytä kaikki"] > span.x193iq5w.xeuugli.x13faqbe,
        /* More specific Meta AI selectors */
        html.fb-strict-element-hiding-v37 a[aria-label="Meta AI"],
        html.fb-strict-element-hiding-v37 div[aria-label="Meta AI"],
        html.fb-strict-element-hiding-v37 span[aria-label="Meta AI"],
        /* v20: Meta AI refresh-time sprite fallback, narrowed to the 36px shortcut row.
           html.fb-strict-element-hiding-v37 The same 7Md5shK5dH8.webp sprite is reused by harmless profile-header controls
           html.fb-strict-element-hiding-v37 (for example the "Näytä kaikki" friend-strip button at 16px), so do NOT hide the raw sprite globally. */
        html.fb-strict-element-hiding-v37 div.html-div[style*="--x-rowGap"]:has(i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"]),
        html.fb-strict-element-hiding-v37 div.x9f619.x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.x1qughib.x6s0dn4.xozqiw3.x1q0g3np:has(i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"]),
        /* Meta AI contact links */
        html.fb-strict-element-hiding-v37 a[href*="/messages/t/36327,2227039302/"],
        html.fb-strict-element-hiding-v37 a[href*="messages/t/36327"],
        /* Friends-related links */
        html.fb-strict-element-hiding-v37 li.html-li:has(> div > div > div > a[href*="meta.ai"]), html.fb-strict-element-hiding-v37 a[href="/Meta AI/"], html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]),
        html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]), html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][aria-label="Kaverit"]), html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][aria-label="Friends"]),
        html.fb-strict-element-hiding-v37 img[src*="w5I9ktz_3Ib.png"],
        html.fb-strict-element-hiding-v37 li.x1iyjqo2.xmlsiyf.x1hxoosp.x1l38jg0.x1awlv9s.x1i64zmx.x1gz44f,
        html.fb-strict-element-hiding-v37 .x1us19tq > div:nth-child(1) > div:nth-child(1) > ul:nth-child(1) > li:nth-child(2) > div:nth-child(1) > a:nth-child(1),
        html.fb-strict-element-hiding-v37 div.x1i10hfl:nth-child(13),
        html.fb-strict-element-hiding-v37 div.x1i10hfl:nth-child(13) > div:nth-child(1),
        html.fb-strict-element-hiding-v37 div.x1i10hfl:nth-child(13) > div:nth-child(2),
        html.fb-strict-element-hiding-v37 div.x1i10hfl:nth-child(13) > div:nth-child(3),
        html.fb-strict-element-hiding-v37 .x6s0dn4.x1obq294.x5a5i1n:has(.x1gslohp > span:empty),
        html.fb-strict-element-hiding-v37 svg[aria-label="Meta AI:n profiilikuva"],
        html.fb-strict-element-hiding-v37 svg[aria-label*="Meta AI profile"],
        html.fb-strict-element-hiding-v37 div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12%202.5a9.5"]),
        html.fb-strict-element-hiding-v37 div.x1gefphp.xf7dkkf.x1l90r2v.xv54qhq.xyamay9.x1e56ztr.x78zum5.x9f619.x1olyfxc.x15x8krk.xde0f50.x5a5i1n.x1obq294.x6s0dn4:nth-of-type(6),
        html.fb-strict-element-hiding-v37 .xjkvuk6.x1iorvi4.x1qughib.x78zum5.x6s0dn4,
        html.fb-strict-element-hiding-v37 .x1vjfegm.x1iyjqo2,
        html.fb-strict-element-hiding-v37 div.x1a02dak:nth-child(3) > div:nth-child(1),
        html.fb-strict-element-hiding-v37 div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2) > div:nth-child(1),
        html.fb-strict-element-hiding-v37 div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(1),
        html.fb-strict-element-hiding-v37 .x1ye3gou.x1120s5i.xn6708d.xz9dl7a.x1qughib.x1q0g3np.x78zum5,
        html.fb-strict-element-hiding-v37 .xbbxn1n.xwxc41k.xxbr6pl.x1p5oq8j.xl56j7k.xdt5ytf.x78zum5.x6s0dn4.x1mh8g0r.xat24cr.x11i5rnm.xdj266r.html-div,
        html.fb-strict-element-hiding-v37 .x1exxf4d.x1y71gwh.x1nb4dca.xu1343h.x1lq5wgf.xgqcy7u.x30kzoy.x9jhf4c.x13fuv20.xu3j5b3.x1q0q8m5.x26u7qi.x178xt8z.xm81vs4.xso031l.xy80clv.xev17xk.x1xmf6yo,
        /* ENHANCED: All PYMK selectors for instant hiding */
        html.fb-strict-element-hiding-v37 .xquyuld.x10wlt62.x6ikm8r.xh8yej3.x9f619.xt3gfkd.xu5ydu1.xdney7k.x1qpq9i9.x1jx94hy.x1ja2u2z.x1n2onr6,
        html.fb-strict-element-hiding-v37 .x1xmf6yo.xev17xk.xy80clv.xso031l.xm81vs4.x178xt8z.x26u7qi.x1q0q8m5.xu3j5b3.x13fuv20.x9jhf4c.x30kzoy.xgqcy7u.x1lq5wgf.xu1343h.x1nb4dca.x1y71gwh.x1exxf4d,
        html.fb-strict-element-hiding-v37 svg[viewBox="0 0 112 112"][width="112"][height="112"].xfx01vb.x1lliihq.x1tzjh5l.x1k90msu.x2h7rmj.x1qfuztq,
        html.fb-strict-element-hiding-v37 div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.x6s0dn4.x78zum5.xdt5ytf.xl56j7k.x1p5oq8j.x64bnmy.xwxc41k.x13jy36j,
        html.fb-strict-element-hiding-v37 div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x8cjs6t.x13fuv20.x178xt8z,
        html.fb-strict-element-hiding-v37 div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo {
            visibility: hidden !important; /* Instantly make elements invisible */
            display: none !important; /* Fully remove them */
            opacity: 0 !important; /* Triple-layer hiding */
            pointer-events: none !important; /* Prevent interaction */
            content-visibility: hidden !important; /* Prevent rendering until shown */
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
        }
        /* Additional aggressive hiding for persistent elements */
        html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]),
        html.fb-strict-element-hiding-v37 a[aria-label="Meta AI"],
        html.fb-strict-element-hiding-v37 div[aria-label="Meta AI"] {
            visibility: hidden !important;
            display: none !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
            content-visibility: hidden !important; /* Anti-flashing */
        }
        /* v45: do not paint a veil merely because a nested Facebook article lacks our
           approval class. Facebook frequently replaces inner [role=article] nodes after the
           canonical FeedUnit has already been approved. The veil is now driven only by the
           explicit .fb-post-screening-v47 state on the canonical post wrapper below. */

        /* v25.4.27 surgical-r5: keep native FB interaction islands alive inside approved posts.
           This is deliberately scoped to approved, non-banned posts and dialogs/menus, so blocked
           feed items still stay dead while Like/Comment/Share hover behavior stays native. */
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [role="button"]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) a[role="link"]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Tykkää" i]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Like" i]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Kommentoi" i]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Comment" i]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Jaa" i]:not(.fb-element-banned):not(.fb-post-banned),
        .fb-post-approved:not(.fb-post-banned):not(.fb-element-banned) [aria-label*="Share" i]:not(.fb-element-banned):not(.fb-post-banned),
        [role="dialog"] [role="button"]:not(.fb-element-banned):not(.fb-likes-overlay-row-banned),
        [role="dialog"] [role="menuitem"]:not(.fb-element-banned):not(.fb-likes-overlay-row-banned),
        [role="menu"] [role="menuitem"]:not(.fb-element-banned):not(.fb-likes-overlay-row-banned),
        [role="dialog"] [aria-label*="Tykkää" i]:not(.fb-element-banned):not(.fb-likes-overlay-row-banned),
        [role="dialog"] [aria-label*="Like" i]:not(.fb-element-banned):not(.fb-likes-overlay-row-banned) {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
        }

        /* v45: wrapper screening is also explicit-state only. This prevents a newly hydrated
           child/wrapper from receiving a second independent white layer after its canonical
           FeedUnit was already approved. */

        html.fb-home-feed-unit-softgate-v23 div[data-pagelet^="FeedUnit_"].fb-feed-unit-approved,
        html.fb-home-feed-unit-softgate-v23 div[data-pagelet^="FeedUnit_"].fb-post-approved,
        html.fb-home-feed-unit-softgate-v23 div[data-pagelet^="TimelineFeedUnit_"].fb-feed-unit-approved,
        html.fb-home-feed-unit-softgate-v23 div[data-pagelet^="TimelineFeedUnit_"].fb-post-approved {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
        }

        /* v65: Join/Follow/Suggested posts are no longer hidden by brittle Facebook class-shape
           selectors. Every undecided canonical post is already behind the generic no-glimpse
           gate below, then the mutation-local scanner makes the terminal allow/ban decision. */

        /* v54: full-page Messenger hard immunity.
           Facebook uses role=article for message groups. Any stale feed-screening state must
           be visually neutralized immediately while JS removes it. Keep the allow-list tiny:
           only top-navigation Friends/Meta-AI shortcuts and explicitly hidden inbox rows are
           handled elsewhere. */
        html.fb-messenger-native-v54 [role="main"] .fb-post-screening-v47,
        html.fb-messenger-native-v54 [role="main"] .fb-post-pending,
        html.fb-messenger-native-v54 [role="main"] .fb-post-scanning,
        html.fb-messenger-native-v54 [role="main"] .fb-post-expanding,
        html.fb-messenger-native-v54 [role="main"] .fb-post-banned,
        html.fb-messenger-native-v54 [role="main"] [role="article"].fb-element-banned,
        html.fb-messenger-native-v54 [role="main"] .fb-feed-slot-screening-v51,
        html.fb-messenger-native-v54 [role="main"] .fb-feed-slot-hydrating-v52,
        html.fb-messenger-native-v54 [role="main"] .fb-native-post-hydrating-v52,
        html.fb-messenger-native-v54 [role="main"] .fb-feed-slot-banned-v49 {
            display: revert !important;
            position: static !important;
            left: auto !important;
            top: auto !important;
            width: auto !important;
            height: auto !important;
            min-width: 0 !important;
            min-height: 0 !important;
            max-width: none !important;
            max-height: none !important;
            margin: revert !important;
            padding: revert !important;
            border: revert !important;
            overflow: visible !important;
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
            contain: none !important;
            isolation: auto !important;
            transition: revert !important;
            animation: revert !important;
        }

        html.fb-messenger-native-v54 [role="main"] .fb-post-screening-v47 > * {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            transition: revert !important;
            animation: revert !important;
        }

        /* v326: Messenger top-nav only. Hide the complete native Friends tile,
           including its LI, hover target and tooltip — never conversation links.
           The document-start v321 selector already handles the same exact LI. */
        html.fb-messenger-native-v54.fb-nav-early-prehide-v321 [role="banner"] li:has(> span > div > a[role="link"][href="/friends/"][aria-label="Kaverit"]),
        html.fb-messenger-native-v54.fb-nav-early-prehide-v321 [role="banner"] li:has(> span > div > a[role="link"][href="/friends/"][aria-label="Friends"]),
        html.fb-messenger-native-v54.fb-nav-early-prehide-v321 [role="banner"] li:has(> span > div > a[role="link"][href="/friends/"]) {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
        }

        /* v25.4.25: Notifications are sacred territory.
           The global post/search gates must never hide notification rows in the top-right popup
           or the full notifications page. JS also adds fb-post-approved to these rows. */
        .fb-notifications-protected,
        .fb-notifications-protected [role="article"],
        .fb-notifications-protected [role="listitem"],
        .fb-notifications-protected [role="row"],
        .fb-notifications-protected li,
        .fb-notifications-protected a,
        .fb-notifications-protected img {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
            transition: none !important;
            animation: none !important;
        }

        /* v33 comments / notification-opened post hard immunity.
           Facebook renders comments as role="article", so the global feed prehide must not
           collapse comment rows or notification-opened post surfaces. JS also removes any old
           hard-hide classes/inline styles from these nodes. */
        html.fb-native-post-noscan-v33 [role="main"] [role="article"]:not(:where([role="feed"] *, :is(div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]), :is(div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]) *)),
        html.fb-native-post-noscan-v33 [role="dialog"] [role="article"],
        html.fb-native-post-noscan-v33 [data-pagelet="MediaViewer_Sidebar"] [role="article"],
        html.fb-native-post-noscan-v33 [data-pagelet="TahoeRightRail"] [role="article"],
        html.fb-comment-url-immunity-v33 [role="dialog"] [role="article"],
        html.fb-comment-url-immunity-v33 [data-pagelet="MediaViewer_Sidebar"] [role="article"],
        html.fb-comment-url-immunity-v33 [data-pagelet="TahoeRightRail"] [role="article"],
        [role="dialog"] [role="article"],
        [role="dialog"] [aria-label*="comment" i],
        [role="dialog"] [aria-label*="komment" i],
        [role="dialog"] [aria-label*="reply" i],
        [role="dialog"] [aria-label*="vastaa" i],
        [aria-label*="comment" i] [role="article"],
        [aria-label*="komment" i] [role="article"],
        [title*="comment" i] [role="article"],
        [title*="komment" i] [role="article"],
        [data-testid*="comment" i] [role="article"],
        [role="article"] [role="article"],
        .fb-comments-protected {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
            transition: none !important;
            animation: none !important;
        }

        .fb-comments-protected * {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
            transition: none !important;
            animation: none !important;
        }

        /* v63 CSS-FIRST NO-GLIMPSE GATE.
           Undecided FeedUnits remain fully invisible, but their native layout box is preserved.
           This keeps the safety boundary while avoiding the 1px collapse/expand cycle that made
           Facebook's virtualized feed reflow and stutter during ordinary scrolling. */
        html.fb-feed-screening-gate-v46 [role="feed"] div[aria-posinset]:not(.fb-native-skeleton-visible-v65):not(:has(.fb-native-skeleton-visible-v65)):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]),
        html.fb-feed-screening-gate-v46 div[data-pagelet^="FeedUnit_"]:not(.fb-native-skeleton-visible-v65):not(:has(.fb-native-skeleton-visible-v65)):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]),
        html.fb-feed-screening-gate-v46 div[data-pagelet^="TimelineFeedUnit_"]:not(.fb-native-skeleton-visible-v65):not(:has(.fb-native-skeleton-visible-v65)):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]),
        html.fb-feed-screening-gate-v46 [role="feed"] > [role="article"]:not(.fb-native-skeleton-visible-v65):not(:has(.fb-native-skeleton-visible-v65)):not(.fb-post-approved):not(.fb-feed-unit-approved):not(.fb-post-banned):not(.fb-element-banned):not([data-fb-v25-scan-complete="1"]),
        .fb-post-screening-v47:not([data-fb-v25-scan-complete="1"]):not(.fb-post-banned):not(.fb-element-banned) {
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        .fb-post-screening-v47:not([data-fb-v25-scan-complete="1"]):not(.fb-post-banned):not(.fb-element-banned) > * {
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        /* v76: On the home feed, rely on the v63 geometry-preserving no-glimpse gate.
           Do NOT shrink pending FeedUnits or aria-posinset posts to 1px. Those height
           changes fought Facebook's scroll anchoring when posts were approved/banned.
           The native skeleton lane (v68) retains its own layout and loading paint. */
        /* A nested approved article does not always stamp the surrounding FeedUnit.
           Reveal the OUTER shell without imposing dimensions on Facebook's layout;
           otherwise the v63 gate can keep a fully approved post invisible. */
        html.fb-home-feed-unit-softgate-v23.fb-feed-screening-gate-v46:not(.fb-comment-overlay-active-v35) div[data-pagelet^="FeedUnit_"]:not(.fb-post-banned):not(.fb-element-banned):not(.fb-feed-unit-approved):not(.fb-post-approved):has([role="article"].fb-post-approved, [aria-posinset].fb-post-approved) {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
        }

        /* v78: an undecided OUTER FeedUnit may contain a nested post that has been
           positively classified as a pure skeleton. Only in that case release the
           outer visual gate so Facebook's real loading placeholder can paint.
           Nothing is made visible without the explicit native-skeleton class. */
        html.fb-feed-screening-gate-v46 [role="feed"] div[aria-posinset]:has(.fb-native-skeleton-visible-v65),
        html.fb-feed-screening-gate-v46 div[data-pagelet^="FeedUnit_"]:has(.fb-native-skeleton-visible-v65),
        html.fb-feed-screening-gate-v46 div[data-pagelet^="TimelineFeedUnit_"]:has(.fb-native-skeleton-visible-v65) {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: none !important;
        }

        /* v68: pure Facebook loading skeletons keep their native geometry AND native paint.
           v67 made these shells transparent, which turned a normal loading card into a giant
           unexplained white gap. Real post content is still no-glimpse screened as soon as it
           exists; this lane applies only while the post is genuinely hydration-only. */
        html.fb-feed-screening-gate-v46 .fb-native-skeleton-visible-v65,
        html.fb-specific-url-noglimpse-v26 .fb-native-skeleton-visible-v65,
        .fb-native-skeleton-visible-v65 {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        /* Patch 1's generated 300px placeholder was itself the visible empty post slot. */
        .fb-post-screening-v47::after {
            content: none !important;
            display: none !important;
        }

        /* v60 background-resume lane: keep undecided posts visually hidden without
           collapsing their native geometry while Facebook reconstructs a foreground tab. */
        .fb-post-resume-screening-v60:not([data-fb-v25-scan-complete="1"]):not(.fb-post-banned):not(.fb-element-banned),
        .fb-post-resume-screening-v60:not([data-fb-v25-scan-complete="1"]):not(.fb-post-banned):not(.fb-element-banned) > * {
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        /* v20 profile header safe island.
           Facebook reuses "Kaverit", "Näytä suositukset", and the 7Md5 sprite inside legitimate
           profile headers. Keep the header/name/photo/action area visible while still hiding left-nav Friends/Meta AI. */
        [data-pagelet="ProfileActions"],
        [data-pagelet="ProfileActions"] *,
        h1,
        h1 *,
        a[aria-label][href*="/photo/?fbid="],
        a[aria-label][href*="/photo/?fbid="] *,
        svg[role="img"][style*="168px"],
        svg[role="img"][style*="168px"] *,
        a[href*="/friends_all/"],
        a[href*="/friends_all/"] *,
        a[href*="/friends_mutual/"],
        a[href*="/friends_mutual/"] * {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
        }
        `;
        // Safe append (no document.write)
        if (!style.isConnected) {
            if (document.head) {
                document.head.appendChild(style);
                devLog('CSS injected to head');
            } else if (document.documentElement) {
                document.documentElement.appendChild(style);
                devLog('CSS injected to documentElement');
            }
        } else {
            devLog('CSS updated (reuse existing style node)');
        }
    } catch (err) {
        console.log('Error while injecting CSS: ' + err.message);
        try {
            const styleTag = document.createElement('style');
            styleTag.id = 'fb-inline-style-fallback';
            styleTag.textContent = `html.fb-strict-element-hiding-v37 li:has(> span > div > a[role="link"][href="/friends/"]), html.fb-strict-element-hiding-v37 li.html-li:has(> div > div > div > a[href="https://www.facebook.com/friends/"]) { display: none !important; }`;
            (document.head || document.documentElement).appendChild(styleTag);
            devLog('Fallback CSS injected (safe append)');
        } catch (e) {
            console.log('Fallback CSS injection failed: ' + e.message);
        }
    }
};

// Run CSS injection immediately
injectInlineCSS();

// v25.4.27 surgical-r5: refresh no-glimpse guard.
// F5/Ctrl+R can leave the old, already-approved feed visible for a few frames before the browser
// actually tears the page down. Add a tiny pre-reload class immediately on refresh intent so the
// old feed/page modules cannot flash banned or odd content during that gap.
const injectFBRefreshPrehideCSS = () => {
    try {
        let style = document.getElementById('fb-refresh-prehide-style-v28');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-refresh-prehide-style-v28';
        }
        style.textContent = `
            /* v321: pre-reload old-document shortcuts before the new document mounts. */
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 li:has(> span > div > a[role="link"][href="/friends/"]),
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28.fb-nav-early-home-v321 li.html-li:has(> div > div > div > a[href="https://www.facebook.com/friends/"]),
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28.fb-nav-early-home-v321 li.html-li:has(> div > div > div > a[href^="https://www.meta.ai/"][href*="facebook_bookmarks"]) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="feed"],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [data-pagelet="ProfileTimeline"],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 div[data-pagelet^="FeedUnit_"],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 div[data-pagelet^="TimelineFeedUnit_"],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [data-pagelet*="ProfileTiles" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [data-pagelet*="ProfileIntro" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [data-pagelet*="ProfileAbout" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [data-pagelet*="ProfileFeatured" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [aria-label*="Photos" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [aria-label*="Kuvat" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [aria-label*="Recommended" i],
            html.fb-strict-element-hiding-v37.fb-refresh-prehide-v28 [role="main"] [aria-label*="Suosit" i] {
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                content-visibility: hidden !important;
                transition: none !important;
                animation: none !important;
            }
        `;
        if (!style.isConnected) (document.head || document.documentElement).appendChild(style);
    } catch (e) {}
};

const armFBRefreshPrehide = () => {
    try {
        injectFBRefreshPrehideCSS();
        if (document.documentElement) document.documentElement.classList.add('fb-refresh-prehide-v28');
    } catch (e) {}
};

const installFBRefreshPrehide = () => {
    try {
        injectFBRefreshPrehideCSS();
        onWindowEvent(document, 'keydown', (event) => {
            try {
                const key = String(event.key || '').toLowerCase();
                const isRefresh = key === 'f5' || ((event.ctrlKey || event.metaKey) && key === 'r');
                if (isRefresh && !event.altKey) armFBRefreshPrehide();
            } catch (e) {}
        }, true);
        onWindowEvent(window, 'beforeunload', armFBRefreshPrehide, true);
        onWindowEvent(window, 'pageshow', () => {
            try { document.documentElement?.classList.remove('fb-refresh-prehide-v28'); } catch (e) {}
        }, true);
    } catch (e) {}
};

installFBRefreshPrehide();

// v20: early profile header safe island.
// Protects profile/page name, profile picture, friend count, and ProfileActions from early
// critical/zero-glimpse hiders. The captured header has no stable outer data-pagelet in every
// render, but it reliably contains ProfileActions, h1 title, large 168px profile SVG/image,
// friends_all/friends_mutual links, and profile action buttons.
const isProbablyProfileHeaderSafeElement = (el) => {
    try {
        if (!el || !el.closest) return false;
        if (el.closest('[data-pagelet="ProfileHeader"], [data-pagelet="PageHeader"], [data-pagelet="ProfileActions"]')) return true;
        if (el.querySelector && el.querySelector('[data-pagelet="ProfileActions"]')) return true;
        if (el.closest('h1, h1 *')) return true;
        if (el.closest('a[aria-label][href*="/photo/?fbid="], a[aria-label][href*="photo/?fbid="], svg[role="img"][style*="168px"], svg[role="img"][style*="height:168px"], image[style*="168px"]')) return true;
        if (el.closest('a[href*="/friends_all/"], a[href*="/friends_mutual/"], span[aria-label="Korostetut tiedot"], span[aria-label="Featured details"]')) return true;
        if (el.closest('[role="button"][aria-label="Kaverit"], [role="button"][aria-label="Friends"], [role="button"][aria-label="Lähetä viesti"], [role="button"][aria-label="Message"]')) return true;

        // Ancestor being considered for hiding: if it contains core profile-header signals, treat it as safe.
        if (el.querySelector) {
            if (el.querySelector('[data-pagelet="ProfileActions"], h1, svg[role="img"][style*="168px"], a[href*="/friends_all/"], a[href*="/friends_mutual/"]')) return true;
        }
    } catch (e) {}
    return false;
};

// v13: Early cheap guard for Facebook's native top-left search dropdown.
// This lives before the full dropdown detector exists, because hideCriticalElements()
// runs immediately at document-start. It only checks tiny local structure and viewport.
const isProbablyNativeTopSearchDropdownNodeEarly = (el) => {
    try {
        if (!el || !el.closest) return false;
        const row = el.closest('li[role="row"]');
        if (!row) return false;
        const anchor = row.querySelector('a[aria-describedby], a[href*="__epa__=SEARCH_BOX"], a[href*="/search/top/"]');
        const deleteTarget = row.querySelector('[title*="Poista" i], [aria-label*="Poista" i], [title*="Remove" i], [aria-label*="Remove" i], [title*="Delete" i], [aria-label*="Delete" i], svg[title*="Poista" i], svg[title*="Remove" i], svg[title*="Delete" i]');
        if (!anchor && !deleteTarget) return false;
        const rect = row.getBoundingClientRect ? row.getBoundingClientRect() : null;
        if (!rect || rect.width <= 0 || rect.height <= 0) return false;
        return rect.top < 700 && rect.left < 980;
    } catch (e) {
        return false;
    }
};

// v18: fast Meta AI row scrubber.
// Facebook sometimes renders the left-nav Meta AI shortcut as plain text + a CSS image sprite,
// without aria-label/href. CSS handles most of the zero-glimpse; this catches late React re-renders.
const findMetaAIRowWrapper = (seed) => {
    try {
        if (!seed) return null;
        let node = seed;
        let best = null;
        const looksLikeMetaAIText = (value) => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase() === 'meta ai';

        for (let depth = 0; node && node !== document.body && node !== document.documentElement && depth < 9; depth++, node = node.parentElement) {
            if (!node || !node.querySelector) continue;
            if (node.matches && node.matches('main, [role="main"], [role="feed"], header, [role="banner"], nav, [role="navigation"]')) break;
            if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(node)) return null;
            if (isProbablyProfileHeaderSafeElement(node)) return null;

            const text = String(node.textContent || '').replace(/\s+/g, ' ').trim();
            const hasMetaText = looksLikeMetaAIText(text) || !!Array.from(node.querySelectorAll('span[dir="auto"], span.x1lliihq')).some(span => looksLikeMetaAIText(span.textContent));
            const hasMetaIcon = !!node.querySelector('i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"]');
            const isCompactRow = !!(
                node.matches && (
                    node.matches('a, [role="link"], [role="button"], li, [role="listitem"]') ||
                    (node.classList && node.classList.contains('x9f619') && node.classList.contains('x78zum5')) ||
                    (node.classList && node.classList.contains('html-div') && String(node.getAttribute('style') || '').includes('--x-rowGap'))
                )
            );

            // Require actual Meta AI text. The sprite alone is not unique; Facebook also uses it in profile headers.
            if (hasMetaText && (hasMetaIcon || isCompactRow)) {
                best = node;
                if (hasMetaIcon && isCompactRow) break;
            }
        }

        return best;
    } catch (e) {
        return null;
    }
};

const hideMetaAITextRows = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        const candidates = document.querySelectorAll([
            'i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"]',
            'span[dir="auto"]',
            'span.x1lliihq'
        ].join(','));

        candidates.forEach((candidate) => {
            try {
                const text = String(candidate.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
                const isMetaText = text === 'meta ai';
                const isMetaIcon = candidate.matches && candidate.matches('i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"]');
                if (!isMetaText && !isMetaIcon) return;

                const wrapper = findMetaAIRowWrapper(candidate);
                if (!wrapper) return;
                if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(wrapper)) return;
                if (isProbablyProfileHeaderSafeElement(wrapper)) return;
                collapseElementHard(wrapper);
            } catch (e) {}
        });
    } catch (e) {}
};

// v19: fast no-glimpse scrubber for the "Poista kavereista" dropdown menu item.
// CSS handles the first paint by matching the remove-person SVG; this JS catches
// text-only/late React renders and keeps the item hidden during menu updates.
const findRemoveFriendMenuItem = (seed) => {
    try {
        if (!seed) return null;
        const text = String(seed.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const isRemoveFriendText = text === 'poista kavereista' || text === 'remove from friends';
        const isRemoveFriendIcon = !!(
            seed.matches &&
            seed.matches('svg path[d^="M9.248 1a4.248"], svg path[d*="18.78 17.72"]')
        );
        if (!isRemoveFriendText && !isRemoveFriendIcon) return null;

        const menuItem = seed.closest ? seed.closest('div[role="menuitem"], [role="menuitem"]') : null;
        if (!menuItem) return null;
        if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(menuItem)) return null;
        return menuItem;
    } catch (e) {
        return null;
    }
};

const hideRemoveFriendMenuItems = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        const candidates = document.querySelectorAll([
            'div[role="menuitem"] span[dir="auto"]',
            'div[role="menuitem"] span.x1lliihq',
            'div[role="menuitem"] svg path[d^="M9.248 1a4.248"]',
            'div[role="menuitem"] svg path[d*="18.78 17.72"]'
        ].join(','));

        candidates.forEach((candidate) => {
            try {
                const wrapper = findRemoveFriendMenuItem(candidate);
                if (wrapper) collapseElementHard(wrapper);
            } catch (e) {}
        });
    } catch (e) {}
};

// Directly hide specific elements based on their unique selectors - Enhanced for persistence and anti-flashing
const hideCriticalElements = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        // v66: designated protected Page timelines have their own semantic cleanup lane.
        // Do not run the legacy global obfuscated-class cosmetic pack there; those selectors
        // can be recycled by Facebook onto large React wrappers and destabilize the timeline.
        if (isCurrentSpecificUrlSurface()) return;
        devLog('Hiding critical elements with permanent banning and anti-flashing');
        hideMetaAITextRows();
        hideRemoveFriendMenuItems();
        const selectors = [
            'a[href="https://www.facebook.com/friends/"]',
            'a[aria-label="Kaverit"][href*="/friends"]',
            'a[aria-label="Friends"][href*="/friends"]',
            'a[href="/friends/"]',
            'a[aria-label="Meta AI"]',
            'div[aria-label="Meta AI"]',
            'a[href="https://www.meta.ai/"]',
            'a[href="https://meta.ai/"]',
            'a[href="/Meta AI/"]',
            'svg[aria-label="Meta AI:n profiilikuva"]',
            'svg[aria-label*="Meta AI profile"]',
            'div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12%202.5a9.5"])',
            'a[aria-label="Meta AI"]',
    	'.x6s0dn4.x1obq294.x5a5i1n:has(.x1gslohp > span:empty)',
		'div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12 2.5a9.5"])',
        	'div.x1cy8zhl.x78zum5.xl56j7k.x1fns5xo:has(> img[width="24"][height="24"][aria-hidden="true"][src^="data:image/svg+xml"][src*="M12%202.5a9.5"])',
            'div[aria-label="Meta AI"]',
            'span[aria-label="Meta AI"]',
            // v20: Meta AI refresh-time row fallback, narrowed to the 36px shortcut row.
            'div.html-div[style*="--x-rowGap"]:has(i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"])',
            'div.x9f619.x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.x1qughib.x6s0dn4.xozqiw3.x1q0g3np:has(i[data-visualcompletion="css-img"][style*="7Md5shK5dH8.webp"][style*="width:36px"][style*="height:36px"])',
            // v19: hide the "Poista kavereista" menuitem by remove-person SVG structure.
            'div[role="menuitem"]:has(svg path[d^="M9.248 1a4.248"])',
            'div[role="menuitem"]:has(svg path[d*="18.78 17.72"])',
		'li:has(a[aria-label="Kaverit"][href*="/friends"])',
		'li:has(a[aria-label="Friends"][href*="/friends"])',
            'svg[viewBox="0 0 112 112"][width="112"][height="112"].xfx01vb.x1lliihq.x1tzjh5l.x1k90msu.x2h7rmj.x1qfuztq',
            'div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.x6s0dn4.x78zum5.xdt5ytf.xl56j7k.x1p5oq8j.x64bnmy.xwxc41k.x13jy36j',
            'div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x8cjs6t.x13fuv20.x178xt8z',
            'div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo',
            // ENHANCED: Meta AI contact specific selectors
            'a[href*="/messages/t/36327,2227039302/"]',
            'a[href*="messages/t/36327"]',
		'div.x1a02dak:nth-child(3) > div:nth-child(1)',
		'div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2) > div:nth-child(1)',
		'div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(1)',
        ];

        let hiddenCount = 0;
        selectors.forEach((selector) => {
            document.querySelectorAll(selector).forEach((el) => {
                if (isProbablyNativeTopSearchDropdownNodeEarly(el)) return;
                if (isProbablyProfileHeaderSafeElement(el) || isNotificationPanelElement(el)) return;
                if (!el.classList.contains('fb-element-banned')) {
                    el.classList.add('fb-element-banned');
                    el.style.setProperty('display', 'none', 'important');
                    el.style.setProperty('visibility', 'hidden', 'important');
                    el.style.setProperty('opacity', '0', 'important');
                    el.style.setProperty('pointer-events', 'none', 'important');
                    el.style.setProperty('position', 'absolute', 'important');
                    el.style.setProperty('left', '-9999px', 'important');
                    el.style.setProperty('top', '-9999px', 'important');
                    el.style.setProperty('height', '0', 'important');
                    el.style.setProperty('width', '0', 'important');
                    el.style.setProperty('overflow', 'hidden', 'important');
                    el.style.setProperty('content-visibility', 'hidden', 'important'); // Anti-flashing
                    hiddenCount++;
                }
            });
        });

        if (hiddenCount > 0) {
            devLog(`Hidden ${hiddenCount} critical elements`);
        }
    } catch (err) {
        console.log('Error hiding critical elements: ' + err.message);
    }
};

const hideCriticalNavOnly = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        hideMetaAITextRows();
        hideRemoveFriendMenuItems();
        const selectors = [
            'a[href="https://www.facebook.com/friends/"]',
            'a[aria-label="Kaverit"][href*="/friends"]',
            'a[aria-label="Friends"][href*="/friends"]',
            'a[href="/friends/"]',
            'li:has(a[aria-label="Kaverit"][href*="/friends"])',
            'li:has(a[aria-label="Friends"][href*="/friends"])',
            'a[aria-label="Meta AI"]',
            'div[aria-label="Meta AI"]',
            'span[aria-label="Meta AI"]',
            'a[href="https://www.meta.ai/"]',
            'a[href="https://meta.ai/"]',
            'a[href="/Meta AI/"]',
            'svg[aria-label="Meta AI:n profiilikuva"]',
            'svg[aria-label*="Meta AI profile"]',
            'a[href*="/messages/t/36327,2227039302/"]',
            'a[href*="messages/t/36327"]'
        ];
        // v73: a single combined selector walk replaces 16 full-document queries.
        // The same guarded hide is applied once to each matched element.
        document.querySelectorAll(selectors.join(',')).forEach(el => {
            try {
                if (isProbablyNativeTopSearchDropdownNodeEarly(el)) return;
                if (isProbablyProfileHeaderSafeElement(el)) return;
                if (isNotificationPanelElement(el)) return;
                if (isInsideFBActiveCommentOverlay(el)) return;
                if (!el.classList.contains('fb-element-banned')) {
                    el.classList.add('fb-element-banned');
                    el.style.setProperty('display', 'none', 'important');
                    el.style.setProperty('visibility', 'hidden', 'important');
                    el.style.setProperty('opacity', '0', 'important');
                    el.style.setProperty('pointer-events', 'none', 'important');
                    el.style.setProperty('position', 'absolute', 'important');
                    el.style.setProperty('left', '-9999px', 'important');
                    el.style.setProperty('top', '-9999px', 'important');
                    el.style.setProperty('height', '0', 'important');
                    el.style.setProperty('width', '0', 'important');
                    el.style.setProperty('overflow', 'hidden', 'important');
                    el.style.setProperty('content-visibility', 'hidden', 'important');
                }
            } catch (e) {}
        });
    } catch (e) {}
};

// Run immediately
hideCriticalElements();

function collapseElementHard(el) {
if (!el || !el.style) return;
try {
    if (typeof isFBCommentSurfaceElement === 'function' && isFBCommentSurfaceElement(el)) {
        protectFBCommentSurfaces(el.closest?.('[role="dialog"], [role="main"], [role="article"]') || el);
        return;
    }
    if (isNotificationPanelElement(el)) return;
} catch (e) {}

el.classList.add('fb-element-banned');
el.style.setProperty('display', 'none', 'important');
el.style.setProperty('visibility', 'hidden', 'important');
el.style.setProperty('opacity', '0', 'important');
el.style.setProperty('pointer-events', 'none', 'important');
el.style.setProperty('position', 'absolute', 'important');
el.style.setProperty('left', '-9999px', 'important');
el.style.setProperty('top', '-9999px', 'important');
el.style.setProperty('width', '0', 'important');
el.style.setProperty('min-width', '0', 'important');
el.style.setProperty('max-width', '0', 'important');
el.style.setProperty('height', '0', 'important');
el.style.setProperty('min-height', '0', 'important');
el.style.setProperty('max-height', '0', 'important');
el.style.setProperty('margin', '0', 'important');
el.style.setProperty('padding', '0', 'important');
el.style.setProperty('overflow', 'hidden', 'important');
el.style.setProperty('content-visibility', 'hidden', 'important');
}

// ===== v31 decision cache: avoid rescanning unchanged approved/banned units =====
// This is intentionally conservative: it never trusts only the old CSS/classes.
// A cached decision is reused only when a cheap text/link/attribute fingerprint is unchanged.
const FB_DECISION_CACHE_VERSION = 'fb-decision-cache-2026-06-13-v38-reels-surgical';
const __fbElementDecisionCache = new WeakMap();

const hashFBString = (value) => {
    try {
        const str = String(value || '');
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(36);
    } catch (e) {
        return '0';
    }
};

const sampleFBTextForSignature = (value) => {
    try {
        const raw = String(value || '');
        const len = raw.length;
        if (len <= 760) return raw;
        const mid = Math.max(0, Math.floor(len / 2) - 160);
        return raw.slice(0, 300) + '\n…\n' + raw.slice(mid, mid + 320) + '\n…\n' + raw.slice(-300);
    } catch (e) {
        return '';
    }
};

const buildFBElementDecisionSignature = (element, cacheType = 'generic') => {
    try {
        if (!element || !element.isConnected) return '';

        const rawText = String(element.textContent || '');
        const sampledText = fbNotifNorm(sampleFBTextForSignature(rawText));
        const attrSignals = [];
        if (element.getAttribute) {
            attrSignals.push([
                element.tagName || '',
                element.href || '',
                element.src || '',
                element.getAttribute('href') || '',
                element.getAttribute('src') || '',
                element.getAttribute('alt') || '',
                element.getAttribute('aria-label') || '',
                element.getAttribute('title') || '',
                element.getAttribute('data-fbid') || '',
                element.getAttribute('data-profileid') || '',
                element.getAttribute('data-profile-id') || '',
                element.getAttribute('data-pageid') || '',
                element.getAttribute('data-page-id') || '',
                element.getAttribute('data-userid') || '',
                element.getAttribute('data-ownerid') || '',
                element.getAttribute('data-hovercard') || '',
                element.getAttribute('data-store') || '',
                element.getAttribute('data-ft') || '',
                element.getAttribute('data-fbcleaner-urlsig') || ''
            ].join('~'));
        }
        const selectors = [
            'a[href]',
            'img[alt]',
            'img[src]',
            '[aria-label]',
            '[title]',
            '[data-fbid]',
            '[data-profileid]',
            '[data-profile-id]',
            '[data-pageid]',
            '[data-page-id]',
            '[data-userid]',
            '[data-ownerid]',
            '[data-hovercard]',
            '[data-store]',
            '[data-ft]',
            '[data-fbcleaner-urlsig]'
        ].join(',');

        const nodes = element.querySelectorAll ? element.querySelectorAll(selectors) : [];
        const limit = cacheType === 'post' ? 95 : 55;
        const capped = Math.min(nodes.length, limit);
        for (let i = 0; i < capped; i++) {
            const node = nodes[i];
            if (!node || isNotificationPanelElement(node) || isInsideComment(node)) continue;
            attrSignals.push([
                node.tagName || '',
                node.href || '',
                node.src || '',
                node.getAttribute && node.getAttribute('href') || '',
                node.getAttribute && node.getAttribute('src') || '',
                node.getAttribute && node.getAttribute('alt') || '',
                node.getAttribute && node.getAttribute('aria-label') || '',
                node.getAttribute && node.getAttribute('title') || '',
                node.getAttribute && node.getAttribute('data-fbid') || '',
                node.getAttribute && node.getAttribute('data-profileid') || '',
                node.getAttribute && node.getAttribute('data-profile-id') || '',
                node.getAttribute && node.getAttribute('data-pageid') || '',
                node.getAttribute && node.getAttribute('data-page-id') || '',
                node.getAttribute && node.getAttribute('data-userid') || '',
                node.getAttribute && node.getAttribute('data-ownerid') || '',
                node.getAttribute && node.getAttribute('data-hovercard') || '',
                node.getAttribute && node.getAttribute('data-store') || '',
                node.getAttribute && node.getAttribute('data-ft') || '',
                node.getAttribute && node.getAttribute('data-fbcleaner-urlsig') || ''
            ].join('~'));
        }

        const strictFlag = (typeof __fbStrictAccountEnabled !== 'undefined' && __fbStrictAccountEnabled) ? 'strict' : 'normal';
        return [
            FB_DECISION_CACHE_VERSION,
            cacheType,
            strictFlag,
            location.pathname || '',
            element.childElementCount || 0,
            rawText.length,
            hashFBString(sampledText),
            nodes.length,
            hashFBString(attrSignals.join('|')),
            element.getAttribute && element.getAttribute('data-fb-v25-showmore-clicked') || ''
        ].join('¦');
    } catch (e) {
        return '';
    }
};

const rememberFBElementDecision = (element, cacheType, decision, reason = '') => {
    try {
        if (!element || !element.isConnected) return;
        const signature = buildFBElementDecisionSignature(element, cacheType);
        if (!signature) return;
        __fbElementDecisionCache.set(element, {
            cacheType,
            decision,
            reason: String(reason || ''),
            signature,
            time: Date.now()
        });
        if (element.setAttribute) {
            element.setAttribute('data-fb-v31-cache-type', cacheType);
            element.setAttribute('data-fb-v31-cache-decision', decision);
        }
    } catch (e) {}
};

const getFBElementDecision = (element, cacheType) => {
    try {
        if (!element || !element.isConnected) return null;
        const cached = __fbElementDecisionCache.get(element);
        if (!cached || cached.cacheType !== cacheType) return null;
        const signature = buildFBElementDecisionSignature(element, cacheType);
        if (!signature || signature !== cached.signature) return null;
        return cached;
    } catch (e) {
        return null;
    }
};

const applyCachedFBPostDecision = (post) => {
    try {
        let cached = getFBElementDecision(post, 'post');
        if (!cached && typeof getFBStablePostDecisionV55 === 'function') {
            cached = getFBStablePostDecisionV55(post);
        }
        if (!cached) return false;

        post.classList.remove('fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-post-screening-v47', 'fb-post-resume-screening-v60');
        post.setAttribute('data-fb-v25-scan-complete', '1');
        post.removeAttribute('data-fb-v47-screen-start');

        if (cached.decision === 'banned') {
            try { noteFBPassiveTimingTerminalV315(post, 'banned'); } catch (e) {}
            forgetFBNativeSkeletonSnapshotV81(post);
            post.classList.remove('fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed');
            post.removeAttribute('data-fb-v46-approved-key');
            post.style?.removeProperty('--fb-v47-screen-height');
            post.querySelectorAll?.('[role="article"]').forEach(article => {
                try { article.classList.remove('fb-post-approved'); } catch (e) {}
            });
            hideElementHard(post, 'fb-post-banned');
            collapseFBFeedSlot(post);
            return true;
        }

        if (cached.decision === 'approved') {
            try { noteFBPassiveTimingTerminalV315(post, 'approved'); } catch (e) {}
            forgetFBNativeSkeletonSnapshotV81(post);
            releaseFBFeedSlot(post);
            try { if (typeof releaseFBNativeHydrationSlotV53 === 'function') releaseFBNativeHydrationSlotV53(post); } catch (e) {}
            const wasHardHiddenByFBCleaner = hasFBCleanerHardHideClass(post);
            post.classList.remove('fb-post-banned', 'fb-element-banned', 'fb-group-suggestions-banned');
            post.classList.add('fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed');
            const approvedKey = typeof getFBStablePostIdentity === 'function' ? getFBStablePostIdentity(post) : '';
            if (approvedKey) post.setAttribute('data-fb-v46-approved-key', approvedKey);
            post.style?.removeProperty('--fb-v47-screen-height');
            if (wasHardHiddenByFBCleaner) clearFBHideStyles(post);
            post.querySelectorAll?.('[role="article"]').forEach(article => {
                try { article.classList.add('fb-post-approved'); } catch (e) {}
            });
            if (typeof markFBFeedUnitApproved === 'function') markFBFeedUnitApproved(post);
            if (typeof rememberApprovedPostForBrowsing === 'function') rememberApprovedPostForBrowsing(post);
            try { if (typeof rememberFBStablePostDecisionV55 === 'function') rememberFBStablePostDecisionV55(post, 'approved'); } catch (e) {}
            return true;
        }
    } catch (e) {}
    return false;
};

const applyCachedFBFeedUnitRestrictionDecision = (unit) => {
    try {
        const cached = getFBElementDecision(unit, 'feed-unit-restriction');
        if (!cached) return false;
        if (cached.decision === 'banned') {
            hideFBFeedUnitHard(unit, cached.reason || 'cached restricted feed unit');
            return true;
        }
        if (cached.decision === 'approved') {
            return true;
        }
    } catch (e) {}
    return false;
};

const applyCachedFBProfileCardDecision = (card) => {
    try {
        const cached = getFBElementDecision(card, 'profile-card');
        if (!cached) return false;
        if (cached.decision === 'banned') {
            hideElementHard(card, 'fb-profile-card-banned');
        } else if (cached.decision === 'approved') {
            card.classList.add('fb-profile-card-approved');
        }
        return true;
    } catch (e) {}
    return false;
};

// ===== HOME FEED CTA / REELS SCRUBBER v23 =====
const FB_RESTRICTED_FEED_CTA_TEXT = [/^liity$/i, /^join$/i, /^seuraa$/i, /^follow$/i];
const FB_RESTRICTED_FEED_SUGGESTION_TEXT_V65 = [
    /sinulle ehdotettua/i, /sinulle ehdotettu/i, /sinulle suositeltua/i, /sinulle suositeltu/i,
    /suggested for you/i, /recommended for you/i, /suggested post/i,
    /suositeltu sinulle/i, /ehdotettu sinulle/i
];
const matchesFBTextRegexListV331 = (patterns, value) => {
    const text = String(value || '');
    return !!text && patterns.some(pattern => {
        pattern.lastIndex = 0;
        return pattern.test(text);
    });
};
const FB_CANONICAL_POST_SELECTOR_V65 = [
    '[role="feed"] div[aria-posinset]',
    'div[data-pagelet^="FeedUnit_"]',
    'div[data-pagelet^="TimelineFeedUnit_"]',
    '[role="feed"] > [role="article"]',
    // v29.5.2: The supported-Page no-glimpse CSS also gates standalone articles
    // without a role=feed / FeedUnit parent. The scanner MUST claim that exact
    // article shape, or safe Page posts remain invisible forever. The html class
    // confines this fallback to supported Page timelines; the second selector
    // claims caption-bearing standalone posts on other safe Facebook routes.
    'html.fb-early-supported-page-v311 [role="main"] [role="article"]:not(:where([role="article"] [role="article"], [role="dialog"] [role="article"], [data-pagelet*="Comment" i] [role="article"], [data-pagelet*="Notification" i] [role="article"])):has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"], [data-ad-rendering-role="profile_name"], a[href] img, [role="link"] img, video, [data-ad-rendering-role*="attachment" i])',
    'html.fb-early-post-surface-v331:not(.fb-trusted-profile-timeline-v50) [role="main"] [role="article"]:not(:where([role="article"] [role="article"], [role="dialog"] [role="article"], [data-pagelet*="Comment" i] [role="article"], [data-pagelet*="Notification" i] [role="article"])):has([data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"])'
].join(',');

const getFBFeedUnitWrapper = (seed) => {
    try {
        if (!seed || !seed.closest) return null;
        const positioned = seed.closest('div[aria-posinset]');
        if (positioned && positioned.closest('[role="feed"]')) return positioned;
        return seed.closest('div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]') ||
               seed.closest('[role="feed"] > [role="article"]') ||
               seed.closest('[role="feed"] [role="article"]') ||
               null;
    } catch (e) {
        return null;
    }
};

// ===== v327: semantic post-level sponsored/shopping policy (both accounts) =====
// The global post rule is intentionally NOT put in globalRegex: a user talking
// ABOUT a sponsored post or saying "buy" in a normal caption isn't an ad.
const FB_GLOBAL_AD_LABELS_V327 = [/^sponsoroitu$/i, /^sponsored$/i, /^suositeltu$/i, /^recommended$/i];
const FB_GLOBAL_BUY_CTA_TEXT_V327 = [
    /^osta$/i, /^osta nyt$/i, /^buy$/i, /^buy now$/i, /^shop now$/i
];
const isFBGlobalAdControlSafeV327 = (control) => {
    try {
        return !!control && !control.closest?.('[role="dialog"], [role="menu"], [role="navigation"], [role="complementary"], [data-pagelet*="Comment" i], [data-pagelet*="Notification" i]') &&
            !isInsideComment(control) && !isNotificationPanelElement(control);
    } catch (e) { return false; }
};
const getFBGlobalAdOrShoppingReasonV327 = (seed) => {
    try {
        const post = getFBFeedUnitWrapper(seed) || seed;
        if (!post?.querySelectorAll || !post?.closest) return '';
        if (!post.closest('[role="feed"]') && !post.matches('div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) return '';
        if (post.closest('[role="dialog"], [role="navigation"], [role="menu"], [role="complementary"]') ||
            isNotificationPanelElement(post) || isFBCommentSurfaceElement(post) || isFBInsideEmbeddedChatSurfaceV56(post)) return '';

        const disclosures = post.querySelectorAll('a[href*="/ads/about/"], a[aria-label="Sponsoroitu" i], a[aria-label="Sponsored" i], a[aria-label="Suositeltu" i], a[aria-label="Recommended" i]');
        for (let i = 0; i < disclosures.length && i < 24; i++) {
            const link = disclosures[i];
            if (!isFBGlobalAdControlSafeV327(link)) continue;
            const label = String(link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            const href = String(link.getAttribute('href') || '').toLowerCase();
            if (href.includes('/ads/about/') || matchesFBTextRegexListV331(FB_GLOBAL_AD_LABELS_V327, label)) return 'sponsored disclosure v327';
        }
        // This includes late-hydrated CTA wrappers from Facebook's ad carousel.
        // Exact aria labels are accepted outside CTA wrappers too, but never post text.
        const controls = post.querySelectorAll([
            '[data-ad-rendering-role^="cta-"] a',
            '[data-ad-rendering-role^="cta-"] button',
            '[data-ad-rendering-role^="cta-"] [role="button"]',
            'a[aria-label]', 'button[aria-label]', '[role="button"][aria-label]'
        ].join(','));
        for (let i = 0; i < controls.length && i < 130; i++) {
            const control = controls[i];
            if (!isFBGlobalAdControlSafeV327(control)) continue;
            const label = String(control.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (matchesFBTextRegexListV331(FB_GLOBAL_BUY_CTA_TEXT_V327, label)) return 'shopping CTA v327';
            if (control.closest('[data-ad-rendering-role^="cta-"]')) {
                const text = String(control.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
                if (matchesFBTextRegexListV331(FB_GLOBAL_BUY_CTA_TEXT_V327, text)) return 'shopping CTA text v327';
            }
        }
    } catch (e) {}
    return '';
};

// v327: only the exact recommendation heading/region on Dad's profile routes.
// The captured outer class is prehidden at document-start; this is a bounded
// semantic fallback for later Facebook hydration and changed element wrappers.
const scrubFBDadProfilePYMKV327 = (root = document) => {
    try {
        if (!document.documentElement?.classList.contains('fb-early-dad-profile-pymk-v327')) return 0;
        const main = root.matches?.('[role="main"]') ? root : root.querySelector?.('[role="main"]') || document.querySelector('[role="main"]');
        if (!main) return 0;
        const candidates = main.querySelectorAll([
            'h2', 'h3', '[role="heading"]',
            '[role="region"][aria-label="Ihmisiä, jotka saatat tuntea"]',
            '[role="region"][aria-label="People You May Know"]'
        ].join(','));
        let hidden = 0;
        for (let i = 0; i < candidates.length && i < 120; i++) {
            const heading = candidates[i];
            const title = String(heading.getAttribute('aria-label') || heading.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (title !== 'ihmisiä, jotka saatat tuntea' && title !== 'people you may know') continue;
            const exactShell = heading.closest('div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50');
            const region = heading.closest('[role="region"]');
            // A titled region is safe to hide whole; an outer shell is safe only
            // with the captured fingerprint. Never climb to a shared profile/feed.
            const target = exactShell || region;
            if (!target || target.closest('[role="dialog"], [role="navigation"]')) continue;
            if (!target.classList.contains('fb-dad-profile-pymk-banned-v327')) {
                target.classList.add('fb-dad-profile-pymk-banned-v327');
                hidden++;
            }
        }
        return hidden;
    } catch (e) { return 0; }
};

// ===== v67 TERMINAL ONE-POST SHELL COLLAPSE =====
// ===== v68 DIRECT FEED-ITEM SHELL COLLAPSE =====
// Modern Facebook often keeps the height/margins on the direct child of [role="feed"], while the
// canonical aria-posinset/article inside it can be display:none. That leaves the huge white lots
// seen between posts. A TERMINAL ban may collapse that direct feed item only when it provably owns
// exactly one canonical post and contains no independent sibling content.
const getFBTerminalDirectFeedItemV68 = (seed) => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit?.isConnected || !unit.parentElement) return unit || null;
        const feed = unit.closest?.('[role="feed"]');
        if (!feed) return unit;

        let shell = unit;
        let current = unit;
        for (let depth = 0; current?.parentElement && current.parentElement !== feed && depth < 10; depth++) {
            current = current.parentElement;
        }
        if (current?.parentElement === feed) shell = current;
        if (!shell?.matches || shell === feed) return unit;
        if (shell.matches('main, [role="main"], [role="feed"], [role="region"], [role="dialog"], [role="navigation"], [role="complementary"], nav, header, footer, aside')) return unit;
        if (shell.querySelector?.('[role="feed"], main, [role="main"], [role="navigation"], [role="complementary"], nav, header, aside')) return unit;

        const roots = new Set();
        const addRoot = candidate => {
            try {
                const root = getFBFeedUnitWrapper(candidate) || candidate;
                if (root) roots.add(root);
            } catch (e) {}
        };
        if (shell.matches?.(FB_CANONICAL_POST_SELECTOR_V65)) addRoot(shell);
        const candidates = shell.querySelectorAll?.(FB_CANONICAL_POST_SELECTOR_V65) || [];
        for (let i = 0; i < candidates.length && roots.size < 3; i++) addRoot(candidates[i]);
        if (roots.size !== 1 || !roots.has(unit)) return unit;

        const branch = Array.from(shell.children || []).find(child => child === unit || child.contains?.(unit)) || null;
        const siblings = Array.from(shell.children || []);
        for (let i = 0; i < siblings.length; i++) {
            const sibling = siblings[i];
            if (!sibling || sibling === branch || sibling.contains?.(unit)) continue;
            if (sibling.matches?.('script, style, link, meta')) continue;
            if (sibling.getAttribute?.('aria-hidden') === 'true') continue;
            if (sibling.classList?.contains('fb-post-banned') ||
                sibling.classList?.contains('fb-element-banned') ||
                sibling.classList?.contains('fb-specific-url-nonfeed-hidden-v26')) continue;

            let style = null;
            try { style = getComputedStyle(sibling); } catch (e) {}
            if (style && (style.display === 'none' || style.visibility === 'hidden')) continue;

            const txt = fbNotifNorm((sibling.innerText || sibling.textContent || '').slice(0, 240));
            let rect = null;
            try { rect = sibling.getBoundingClientRect?.() || null; } catch (e) {}
            if (txt || (rect && rect.width > 32 && rect.height > 24)) return unit;
        }

        return shell;
    } catch (e) {
        return getFBFeedUnitWrapper(seed) || seed || null;
    }
};

// Pending/loading content never touches Facebook parent wrappers. Only a TERMINAL ban may
// collapse a surrounding slot. Unlike the old geometry-strict v66 helper, this follows the
// single-post ownership chain far enough to remove Facebook's retained spacer while refusing
// shared feed/main/region/navigation containers or siblings with meaningful visible content.
const getFBTerminalBanShellV66 = (seed) => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit?.isConnected || !unit.parentElement) return unit || null;
        const feed = unit.closest?.('[role="feed"]');
        if (!feed) return unit;

        // v68: the direct child of [role=feed] is the most likely owner of Facebook's retained
        // post height. Prefer it when ownership is provable; only fall back to the older shallow
        // ancestor heuristic if the direct child cannot be safely claimed.
        const directFeedItem = getFBTerminalDirectFeedItemV68(unit);
        if (directFeedItem && directFeedItem !== unit) return directFeedItem;

        let unitRect = null;
        try { unitRect = unit.getBoundingClientRect?.() || null; } catch (e) {}
        const unitHasGeometry = !!(unitRect && unitRect.width > 0 && unitRect.height > 0);

        const canonicalRootsInside = (candidate) => {
            const roots = new Set();
            try {
                if (candidate.matches?.(FB_CANONICAL_POST_SELECTOR_V65)) {
                    roots.add(getFBFeedUnitWrapper(candidate) || candidate);
                }
                const nodes = candidate.querySelectorAll?.(FB_CANONICAL_POST_SELECTOR_V65) || [];
                for (let i = 0; i < nodes.length && roots.size < 3; i++) {
                    const root = getFBFeedUnitWrapper(nodes[i]) || nodes[i];
                    if (root) roots.add(root);
                }
            } catch (e) {}
            return roots;
        };

        const hasMeaningfulSiblingContent = (candidate) => {
            try {
                const branch = Array.from(candidate.children || []).find(child => child === unit || child.contains?.(unit)) || null;
                const children = Array.from(candidate.children || []);
                for (let i = 0; i < children.length; i++) {
                    const child = children[i];
                    if (!child || child === branch || child.contains?.(unit)) continue;
                    if (child.matches?.('script, style, link, meta')) continue;
                    if (child.getAttribute?.('aria-hidden') === 'true') continue;
                    if (child.classList?.contains('fb-post-banned') ||
                        child.classList?.contains('fb-element-banned') ||
                        child.classList?.contains('fb-specific-url-nonfeed-hidden-v26')) continue;

                    let style = null;
                    try { style = getComputedStyle(child); } catch (e) {}
                    if (style && (style.display === 'none' || style.visibility === 'hidden')) continue;

                    const txt = fbNotifNorm((child.innerText || child.textContent || '').slice(0, 240));
                    let rect = null;
                    try { rect = child.getBoundingClientRect?.() || null; } catch (e) {}
                    const visual = !!(rect && rect.width > 32 && rect.height > 24);
                    if (txt || visual) return true;
                }
            } catch (e) {}
            return false;
        };

        let best = unit;
        let current = unit.parentElement;
        for (let depth = 0; current && current !== feed && depth < 6; depth++, current = current.parentElement) {
            if (!current.matches ||
                current.matches('main, [role="main"], [role="feed"], [role="region"], [role="dialog"], [role="navigation"], [role="complementary"], nav, header, footer, aside')) break;
            if (current.closest?.('[role="feed"]') !== feed) break;
            if (current.querySelector?.('[role="feed"], main, [role="main"], [role="navigation"], [role="complementary"], nav, header, aside')) break;

            const roots = canonicalRootsInside(current);
            if (roots.size !== 1 || !roots.has(unit)) break;
            if (hasMeaningfulSiblingContent(current)) break;

            // Terminal bans can tolerate a larger Facebook spacer than v66 allowed, but reject
            // truly giant/shared wrappers. This is intentionally far more permissive than the
            // old +35% threshold that left post-sized white holes behind.
            if (unitHasGeometry) {
                let rect = null;
                try { rect = current.getBoundingClientRect?.() || null; } catch (e) {}
                if (!rect || rect.width <= 0 || rect.height <= 0) break;
                const maxWidth = Math.max(unitRect.width + 320, unitRect.width * 1.75);
                const maxHeight = Math.max(unitRect.height + 1200, unitRect.height * 2.8);
                if (rect.width > maxWidth || rect.height > maxHeight) break;
            } else if (depth > 1) {
                break;
            }

            best = current;
        }
        return best || unit;
    } catch (e) {
        return getFBFeedUnitWrapper(seed) || seed || null;
    }
};

const getFBFeedSlotWrapper = (seed) => {
    // Compatibility name retained for older callers. Non-terminal lanes receive the canonical
    // post only; terminal bans use getFBTerminalBanShellV66 explicitly.
    try { return getFBFeedUnitWrapper(seed) || seed || null; }
    catch (e) { return getFBFeedUnitWrapper(seed) || seed || null; }
};

const collapseFBFeedSlot = (seed, preferredShell = null) => {
    try {
        // Trusted timelines normally never collapse. A blocked primary AUTHOR
        // is the only exception; other trusted posts remain untouched.
        if (isFBTrustedProfileTimelineSurface() && !isFBBlockedPrimaryPostAuthorV319(seed)) return null;
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit?.classList) return null;

        // If a pre-hide caller captured a proven shell while geometry was still available, use
        // it. Otherwise only infer a shell while the post itself still has measurable geometry.
        let target = preferredShell;
        if (!target?.classList || !target.isConnected || (target !== unit && !target.contains?.(unit))) {
            const alreadyCollapsed = unit.parentElement?.closest?.('.fb-feed-slot-banned-v49');
            if (alreadyCollapsed && alreadyCollapsed.contains?.(unit)) return alreadyCollapsed;
            let measurable = false;
            try {
                const rect = unit.getBoundingClientRect?.();
                measurable = !!(rect && rect.width > 0 && rect.height > 0);
            } catch (e) {}
            if (measurable) {
                const directFeedItem = getFBTerminalDirectFeedItemV68(unit);
                target = directFeedItem && directFeedItem !== unit
                    ? directFeedItem
                    : getFBTerminalBanShellV66(unit);
            } else {
                target = unit;
            }
        }
        if (!target?.classList) target = unit;

        target.classList.remove('fb-feed-slot-screening-v51', 'fb-feed-slot-hydrating-v52');
        target.removeAttribute?.('data-fb-v52-hydrating-slot');
        target.classList.add('fb-feed-slot-banned-v49');
        target.setAttribute('data-fb-v49-collapsed-slot', '1');
        if (target !== unit && target.parentElement?.getAttribute?.('role') === 'feed') {
            target.setAttribute('data-fb-v68-direct-feed-item', '1');
        }
        target.style?.removeProperty('--fb-v47-screen-height');
        target.style?.removeProperty('--fb-v51-screen-height');
        return target;
    } catch (e) { return null; }
};

const releaseFBFeedSlot = (seed) => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit) return;

        // v55: terminal approval owns the slot. Native hydration tracking used to leave an
        // outer fb-feed-slot-hydrating-v52 class behind after React recycled/reinserted the
        // post. The approved post remained correct, but its parent was still CSS-collapsed.
        try { if (typeof releaseFBNativeHydrationSlotV53 === 'function') releaseFBNativeHydrationSlotV53(unit); } catch (e) {}

        let current = unit;
        let depth = 0;
        while (current && depth < 7) {
            if (current.classList?.contains('fb-feed-slot-banned-v49')) {
                current.classList.remove('fb-feed-slot-banned-v49');
                current.removeAttribute?.('data-fb-v49-collapsed-slot');
                current.removeAttribute?.('data-fb-v68-direct-feed-item');
            }
            if (current.classList?.contains('fb-feed-slot-screening-v51')) {
                current.classList.remove('fb-feed-slot-screening-v51');
                current.style?.removeProperty('--fb-v51-screen-height');
            }
            if (current.classList?.contains('fb-feed-slot-hydrating-v52')) {
                current.classList.remove('fb-feed-slot-hydrating-v52');
                current.removeAttribute?.('data-fb-v52-hydrating-slot');
            }
            if (current === unit && current.classList?.contains('fb-native-post-hydrating-v52')) {
                current.classList.remove('fb-native-post-hydrating-v52');
            }
            if (current.getAttribute?.('role') === 'feed') break;
            current = current.parentElement;
            depth++;
        }
    } catch (e) {}
};


// ===== v67 RECYCLED TERMINAL SLOT HANDOFF =====
// Facebook reuses feed DOM. A parent shell collapsed for an old banned post must be released
// as soon as a fresh canonical post is inserted into it, while the new post itself remains
// behind the normal no-glimpse scanner. Likewise, a recycled banned node gets a new decision.
const releaseFBTerminalParentShellForIncomingPostV67 = (post) => {
    try {
        if (!post?.isConnected || !post.parentElement) return;
        if (post.classList?.contains('fb-post-banned') || post.classList?.contains('fb-element-banned')) return;
        let current = post.parentElement;
        for (let depth = 0; current && depth < 7; depth++, current = current.parentElement) {
            if (current.classList?.contains('fb-feed-slot-banned-v49')) {
                current.classList.remove('fb-feed-slot-banned-v49');
                current.removeAttribute?.('data-fb-v49-collapsed-slot');
                current.removeAttribute?.('data-fb-v68-direct-feed-item');
            }
            if (current.getAttribute?.('role') === 'feed') break;
        }
    } catch (e) {}
};

const fbTerminalPostIdentityChangedV67 = (post) => {
    try {
        if (!post?.isConnected || document.hidden || hasFBNativePostSkeleton(post)) return false;
        const previous = post.getAttribute?.('data-fb-v67-terminal-key') || '';
        if (!previous) return false;
        const current = getFBStablePostIdentity(post);
        if (!current) return false;

        const previousKeys = parseFBStablePostIdentityV55(previous);
        const currentKeys = parseFBStablePostIdentityV55(current);
        if (!previousKeys.length || !currentKeys.length) return previous !== current;

        const previousSet = new Set(previousKeys);
        return !currentKeys.some(key => previousSet.has(key));
    } catch (e) { return false; }
};

const reopenFBRecycledBannedPostV67 = (post) => {
    try {
        if (!post?.classList) return false;
        forgetFBNativeSkeletonSnapshotV81(post);
        releaseFBFeedSlot(post);
        try { clearFBCleanerHideStylesOnly(post); } catch (e) {}
        post.classList.remove(
            'fb-post-banned', 'fb-element-banned', 'fb-group-suggestions-banned',
            'fb-feed-slot-banned-v49', 'fb-post-processed', 'fb-feed-unit-approved',
            'fb-native-skeleton-visible-v65'
        );
        post.removeAttribute?.('data-fb-v25-scan-complete');
        post.removeAttribute?.('data-fb-v25-showmore-clicked');
        post.removeAttribute?.('data-fb-v46-approved-key');
        post.removeAttribute?.('data-fb-v67-terminal-key');
        post.removeAttribute?.('data-fb-v47-screen-start');
        post.removeAttribute?.('data-fb-v31-cache-type');
        post.removeAttribute?.('data-fb-v31-cache-decision');
        __fbElementDecisionCache.delete(post);
        __fbPostHydrationState.delete(post);
        applyFBPostScreeningClassV60(post, true);
        rememberFBPostScreenHeight(post);
        return true;
    } catch (e) { return false; }
};

// ===== v53 NATIVE POST-HYDRATION SLOT SUPPRESSOR =====
// Facebook's skeleton can live inside a one-post virtualization wrapper whose height is
// independent of the FeedUnit. Leave the native skeleton visible at its natural geometry
// until real post structure arrives. This lane also runs on trusted timelines, where content
// scanning is deliberately bypassed, without mistaking comment/media loading for a new post.
//
// Patch 2 scanned up to 180 complete FeedUnits from several overlapping 140ms/240ms/2s paths.
// On a long feed those repeated deep queries monopolized the main thread. Patch 3 tracks only
// actual loading-marker owners and their already-collapsed slots, with a short release debounce
// to prevent Facebook's recycled DOM from bouncing the layout between loading/real states.
const FB_NATIVE_POST_LOADING_SELECTOR_V52 = '[data-visualcompletion="loading-state"], [role="progressbar"]';
const FB_NATIVE_FEED_UNIT_SELECTOR_V53 = 'div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="feed"] > [role="article"]';
const FB_NATIVE_POST_LOADING_MARKER_QUERY_V53 = [
    '[role="feed"] [data-visualcompletion="loading-state"]',
    '[role="feed"] [role="progressbar"]',
    'div[data-pagelet^="FeedUnit_"] [data-visualcompletion="loading-state"]',
    'div[data-pagelet^="TimelineFeedUnit_"] [data-visualcompletion="loading-state"]'
].join(',');
const FB_STABLE_POST_CONTENT_SELECTOR_V52 = [
    '[data-ad-rendering-role="story_message"]',
    '[data-ad-preview="message"]',
    '[data-ad-comet-preview="message"]',
    'video',
    'a[href*="/posts/"]',
    'a[href*="/permalink/"]',
    'a[href*="/photo/"]',
    'a[href*="/videos/"]',
    'a[href*="/reel/"]',
    '[aria-label*="Like" i]',
    '[aria-label*="Tykkää" i]',
    '[aria-label*="Comment" i]',
    '[aria-label*="Kommentoi" i]'
].join(',');

const __fbNativeHydrationTrackedPostsV53 = new Set();
const __fbNativeHydrationSlotByPostV53 = new WeakMap();
const __fbNativeHydrationSlotRefCountV53 = new Map();
const __fbNativeHydrationReleaseQueuedV53 = new WeakSet();
const __fbNativeHydrationSyncRootsV53 = new Set();
let __fbNativeHydrationSyncPendingV53 = false;
let __fbNativeHydrationSyncGenerationV53 = 0;

const isFBNativeHydrationOnlyPost = (post, alreadyTracked = false) => {
    try {
        if (!post?.querySelector || isNotificationPanelElement(post) || isFBCommentSurfaceElement(post)) return false;
        const loadingState = post.querySelector('[data-visualcompletion="loading-state"]');
        const progressbar = post.querySelector('[role="progressbar"]');
        if (!loadingState && !progressbar) return false;

        // A normally approved post is terminal. Later comment/video spinners must not collapse it.
        const scanComplete = post.getAttribute?.('data-fb-v25-scan-complete') || '';
        if (scanComplete === '1' && post.classList?.contains('fb-post-approved')) return false;

        // v65: real content always wins immediately, even if Facebook leaves a loading marker
        // mounted for another turn. The canonical post is re-screened before the next paint.
        const stableContent = !!post.querySelector(FB_STABLE_POST_CONTENT_SELECTOR_V52);
        if (stableContent) return false;

        const compactText = String(post.textContent || '').replace(/\s+/g, ' ').trim();
        if (loadingState) return compactText.length < 220;

        // A bare progressbar is a weaker signal than Facebook's loading-state marker.
        return compactText.length < 90 && !post.querySelector('img[src], a[href], video');
    } catch (e) {
        return false;
    }
};

const retainFBNativeHydrationSlotV53 = (post) => {
    try {
        if (!post?.classList || !post.isConnected) return false;
        // v81: capture the genuine native loading markup for a visual-only handoff if React
        // unmounts it before the pending post receives its approval decision.
        captureFBNativeSkeletonSnapshotV81(post);
        post.classList.add('fb-native-skeleton-visible-v65');
        post.classList.remove(
            'fb-native-post-hydrating-v52', 'fb-feed-slot-hydrating-v52', 'fb-feed-slot-screening-v51',
            'fb-post-screening-v47', 'fb-post-resume-screening-v60', 'fb-post-scanning'
        );
        post.removeAttribute?.('data-fb-v52-hydrating-slot');
        __fbNativeHydrationTrackedPostsV53.add(post);
        __fbNativeHydrationSlotByPostV53.delete(post);
        return true;
    } catch (e) {
        return false;
    }
};

const releaseFBNativeHydrationSlotV53 = (post) => {
    try {
        if (!post) return;
        const handoff = findFBNativeSkeletonEntryV82(post);
        const departingNative = !!(handoff?.template && post.isConnected &&
            isFBHomeFeedSurface() && !document.hidden &&
            !isFBNativeHydrationOnlyPost(post, false));
        // v86: secure the real post *before* removing the native-skeleton exemption.
        // Capture already happened during the genuine Facebook loading state; this
        // cannot approve content or fabricate a skeleton for a new/unknown post.
        if (departingNative && !post.classList.contains('fb-post-approved') &&
            !post.classList.contains('fb-post-banned') &&
            post.getAttribute?.('data-fb-v25-scan-complete') !== '1') {
            applyFBPostScreeningClassV60(post, true);
        }
        post.classList?.remove(
            'fb-native-skeleton-visible-v65', 'fb-native-post-hydrating-v52',
            'fb-feed-slot-hydrating-v52', 'fb-feed-slot-screening-v51'
        );
        post.removeAttribute?.('data-fb-v52-hydrating-slot');
        post.style?.removeProperty('--fb-v51-screen-height');
        __fbNativeHydrationTrackedPostsV53.delete(post);
        __fbNativeHydrationSlotByPostV53.delete(post);
        // Mount during the same transition, instead of waiting for a 400 ms sweep.
        // The ordinary canonical scanner will retire it on an approved/banned decision.
        if (departingNative && !handoff.mounted) {
            showFBNativeSkeletonSnapshotWhilePendingV81(post);
            if (handoff.mounted) traceFBNativeSkeletonV82('immediate-handoff-v86', handoff);
        }
    } catch (e) {}
};

const addFBNativeHydrationCandidatesV53 = (root, candidates, documentWide = false) => {
    try {
        if (!root || !candidates) return;
        const doc = root.nodeType === 9 ? root : (root.ownerDocument || document);

        const addPost = (seed) => {
            try {
                if (!seed?.closest || isFBInsideEmbeddedChatSurfaceV56(seed)) return;
                const post = getFBFeedUnitWrapper(seed) || seed.closest('[role="feed"] [role="article"]');
                if (post?.isConnected && !isFBInsideEmbeddedChatSurfaceV56(post) && !isProfileHeaderProtectedArea(post)) candidates.add(post);
            } catch (e) {}
        };

        if (root.nodeType === 9 || documentWide) {
            __fbNativeHydrationTrackedPostsV53.forEach(post => candidates.add(post));
            const markers = doc.querySelectorAll(FB_NATIVE_POST_LOADING_MARKER_QUERY_V53);
            for (let i = 0; i < markers.length && i < 80; i++) addPost(markers[i]);
            return;
        }

        if (root.nodeType !== 1) return;
        addPost(root);
        if (root.matches?.(FB_NATIVE_FEED_UNIT_SELECTOR_V53)) candidates.add(getFBFeedUnitWrapper(root) || root);

        const markers = root.querySelectorAll?.(FB_NATIVE_POST_LOADING_SELECTOR_V52) || [];
        for (let i = 0; i < markers.length && i < 24; i++) addPost(markers[i]);

        // A removed loading marker leaves no marker to discover. Include a few canonical
        // descendants of the mutation root so a previously tracked owner can be released.
        const units = root.querySelectorAll?.(FB_NATIVE_FEED_UNIT_SELECTOR_V53) || [];
        for (let i = 0; i < units.length && i < 12; i++) candidates.add(getFBFeedUnitWrapper(units[i]) || units[i]);

        __fbNativeHydrationTrackedPostsV53.forEach(post => {
            try { if (root === post || root.contains?.(post)) candidates.add(post); } catch (e) {}
        });
    } catch (e) {}
};

function syncFBNativePostHydrationSlots(root = document) {
    try {
        if (isFBMessengerPath(window.location.href)) return 0;
        const candidates = new Set();
        addFBNativeHydrationCandidatesV53(root, candidates, root?.nodeType === 9);
        candidates.forEach(post => {
            try {
                if (!post?.isConnected || isFBInsideEmbeddedChatSurfaceV56(post)) {
                    releaseFBNativeHydrationSlotV53(post);
                    return;
                }
                if (isFBNativeHydrationOnlyPost(post, false)) retainFBNativeHydrationSlotV53(post);
                else releaseFBNativeHydrationSlotV53(post);
            } catch (e) {}
        });
        return __fbNativeHydrationTrackedPostsV53.size;
    } catch (e) {
        return 0;
    }
}

const queueFBNativePostHydrationSyncV53 = (root) => {
    try {
        // v65: MutationObserver callbacks already run before paint. Classify the local subtree
        // immediately instead of starting a second delayed hydration state machine.
        syncFBNativePostHydrationSlots(root);
    } catch (e) {}
};

// ===== v83: reconnect the native-skeleton detector to the real feed lifecycle =====
// The v53 detector had no callers. The generic post scanner only encounters a subset of
// skeletons, which leaves valid Facebook placeholders unclaimed until React removes them.
// Listen for loading-state insertions locally; do not scan every page mutation or clone any
// React-owned node here. The v82 visual handoff continues to handle detached containers.
const __fbNativeSkeletonUnclaimedLoggedV83 = new WeakSet();

const syncFBNativeSkeletonMutationBatchV83 = (mutations) => {
    try {
        if (!isFBHomeFeedSurface() || isFBMessengerPath() || isFBNoPostScanUrl() || document.hidden) return;
        const roots = new Set();
        const inspect = (node) => {
            if (!node || node.nodeType !== 1 || roots.size >= 12) return;
            if (node.closest?.('#fb-native-skeleton-portal-v82') ||
                node.id === 'fb-native-skeleton-portal-v82' ||
                node.id === 'fb-native-skeleton-trace-v82') return;
            // Look only at the inserted node/subtree, not its parent feed or entire document.
            const directMarker = node.matches?.('[data-visualcompletion="loading-state"]');
            const nestedMarker = directMarker ? node : node.querySelector?.('[data-visualcompletion="loading-state"]');
            if (!nestedMarker || !nestedMarker.closest?.('[role="feed"]')) return;
            const unit = getFBFeedUnitWrapper(nestedMarker);
            if (unit?.isConnected && !isFBInsideEmbeddedChatSurfaceV56(unit)) roots.add(unit);
        };

        for (let i = 0; i < mutations.length && roots.size < 12; i++) {
            const mutation = mutations[i];
            if (mutation.type !== 'childList') continue;
            const added = mutation.addedNodes;
            for (let j = 0; added && j < added.length && roots.size < 12; j++) inspect(added[j]);
            // If React removes only the loading marker, reclaim the already tracked slot
            // promptly. Its visual copy may then cover the verified-pending post.
            if (mutation.removedNodes?.length && __fbNativeHydrationTrackedPostsV53.size < 24) {
                const owner = mutation.target?.nodeType === 1
                    ? getFBFeedUnitWrapper(mutation.target) : null;
                if (owner && __fbNativeHydrationTrackedPostsV53.has(owner)) roots.add(owner);
            }
        }

        for (const unit of roots) {
            queueFBNativePostHydrationSyncV53(unit);
            if (!unit.querySelector?.('[data-visualcompletion="loading-state"]') ||
                findFBNativeSkeletonEntryV82(unit) || __fbNativeSkeletonUnclaimedLoggedV83.has(unit)) continue;
            // A one-shot, content-free failure clue if Facebook's own loader wasn't capturable.
            __fbNativeSkeletonUnclaimedLoggedV83.add(unit);
            const rect = unit.getBoundingClientRect?.();
            traceFBNativeSkeletonV82('native-unclaimed', null,
                `nodes=${unit.querySelectorAll?.('*').length || 0};width=${Math.round(rect?.width || 0)};height=${Math.round(rect?.height || 0)}`);
        }
    } catch (e) {}
};

const syncFBInitialNativeSkeletonsV83 = () => {
    try {
        if (!isFBHomeFeedSurface() || isFBNoPostScanUrl()) return;
        // Once per initial load, search only for Facebook's native loading markers.
        syncFBNativePostHydrationSlots(document);
    } catch (e) {}
};

const isProbablyHomeFeedUnit = (el) => {
    try {
        if (!el || !el.closest) return false;
        if (isProfileHeaderProtectedArea && isProfileHeaderProtectedArea(el)) return false;
        if (isTopLeftSearchDropdownElement && isTopLeftSearchDropdownElement(el)) return false;
        if (el.closest('[role="banner"], [role="navigation"]')) return false;
        if (el.closest('[role="feed"]') ||
            el.matches?.('div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) return true;
        // The 434 and wrestling Pages may mount their post as a standalone
        // article, without a role=feed. Apply the same post-level CTA/recommendation
        // policies only to a positively identified, top-level Page story.
        return !!(isCurrentSpecificUrlSurface() && el.matches?.('[role="article"]') &&
            el.closest?.('[role="main"]') && !el.parentElement?.closest?.('[role="article"]') &&
            el.querySelector?.('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]'));
    } catch (e) {
        return false;
    }
};

const getCompactLowerText = (el, fallback = '') => {
    try {
        const raw = collectLightAndOpenShadowTextScoped(
            el,
            fallback || el?.innerText || el?.textContent || '',
            {
                maxHostSearchNodes: 80,
                maxShadowHosts: 4,
                maxTextNodes: 55,
                maxShadowNodes: 35,
                maxChars: 2600,
                maxDepth: 1,
                includeAttributes: true
            }
        );
        return String(raw || '').replace(/\s+/g, ' ').trim().toLowerCase();
    } catch (e) {
        return String(fallback || el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    }
};

// v38: surgical Reels carousel detector.
// Facebook puts /reel/ links inside normal posts too, so a raw reel URL is NOT enough
// to delete a FeedUnit. Only hide obvious mid-feed Reels/Kelat carousel modules.
const isFBMidFeedReelsCarousel = (seed) => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit || !isProbablyHomeFeedUnit(unit)) return false;
        if (isNotificationPanelElement(unit) || isFBCommentSurfaceElement(unit) || isInsideComment(unit)) return false;
        if (isProfileHeaderProtectedArea(unit) || isTopLeftSearchDropdownElement(unit)) return false;

        const reelLinkSelector = [
            'a[href^="/reel/"]',
            'a[href*="facebook.com/reel/"]',
            'a[data-fbcleaner-urlsig^="/reel/"]',
            'a[data-fbcleaner-urlsig*="facebook.com/reel/"]',
            'a[aria-label^="Kela käyttäjältä"]',
            'a[aria-label^="Reel by"]'
        ].join(',');

        const countReelLinks = (root) => {
            try {
                const links = root && root.querySelectorAll ? root.querySelectorAll(reelLinkSelector) : [];
                return Math.min(links.length, 4);
            } catch (e) {
                return 0;
            }
        };

        // Actual Reels shelf/carousel usually exposes its own labelled region.
        const reelRegions = unit.querySelectorAll?.('[aria-label="Kelat"][role="region"], [aria-label="Reels"][role="region"]') || [];
        for (let i = 0; i < reelRegions.length; i++) {
            const region = reelRegions[i];
            const localHeading = getCompactLowerText(region).slice(0, 500);
            if (countReelLinks(region) >= 1 || localHeading === 'reels' || localHeading === 'kelat' || /\b(reels|kelat)\b/.test(localHeading)) {
                return true;
            }
        }

        // Heading-only shelves: require the heading itself to be exactly Reels/Kelat.
        // This avoids killing a normal post whose text merely says "reels".
        const headings = unit.querySelectorAll ? unit.querySelectorAll('h2, h3, h4, [role="heading"]') : [];
        for (let i = 0; i < headings.length; i++) {
            const heading = headings[i];
            if (!heading || heading.closest?.('[role="button"], [role="link"], [role="navigation"], [role="banner"]')) continue;
            const headingText = getCompactLowerText(heading);
            if (headingText === 'reels' || headingText === 'kelat') return true;
        }

        // Fallback: a horizontal shelf with multiple reel cards is a carousel.
        // A single /reel/ permalink is treated as a normal post/status and allowed.
        if (countReelLinks(unit) >= 2) {
            const carouselish = unit.querySelector?.('[aria-orientation="horizontal"], [role="list"], [data-pagelet*="Reels" i], [aria-label*="Reels" i], [aria-label*="Kelat" i]');
            if (carouselish) return true;
        }

        return false;
    } catch (e) {
        return false;
    }
};

// ===== v44: AI-info post rejection =====
// Captured Facebook markup exposes the disclosure as an exact role=button label:
// "Tekoälytiedot". Match only exact button/ARIA/title labels so ordinary discussion
// about AI, computers, games, or generated-content policy is not collateral damage.
const FB_AI_INFO_BUTTON_LABELS = [
    /^tekoälytiedot$/i,
    /^ai info$/i,
    /^ai information$/i
];

const postHasAIInfoTag = (seed) => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return false;
        const post = getFBFeedUnitWrapper(seed) || seed;
        if (!post || !post.querySelectorAll) return false;
        if (isNotificationPanelElement(post) || isFBCommentSurfaceElement(post) || isInsideComment(post)) return false;

        const buttons = post.querySelectorAll('[role="button"], button');
        for (let i = 0; i < buttons.length && i < 180; i++) {
            const button = buttons[i];
            if (!button || isInsideComment(button) || isNotificationPanelElement(button)) continue;

            const labels = [
                button.textContent || button.innerText || '',
                button.getAttribute?.('aria-label') || '',
                button.getAttribute?.('title') || ''
            ];

            for (let j = 0; j < labels.length; j++) {
                const label = fbNotifNorm(labels[j]);
                if (matchesFBTextRegexListV331(FB_AI_INFO_BUTTON_LABELS, label)) return true;
            }
        }
    } catch (e) {}
    return false;
};

// ===== v77/v295: exact timestamp-adjacent header CTA detection =====
// The FeedUnit header may use a flat span.x78zum5 row or nested span[dir="ltr"]
// wrappers around the timestamp dot and Liity/Join/Seuraa/Follow button.
// Require the exact header label AND a nearby timestamp separator; avoid
// Facebook's generic obfuscated CSS classes and text elsewhere in the post.
const FB_OWN_FEED_HEADER_CTA_TEXT_V77 = [/^liity$/i, /^join$/i, /^seuraa$/i, /^follow$/i];
const FB_OWN_FEED_HEADER_CTA_SELECTOR_V295 = 'span > div[role="button"], span > button[role="button"]';

const getFBHeaderCTALabelV295 = button => {
    try {
        if (!button?.matches?.(FB_OWN_FEED_HEADER_CTA_SELECTOR_V295)) return '';
        const textLabel = fbNotifNorm(button.textContent || '');
        if (matchesFBTextRegexListV331(FB_OWN_FEED_HEADER_CTA_TEXT_V77, textLabel)) return textLabel;
        // Some Facebook headers label an empty button through ARIA first.
        // Never let an aria-label override unrelated visible button text.
        if (textLabel) return '';
        const ariaLabel = fbNotifNorm(button.getAttribute?.('aria-label') || '');
        return matchesFBTextRegexListV331(FB_OWN_FEED_HEADER_CTA_TEXT_V77, ariaLabel) ? ariaLabel : '';
    } catch (e) { return ''; }
};

const hasFBHeaderTimestampSeparatorV295 = button => {
    try {
        // The immediate span may be an extra wrapper. Stay inside a maximum
        // of three compact inline levels; never search the entire post for a dot.
        let holder = button?.parentElement;
        for (let depth = 0; holder && depth < 3; depth++) {
            if (holder.tagName !== 'SPAN') break;
            const preceding = holder.previousElementSibling;
            if (preceding?.tagName === 'SPAN') {
                if (preceding.getAttribute('aria-hidden') === 'true' &&
                    fbNotifNorm(preceding.textContent || '') === '·') return true;
                const separators = preceding.querySelectorAll('span[aria-hidden="true"]');
                for (let i = 0; i < separators.length && i < 4; i++) {
                    if (fbNotifNorm(separators[i].textContent || '') === '·') return true;
                }
            }
            // Covers e.g. span[dir=ltr] > span(dot) + span > span > div[role=button].
            holder = holder.parentElement;
        }
    } catch (e) {}
    return false;
};

const hasFBTimestampAdjacentHeaderCTAV77 = (unit, allowedLabels) => {
    try {
        if (!unit?.querySelectorAll) return false;
        const buttons = unit.querySelectorAll(FB_OWN_FEED_HEADER_CTA_SELECTOR_V295);
        for (let i = 0; i < buttons.length && i < 120; i++) {
            const button = buttons[i];
            if (!matchesFBTextRegexListV331(allowedLabels, getFBHeaderCTALabelV295(button))) continue;
            if (isInsideComment(button) || isFBCommentSurfaceElement(button) ||
                isNotificationPanelElement(button) || isFBInsideEmbeddedChatSurfaceV56(button) ||
                button.closest?.('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')) continue;
            if (hasFBHeaderTimestampSeparatorV295(button)) return true;
        }
    } catch (e) {}
    return false;
};

// v295: A header CTA may arrive either as new markup (childList) or as text
// filled into an existing button (characterData). Observe both forms locally.
// This is a terminal veto only; ordinary approved posts are never reopened for
// general screening, and the feed's skeleton/approval timing remains unchanged.
const installFBLateHeaderCTATextWatchV295 = () => {
    try {
        const buttonSelector = FB_OWN_FEED_HEADER_CTA_SELECTOR_V295;
        const observer = trackObserver(new MutationObserver(mutations => {
            try {
                if (isFBMessengerPath(window.location.href) || isFBNoPostScanUrl()) return;
                const posts = new Set();
                // v311: characterData edits inside an already approved caption must be
                // checked before the next paint, not in a later timed Page sweep.
                // Keep this scoped to actual caption roots; comments and UI labels
                // are never treated as new post content.
                const changedApprovedCaptionsV311 = new Set();
                const newlyBlockedAttachmentPostsV317 = new Set();
                const inspectBlockedAttachmentV317 = node => {
                    try {
                        if (newlyBlockedAttachmentPostsV317.size >= 12) return;
                        const el = node?.nodeType === 3 ? node.parentElement : node;
                        if (!el || el.nodeType !== 1 || !el.closest) return;
                        if (isInsideComment(el) || isNotificationPanelElement(el) ||
                            isFBInsideEmbeddedChatSurfaceV56(el)) return;
                        const candidates = [];
                        if (el.matches?.('a[href]')) candidates.push(el);
                        const more = el.querySelectorAll?.('a[href]') || [];
                        for (let k = 0; k < more.length && k < 24; k++) candidates.push(more[k]);
                        for (const link of candidates) {
                            if (isInsideComment(link) || isNotificationPanelElement(link)) continue;
                            if (!matchesBlockedUrlCandidates(safeDecodeFBValue(
                                (link.href || '') + ' ' + (link.getAttribute('href') || '')))) continue;
                            const post = getFBCanonicalPostV65(link);
                            if (!post?.isConnected || !isFBPostScannerSafeCandidateV65(post)) continue;
                            newlyBlockedAttachmentPostsV317.add(post);
                        }
                    } catch (e) {}
                };
                const inspectCaptionChangeV311 = (node, includeAddedDescendants = false) => {
                    if (changedApprovedCaptionsV311.size >= 12) return;
                    const element = node?.nodeType === 3 ? node.parentElement : node;
                    if (!element?.closest) return;
                    const selector = '[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]';
                    const inspectCaption = caption => {
                        if (!caption || isInsideComment(caption) || isNotificationPanelElement(caption)) return;
                        const post = getFBCanonicalPostV65(caption);
                        if (post?.isConnected && post.classList?.contains('fb-post-approved') &&
                            post.getAttribute('data-fb-v25-scan-complete') === '1' &&
                            isFBPostScannerSafeCandidateV65(post)) changedApprovedCaptionsV311.add(post);
                    };
                    inspectCaption(element.closest(selector) ||
                        (element.matches?.(selector) ? element : null));
                    // Facebook can replace a whole caption beneath a generic wrapper.
                    // Only inspect newly added caption roots, not the entire feed.
                    if (!includeAddedDescendants || !element.querySelectorAll ||
                        changedApprovedCaptionsV311.size >= 12) return;
                    const captions = element.querySelectorAll(selector);
                    for (let i = 0; i < captions.length && i < 8 &&
                        changedApprovedCaptionsV311.size < 12; i++) inspectCaption(captions[i]);
                };
                const testButton = button => {
                    if (!button?.matches?.(buttonSelector)) return;
                    if (!getFBHeaderCTALabelV295(button)) return;
                    const post = getFBCanonicalPostV65(button);
                    if (post && isFBPostScannerSafeCandidateV65(post)) posts.add(post);
                };
                const inspectNode = node => {
                    const element = node?.nodeType === 3 ? node.parentElement : node;
                    if (!element || element.nodeType !== 1) return;
                    // Ignore menus, the right rail and other non-feed subtrees.
                    if (!element.closest?.('[role="feed"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"]') &&
                        !element.closest?.(FB_CANONICAL_POST_SELECTOR_V65) &&
                        !element.matches?.('[role="feed"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"]') &&
                        !element.querySelector?.(FB_CANONICAL_POST_SELECTOR_V65)) return;
                    testButton(element.closest?.(buttonSelector));
                    if (element.matches?.(buttonSelector)) testButton(element);
                    if (!element.querySelectorAll || posts.size >= 10) return;
                    const buttons = element.querySelectorAll(buttonSelector);
                    for (let i = 0; i < buttons.length && i < 24 && posts.size < 10; i++) {
                        testButton(buttons[i]);
                    }
                };
                for (let i = 0; i < mutations.length && i < 96 && posts.size < 10; i++) {
                    const mutation = mutations[i];
                    if (mutation.type !== 'attributes') {
                        inspectCaptionChangeV311(mutation.target);
                    }
                    if (mutation.type === 'characterData') {
                        if (matchesFBTextRegexListV331(FB_OWN_FEED_HEADER_CTA_TEXT_V77, fbNotifNorm(mutation.target?.nodeValue || ''))) {
                            inspectNode(mutation.target);
                        }
                        continue;
                    }
                    if (mutation.type === 'attributes') {
                        if (mutation.attributeName === 'href') inspectBlockedAttachmentV317(mutation.target);
                        else inspectNode(mutation.target);
                        continue;
                    }
                    // A complete Follow button can be inserted with its text already present.
                    // Also catch a text node added to a previously empty header button.
                    const added = mutation.addedNodes;
                    for (let j = 0; added && j < added.length && j < 20 && posts.size < 10; j++) {
                        const node = added[j];
                        if (node.nodeType === 3) {
                            if (matchesFBTextRegexListV331(FB_OWN_FEED_HEADER_CTA_TEXT_V77, fbNotifNorm(node.nodeValue || ''))) inspectNode(node);
                        } else if (node.nodeType === 1) {
                            inspectNode(node);
                            inspectBlockedAttachmentV317(node);
                            inspectCaptionChangeV311(node, true);
                        }
                    }
                }
                for (const post of newlyBlockedAttachmentPostsV317) {
                    if (post.classList.contains('fb-post-banned') ||
                        post.classList.contains('fb-element-banned')) continue;
                    banPostAfterScan(post, 'blocked link inserted/hydrated before paint v317');
                    __fb434NoGlimpseStatsV317.blockedLinkBeforePaint++;
                }
                for (const post of changedApprovedCaptionsV311) {
                    try {
                        if (post.classList.contains('fb-post-banned') || !post.isConnected) continue;
                        if (auditFBApprovedVisibleCaptionV331(post)) continue;
                        if (matchesAnyActiveRegex(collectPostTextForScan(post))) {
                            banPostAfterScan(post, 'late caption edit: blocked words/regex');
                        }
                    } catch (e) {}
                }
                for (const post of posts) {
                    // Revalidate the full header shape and surface before applying a ban.
                    // Caption words, comments, menus and contact buttons cannot pass this.
                    if (!post.classList.contains('fb-post-banned') &&
                        hasFBUnconnectedFeedHeaderCTAV77(post)) {
                        banPostAfterScan(post, 'late-inserted header Follow/Join CTA');
                    }
                }
            } catch (e) {}
        }));
        observer.observe(document.documentElement, {
            subtree: true, childList: true, characterData: true,
            attributes: true, attributeFilter: ['role', 'aria-label', 'href']
        });
    } catch (e) {}
};

const hasFBUnconnectedFeedHeaderCTAV77 = (seed) => {
    try {
        // v322: Dad gets this exact timestamp-adjacent outsider CTA check ONLY
        // inside a real front-page [role=feed] post. No normal cosmetics on Dad's
        // profile/group/Page/search/notification surfaces.
        const dadHomeCTA = isFBDadHomeFeedCTAPolicyV322();
        if (isFBNoPostScanUrl() || isFBMessengerPath(window.location.href) ||
            isFBTrustedProfileTimelineSurface() ||
            (!dadHomeCTA && !isFBCosmeticElementHidingAllowed())) return false;
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit?.querySelectorAll || (dadHomeCTA && !unit.closest?.('[role="feed"]'))) return false;
        // v295: isProbablyHomeFeedUnit() and isProfileHeaderProtectedArea() also
        // inspect DESCENDANTS. A normal feed post containing an h1 or a photo
        // permalink was therefore treated as a protected profile header, even
        // with an exact timestamp-adjacent Seuraa/Liity button in its own header.
        // Judge the post ROOT and its ancestors only, as the canonical scanner
        // already does. Never exempt the entire post because of content inside it.
        // Supported Pages can place a standalone top-level article outside [role=feed].
        // Require a real story-message and the exact timestamp-adjacent CTA below.
        const standalonePageArticle = isCurrentSpecificUrlSurface() &&
            unit.matches?.('[role="article"]') && !!unit.closest?.('[role="main"]') &&
            !unit.parentElement?.closest?.('[role="article"]') &&
            !!unit.querySelector?.('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
        if (!unit.closest?.('[role="feed"]') &&
            !unit.matches?.('div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]') &&
            !standalonePageArticle) return false;
        if (unit.matches?.(FB_PROFILE_HEADER_PROTECT_SELECTOR) ||
            unit.closest?.(FB_PROFILE_HEADER_PROTECT_SELECTOR) ||
            isTopLeftSearchDropdownElement(unit)) return false;
        if (isNotificationPanelElement(unit) || isFBCommentSurfaceElement(unit) || isInsideComment(unit) ||
            isFBInsideEmbeddedChatSurfaceV56(unit)) return false;
        return hasFBTimestampAdjacentHeaderCTAV77(unit, FB_OWN_FEED_HEADER_CTA_TEXT_V77);
    } catch (e) {}
    return false;
};

const hasRestrictedFeedCTAOrReels = (seed) => {
    try {
        // Dad's account: never inherit AI/Reels/recommendation/loose CTA scans.
        // The only valid signal is an exact timestamp-adjacent Join/Follow button
        // on a canonical post in the front-page feed.
        if (isFBDadHomeFeedCTAPolicyV322()) return hasFBUnconnectedFeedHeaderCTAV77(seed);
        if (!isFBCosmeticElementHidingAllowed()) return false;
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit || !isProbablyHomeFeedUnit(unit)) return false;

        if (postHasAIInfoTag(unit)) return true;
        if (hasFBUnconnectedFeedHeaderCTAV77(unit)) return true;

        // v65: recommendation labels are terminal post-level signals just like Join/Follow.
        // Use the comment-safe post text so a comment saying "suggested for you" cannot kill
        // an otherwise valid friend's/page post.
        try {
            const recommendationText = typeof collectPostTextForScan === 'function'
                ? collectPostTextForScan(unit)
                : normalizeFBText(unit.textContent || unit.innerText || '');
            if (matchesFBTextRegexListV331(FB_RESTRICTED_FEED_SUGGESTION_TEXT_V65, recommendationText)) return true;
        } catch (e) {}

        // v38: only real mid-feed Reels/Kelat carousels are removed.
        // Normal posts/statuses that Facebook links as /reel/ are allowed through.
        if (isFBMidFeedReelsCarousel(unit)) return true;

        // Captured Liity/Join and Seuraa/Follow buttons are small inline CTA div[role=button]
        // wrappers, often under span.x3nfvp2 or span.xdwrcjd.xuxw1ft.
        const buttons = querySelectorAllOpenShadowScoped(unit, 'div[role="button"], button[role="button"], button', {
            maxNodes: 120,
            maxHostSearchNodes: 180,
            maxShadowHosts: 6,
            maxDepth: 1
        });

        for (let i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            const txt = getCompactLowerText(btn);
            if (matchesFBTextRegexListV331(FB_RESTRICTED_FEED_CTA_TEXT, txt)) return true;

            // Extra structural path from uploaded snippets: exact inline text span inside the button.
            const labelSpan = btn.querySelector?.('span.x1fey0fg, span.x193iq5w');
            if (labelSpan) {
                const label = getCompactLowerText(labelSpan);
                if (matchesFBTextRegexListV331(FB_RESTRICTED_FEED_CTA_TEXT, label)) return true;
            }
        }

        return false;
    } catch (e) {
        return false;
    }
};

const markFBFeedUnitApproved = (seed) => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit || !unit.classList) return;
        forgetFBNativeSkeletonSnapshotV81(unit);
        releaseFBFeedSlot(unit);
        unit.classList.add('fb-feed-unit-approved', 'fb-post-approved');
        unit.classList.remove('fb-post-banned', 'fb-element-banned', 'fb-group-suggestions-banned', 'fb-post-screening-v47', 'fb-post-resume-screening-v60');
        unit.querySelectorAll?.('[role="article"]').forEach(article => {
            try { article.classList.add('fb-post-approved'); } catch (e) {}
        });
    } catch (e) {}
};

const hideFBFeedUnitHard = (seed, reason = 'restricted feed unit') => {
    try {
        const unit = getFBFeedUnitWrapper(seed) || seed;
        if (!unit || !unit.style) return false;
        forgetFBNativeSkeletonSnapshotV81(unit);
        unit.classList.remove('fb-feed-unit-approved', 'fb-post-approved', 'fb-post-screening-v47', 'fb-post-resume-screening-v60');
        unit.querySelectorAll?.('[role="article"]').forEach(article => {
            try { article.classList.remove('fb-post-approved'); } catch (e) {}
        });
        hideElementHard(unit, 'fb-post-banned');
        collapseFBFeedSlot(unit);
        devLog(`🚫 Feed unit hidden by v23: ${reason}`);
        return true;
    } catch (e) {
        return false;
    }
};

const scrubRestrictedFeedUnits = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed() && !isFBDadHomeFeedCTAPolicyV322()) return;
        updateFBHomeFeedGateClass();
        if (!isFBHomeFeedSurface()) return;

        const selectors = [
            'div[data-pagelet^="FeedUnit_"]',
            'div[data-pagelet^="TimelineFeedUnit_"]',
            '[role="feed"] [role="article"]'
        ];

        const seen = new WeakSet();
        let hidden = 0;
        selectors.forEach(selector => {
            try {
                document.querySelectorAll(selector).forEach(candidate => {
                    const unit = getFBFeedUnitWrapper(candidate) || candidate;
                    if (!unit || seen.has(unit)) return;
                    seen.add(unit);
                    if (unit.classList?.contains('fb-post-banned') || unit.classList?.contains('fb-element-banned')) return;
                    if (unit.getAttribute?.('data-fb-v25-scan-complete') === '1' && unit.classList?.contains('fb-post-approved')) return;
                    if (applyCachedFBFeedUnitRestrictionDecision(unit)) return;
                    if (hasRestrictedFeedCTAOrReels(unit)) {
                        rememberFBElementDecision(unit, 'feed-unit-restriction', 'banned', 'AI-info tag, Liity/Join, Seuraa/Follow, or verified mid-feed Reels carousel');
                        if (hideFBFeedUnitHard(unit, 'AI-info tag, Liity/Join, Seuraa/Follow, or verified mid-feed Reels carousel')) hidden++;
                    } else {
                        rememberFBElementDecision(unit, 'feed-unit-restriction', 'approved');
                    }
                });
            } catch (e) {}
        });

        if (hidden > 0) devLog(`v23 scrubbed ${hidden} restricted home-feed unit(s)`);
    } catch (e) {
        console.log('Error scrubbing restricted feed units v23: ' + e.message);
    }
};

// v25.4.23: hide the "Ryhmäehdotuksesi" / group suggestions carousel as a whole feed card.
const hideGroupSuggestionsOnFeed = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        if (!isFBHomeFeedSurface()) return;
        const candidates = document.querySelectorAll([
            '[role="feed"] [role="article"]',
            'div[data-pagelet^="FeedUnit_"]',
            'div[data-pagelet^="TimelineFeedUnit_"]'
        ].join(','));

        candidates.forEach((card) => {
            try {
                if (!card || card.classList.contains('fb-element-banned') || card.classList.contains('fb-group-suggestions-banned')) return;
                if (card.getAttribute?.('data-fb-v25-scan-complete') === '1' && card.classList.contains('fb-post-approved')) return;
                const text = normalizeFBText(card.textContent || card.innerText || '');
                const hasGroupSuggestionText =
                    text.includes('ryhmäehdotuksesi') ||
                    text.includes('group suggestions') ||
                    text.includes('suggested groups');
                const hasGroupJoinControls = !!(card.querySelector && card.querySelector('[aria-label="Liity ryhmään"], [aria-label="Join group"], a[href*="/groups/"]'));
                const hasSuggestedGroupRemove = !!(card.querySelector && card.querySelector('[aria-label*="Poista ehdotettu ryhmä"], [aria-label*="Remove suggested group"]'));
                if (hasGroupSuggestionText || (hasGroupJoinControls && hasSuggestedGroupRemove)) {
                    const unit = getFBFeedUnitWrapper(card) || card.closest('[role="article"]') || card;
                    hideElementHard(unit, 'fb-group-suggestions-banned');
                }
            } catch (e) {}
        });
    } catch (e) {
        console.log('Error hiding group suggestions feed card: ' + e.message);
    }
};

// --- ARRAYS AND CONFIGURATION ---
const paramsToDelete = ["set", "type"];    // ===== ACCOUNT-SCOPED STRICT FILTERS =====
// FBID/person filtering is only active for explicitly supported logged-in accounts.
const SUPPORTED_FBID_LIST = [
    '100005050653554'
];

const getLoggedInFacebookAccountFbid = () =>
    getCachedLoggedInFacebookAccountFbid(250000);

const isStrictAccountEnabled = () => {
    try {
        const accountFbid = getLoggedInFacebookAccountFbid();

        // Personal scrubbers are Haukkis-only.
        // If Facebook has not exposed the logged-in account ID yet, fail open/off.
        // Dad's account must not inherit the isolated/contact/profile filters.
        if (!accountFbid) return false;

        return SUPPORTED_FBID_LIST.includes(accountFbid);
    } catch (e) {
        return false;
    }
};

let __fbStrictAccountEnabled = false;

const isolatedFbids = [
	'1211026318928667',
	'537550366276269',
	'623119941052644',
	'576288902402415',
	'545014018863237',
	'434866806544626',
	'577933972237908',
	'568117709886201',
	'577933912237914',
	'247979528654747',
	'623591001005538',
	'578307698867202',
	'8607987962565762',
	'9304570432907508',
	'9434929546538262',
	'8594043307293561',
	'8193551130676116',
	'8187588197939076',
	'100064492520692',
	'8894604553904100',
	'577936375571001',
	'577934212237884',
	'7950002728364292',
	'100000723216521',
	'100002019726100',
	'100000420676113',
	'100001222610889',
	'100001576806169',
	'100002704826559',
	'371861326178508',
	'100000764364623',
	'100006231940849',
	'100013206342389',
	'100079421143598',
	'100002140178481',
	'8062936260404271',
	'2717246041744548',
	'100084859553388',
	'100079684276475',
	'100007491272181',
	'100000404984016',
	'100046099231198',
	'1738029402',
	'779432839',
	'1139183121',
	'610250511',
	'1612549900',
	'1824830844',
	'1495428881',
	'1120952529',
	'1356706889',
	'10225004332552385',
	'100000761260745',
	'10219580837008386',
	'10220029018452642',
	'100000333296273',
	'10223968662581283',
	'10221462519169264',
	'10224094556048541',
	'1014542354035878',
	'1014535897369857',
	'100000142473398',
	'1340482475983050',
	'6872722896092286',
	'100001785490722',
	'61584748958609',
	'100000645744865',
	'1344030092294955',
	'895923403772295',
	'895814217116547',
	'1062802150417752',
	'1060897693941531',
	'100001691946017',
	'100008096086911',
	'1364634045693372',
	'1458027414228555',
	'1240143084949993',
	'100000586987296',
	'100087788457831',
	'100001691946017',
	'100006990613731',
	'100010248457252',
	'292715294181170',
	'505428986169752',
	'100002030632206',
	'100000873315103',
	'100027515703287',
	'100005784843977',
	'100002556506206',
	'444809228883717',
	'100056243073397',
	'462339497310048',
	'1014126078618693',
	'100023001972023',
	'973601849337783',
	'970049886359646',
	'100001581857271',
	'1256224499884112',
	'940194702678498',
	'9761862833844930',
	'61555778018195',
	'936445033053465',
	'907980612566574',
	'8065217176842846',
	'895381147159854',
	'100000837807327',
	'100010956817436',
	'100000658481983',
	'100000767754620',
	'1080918508606116',
	'100002325955967',
	'1072683142762986',
	'630426793655292',
	'609256709105634',
	'555485811149391',
	'548697141828258',
	'1079952645369369',
	'1209351935762772',
	'24185005747770732',
	'24185005784437395',
	'1178535568844409',
	'101371466560830',
	'1166215320076434',
	'1158912826275168',
	'24697494943188474',
	'24697494953188473',
	'1109723022392331',
	'100000639309471',
	'100001730786421',
	'1099222803442353',
	'1090312024333431',
	'100026405029973',
	'867521339945835',
	'371863449511629',
	'156025504001094',
	'371863216178319',
	'368533993177908',
	'509864159059568',
	'504758682903449',
	'2155319098244876',
	'293678390751527',
	'292375400881826',
	'100003019443729',
	'599253748555949',
	'855022637862372',
	'1467275073303789',
	'24332459019692070',
	'843081002389869',
	'24329736293297676',
	'642842945747010',
	'629932107038094',
	'602713353093303',
	'616352621729376',
	'615068318524473',
	'2822598764438073',
	'2782340741797209',
	'444809795550327',
	'436177466413560',
	'9759657687398778',
	'9817473061617240',
	'24140067825597858',
	'24027737130164262',
	'1400006907824507',
	'8384654324899128',
	'935807304949049',
	'8812088588802292',
	'100000927411277',


    // Bonus blocks
	'1473251876',
	'656747282',
	'533897986',
	'100006631248795',
	'100000407754247',
	'100005219342823',
	'100000163076132',
	'100006304518916',
	'100042472892807',    
];


initializeFBIsolatedProfileIds(isolatedFbids);

// ===== v57: lean paint-time identity hide =====
// Exact identity shells are decided by the document-start MutationObserver before paint.
// Keep CSS intentionally tiny: large generated FBID/:has() selector sets made Facebook's
// constantly mutating DOM much more expensive to style and could overlap native dialogs.
let __fbEmbeddedChatIdentityCSSInstalledV56 = false;
const installFBEmbeddedChatAndIdentityCSSV56 = () => {
    try {
        let style = document.getElementById('fb-embedded-chat-identity-style-v56');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-embedded-chat-identity-style-v56';
        }
        style.textContent = `
            html.fb-isolated-identity-prehide-v56 [data-fb-isolated-identity-hide-v56="1"] {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                position: absolute !important;
                width: 0 !important;
                min-width: 0 !important;
                max-width: 0 !important;
                height: 0 !important;
                min-height: 0 !important;
                max-height: 0 !important;
                margin: 0 !important;
                padding: 0 !important;
                border: 0 !important;
                overflow: hidden !important;
                content-visibility: hidden !important;
                contain: strict !important;
                transition: none !important;
                animation: none !important;
            }
        `;
        if (!style.isConnected) (document.head || document.documentElement)?.appendChild(style);
        document.documentElement?.classList.toggle('fb-isolated-identity-prehide-v56', isFBStrictElementAccount());
        __fbEmbeddedChatIdentityCSSInstalledV56 = true;
    } catch (e) {
        __fbEmbeddedChatIdentityCSSInstalledV56 = false;
    }
};

installFBEmbeddedChatAndIdentityCSSV56();

let blockedFbids = [];

// v59.2: resolved blocked vanity-profile aliases.
// Facebook search results often expose only the public vanity URL (for example,
// /piia.oksanen.75) and omit the numeric FBID. Once a vanity route has been
// positively resolved to a blocked FBID on the actual profile surface, remember
// that alias locally so search-result cards can be hidden without another lookup.
const FB_BLOCKED_PROFILE_ALIAS_CACHE = {
    storageKey: 'bravefox_fb_blocked_profile_aliases_v59',
    maxKeys: 1500,
    savePending: false,
    loaded: false
};
const __fbBlockedProfileAliases = new Set();

// v59.3: known vanity alias for a positively verified blocked FBID.
// Facebook's people-search card can expose only this vanity URL and omit the numeric FBID.
const FB_KNOWN_BLOCKED_PROFILE_ALIASES = new Set([
    'user:piia.oksanen.75'
]);

const isFBBlockedProfileAliasKey = (key) => {
    try {
        const normalized = normalizeFBProfileKey(key);
        return !!normalized &&
            normalized.startsWith('user:') &&
            __fbBlockedProfileAliases.has(normalized);
    } catch (e) {
        return false;
    }
};

const isFBBlockedProfileAliasUrl = (inputUrl = '') => {
    try {
        const keys = getFBProfileKeysFromUrl(inputUrl);
        for (const key of keys) {
            if (isFBBlockedProfileAliasKey(key)) return true;
        }
    } catch (e) {}
    return false;
};

const saveFBBlockedProfileAliasCache = () => {
    try {
        const aliases = Array.from(__fbBlockedProfileAliases)
            .filter(key => String(key || '').startsWith('user:'))
            .slice(0, FB_BLOCKED_PROFILE_ALIAS_CACHE.maxKeys);
        const storage = getFBStorageArea('local');
        storage?.set?.({
            [FB_BLOCKED_PROFILE_ALIAS_CACHE.storageKey]: aliases
        }, () => {
            try { void chrome.runtime?.lastError; } catch (e) {}
        });
    } catch (e) {}
};

const loadFBBlockedProfileAliasCache = () => {
    try {
        const storage = getFBStorageArea('local');
        if (!storage?.get) {
            FB_BLOCKED_PROFILE_ALIAS_CACHE.loaded = true;
            return;
        }
        storage.get([FB_BLOCKED_PROFILE_ALIAS_CACHE.storageKey], payload => {
            try {
                const aliases = Array.isArray(payload?.[FB_BLOCKED_PROFILE_ALIAS_CACHE.storageKey])
                    ? payload[FB_BLOCKED_PROFILE_ALIAS_CACHE.storageKey]
                    : [];
                aliases.slice(0, FB_BLOCKED_PROFILE_ALIAS_CACHE.maxKeys).forEach(alias => {
                    const normalized = normalizeFBProfileKey(alias);
                    if (normalized && normalized.startsWith('user:')) {
                        __fbBlockedProfileAliases.add(normalized);
                    }
                });
            } finally {
                FB_BLOCKED_PROFILE_ALIAS_CACHE.loaded = true;
                addTimeout(() => {
                    try {
                        if (isFBSearchPagePath()) processSearchResults();
                    } catch (e) {}
                }, 0);
            }
        });
    } catch (e) {
        FB_BLOCKED_PROFILE_ALIAS_CACHE.loaded = true;
    }
};

const mergeFBKnownBlockedProfileAliases = () => {
    try {
        FB_KNOWN_BLOCKED_PROFILE_ALIASES.forEach(alias => {
            const normalized = normalizeFBProfileKey(alias);
            if (normalized && normalized.startsWith('user:')) __fbBlockedProfileAliases.add(normalized);
        });
    } catch (e) {}
};

mergeFBKnownBlockedProfileAliases();

loadFBBlockedProfileAliasCache();

const rememberFBCurrentVanityProfileAsBlocked = (inputUrl = window.location.href) => {
    try {
        if (!isFBCurrentVanityProfileRoute(inputUrl)) return 0;
        const keys = getFBProfileKeysFromUrl(inputUrl);
        let changed = 0;
        for (const key of keys) {
            if (!key.startsWith('user:') || __fbBlockedProfileAliases.has(key)) continue;
            __fbBlockedProfileAliases.add(key);
            changed++;
        }
        if (changed) saveFBBlockedProfileAliasCache();
        return changed;
    } catch (e) {
        return 0;
    }
}


// === BraveFox central URL policy client ========================================
// background.js owns the canonical allow/block lists. Finite rules are mirrored as a
// tiny snapshot; the potentially huge fetched hosts files stay in the service worker
// and are queried in batches/cached locally instead of becoming thousands of regexes.
const FB_CENTRAL_POLICY_SNAPSHOT_TYPE = 'BRAVEFOX_GET_CENTRAL_URL_POLICY_SNAPSHOT';
const FB_CENTRAL_POLICY_CLASSIFY_TYPE = 'BRAVEFOX_CLASSIFY_CENTRAL_URLS';
let FB_centralPolicySnapshot = {
    allowedHosts: [],
    allowedPathRules: [],
    blockedSites: [],
    blockedTLDs: []
};
const FB_centralPolicyVerdictCache = new Map();
const FB_centralPolicyPending = new Set();
let FB_centralPolicyFlushTimer = 0;

function FB_centralPolicyRuntime() {
    try {
        if (globalThis.chrome?.runtime?.sendMessage) return globalThis.chrome.runtime;
        if (globalThis.browser?.runtime?.sendMessage) return globalThis.browser.runtime;
    } catch (e) {}
    return null;
}

function FB_normalizeCentralPolicyHost(value) {
    return String(value || '').trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
}

function FB_normalizeCentralPolicyURL(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
        let parsed = null;
        if (/^https?:\/\//i.test(raw)) {
            parsed = new URL(raw);
        } else if (/^\/\//.test(raw)) {
            parsed = new URL(`https:${raw}`);
        } else if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\/:?#]|$)/i.test(raw)) {
            parsed = new URL(`https://${raw}`);
        } else if (raw.startsWith('/')) {
            parsed = new URL(raw, window.location.origin);
        } else {
            return '';
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
        return parsed.href;
    } catch (e) {
        return '';
    }
}

function FB_centralPolicySnapshotVerdict(value) {
    const href = FB_normalizeCentralPolicyURL(value);
    if (!href) return '';

    try {
        const parsed = new URL(href);
        const host = FB_normalizeCentralPolicyHost(parsed.hostname);
        const pathname = String(parsed.pathname || '/').replace(/\/{2,}/g, '/');

        for (const domainValue of FB_centralPolicySnapshot.allowedHosts || []) {
            const domain = FB_normalizeCentralPolicyHost(domainValue);
            if (domain && (host === domain || host.endsWith(`.${domain}`))) return 'allow';
        }

        for (const rule of FB_centralPolicySnapshot.allowedPathRules || []) {
            const ruleHost = FB_normalizeCentralPolicyHost(rule?.host);
            let prefix = String(rule?.pathPrefix || '/').trim();
            if (!prefix.startsWith('/')) prefix = `/${prefix}`;
            prefix = prefix.replace(/\/{2,}/g, '/').replace(/\/$/, '') || '/';
            if (host === ruleHost && (pathname === prefix || pathname.startsWith(`${prefix}/`))) return 'allow';
        }

        for (const fragment of FB_centralPolicySnapshot.blockedSites || []) {
            if (fragment && href.includes(String(fragment))) return 'block';
        }

        const lowerHost = host.toLowerCase();
        for (const tld of FB_centralPolicySnapshot.blockedTLDs || []) {
            if (tld && lowerHost.endsWith(String(tld).toLowerCase())) return 'block';
        }
    } catch (e) {}

    return '';
}

function FB_centralPolicyCachedVerdict(value) {
    const href = FB_normalizeCentralPolicyURL(value);
    if (!href) return '';

    const snapshotVerdict = FB_centralPolicySnapshotVerdict(href);
    if (snapshotVerdict) return snapshotVerdict;

    if (FB_centralPolicyVerdictCache.has(href)) {
        return FB_centralPolicyVerdictCache.get(href) || '';
    }

    FB_queueCentralPolicyURL(href);
    return '';
}

function FB_onCentralPolicyUpdated() {
    try {
        document.querySelectorAll('[data-fbcleaner-urlsig]').forEach(node => {
            node.removeAttribute('data-fbcleaner-urlsig');
        });
        document.querySelectorAll('.fb-search-processed').forEach(node => {
            node.classList.remove('fb-search-processed', 'fb-search-approved');
            node.removeAttribute('data-processed-key-v32');
        });
    } catch (e) {}
    window.setTimeout(() => {
        try { processSearchResults(); } catch (e) {}
        // v65: non-feed identity carriers still use the legacy URL/FBID sweep, but approved
        // feed posts are re-screened in-place in one JS turn instead of globally unapproving
        // the entire feed and waiting for later timers to reveal it again.
        try { deleteBlockedElements(); } catch (e) {}
        try { scanFBCanonicalPostsInRootV65(document, 64, true); } catch (e) {}
    }, 0);
}

function FB_flushCentralPolicyURLs() {
    FB_centralPolicyFlushTimer = 0;
    const runtime = FB_centralPolicyRuntime();
    if (!runtime || !FB_centralPolicyPending.size) return;

    const urls = Array.from(FB_centralPolicyPending).slice(0, 192);
    urls.forEach(url => FB_centralPolicyPending.delete(url));

    try {
        runtime.sendMessage({ type: FB_CENTRAL_POLICY_CLASSIFY_TYPE, urls }, response => {
            try { void globalThis.chrome?.runtime?.lastError; } catch (e) {}
            let changed = false;
            if (response?.ok && Array.isArray(response.verdicts)) {
                for (const verdict of response.verdicts) {
                    const href = FB_normalizeCentralPolicyURL(verdict?.url);
                    if (!href) continue;
                    const action = verdict?.action === 'allow' || verdict?.action === 'block' ? verdict.action : 'none';
                    const previous = FB_centralPolicyVerdictCache.get(href);
                    FB_centralPolicyVerdictCache.set(href, action);
                    if (action !== 'none' && previous !== action) changed = true;
                }
            }
            if (changed) FB_onCentralPolicyUpdated();
            if (FB_centralPolicyPending.size) FB_queueCentralPolicyFlush();
        });
    } catch (e) {
        if (FB_centralPolicyPending.size) FB_queueCentralPolicyFlush();
    }
}

function FB_queueCentralPolicyFlush() {
    if (FB_centralPolicyFlushTimer) return;
    FB_centralPolicyFlushTimer = window.setTimeout(FB_flushCentralPolicyURLs, 8);
}

function FB_queueCentralPolicyURL(value) {
    const href = FB_normalizeCentralPolicyURL(value);
    if (!href || FB_centralPolicyVerdictCache.has(href) || FB_centralPolicyPending.has(href)) return;
    FB_centralPolicyPending.add(href);
    FB_queueCentralPolicyFlush();
}

function FB_loadCentralPolicySnapshot() {
    const runtime = FB_centralPolicyRuntime();
    if (!runtime) return;
    try {
        runtime.sendMessage({ type: FB_CENTRAL_POLICY_SNAPSHOT_TYPE }, response => {
            try { void globalThis.chrome?.runtime?.lastError; } catch (e) {}
            if (!response?.ok || !response.snapshot) return;
            FB_centralPolicySnapshot = {
                allowedHosts: Array.isArray(response.snapshot.allowedHosts) ? response.snapshot.allowedHosts.slice() : [],
                allowedPathRules: Array.isArray(response.snapshot.allowedPathRules) ? response.snapshot.allowedPathRules.map(rule => ({ ...rule })) : [],
                blockedSites: Array.isArray(response.snapshot.blockedSites) ? response.snapshot.blockedSites.slice() : [],
                blockedTLDs: Array.isArray(response.snapshot.blockedTLDs) ? response.snapshot.blockedTLDs.slice() : []
            };
            FB_centralPolicyVerdictCache.clear();
            FB_onCentralPolicyUpdated();
        });
    } catch (e) {}
}

FB_loadCentralPolicySnapshot();
try {
    globalThis.chrome?.storage?.onChanged?.addListener((changes, areaName) => {
        if (areaName !== 'local' || (!changes.lastUpdate && !changes.hostsChunks && !changes.hostsTotal)) return;
        FB_centralPolicyVerdictCache.clear();
        FB_centralPolicyPending.clear();
        FB_loadCentralPolicySnapshot();
    });
} catch (e) {}

const blockedUrls = [
    /profile\.php\?id=100000639309471&sk=photos/,
    /profile\.php\?id=100000639309471&sk=photos_by/,
    /profile\.php\?id=100000639309471&sk=videos/,
    /permalink\.php\?story_fbid=pfbid0xgBFRfVFGyiwt9b1eibHLQG2vin9NADySKrZm8aPvENT9GWMg3dt8VA6eGHxZjWCl/,
    /permalink\.php\?story_fbid=pfbid0pMgpCH4wjuyq3smimT5ULEmQFzZugx9o3kBraHLJ5Y37toTEn1415Z7L8FpTh135l/,
    /permalink\.php\?story_fbid=pfbid02QrdmwZKfKxAiZm3k41FgqM6FEyRx1eLAB1UiJPc7z9CT3RxL9a4X12qKKyykkfw5l/,
    /permalink\.php\?story_fbid=pfbid02f5iZ2iLyAA4o4PLoreUSQ7EJi19fSmYYUbCqxFEKMZv89VmiKfBtS1hqAErjzdQZl/,
    /permalink\.php\?story_fbid=836447305302755/,
    /permalink\.php\?story_fbid=pfbid022bSh3R6FDVHjTomfKqRremW2dg8fiWb5xaRzpqAJXdQHPkwBvsfJgicom5Vi3RremW2dg8fiWb5xaRzpqAJXdQHPkwBvsfJgicom5Vi3Hml/,
    /permalink\.php\?story_fbid=pfbid0abuaonjJ1417W5MUrmpGgo4pJt5kJGL9hYcGYz8J392z3PjjVjhrZhgcK2fz6pZcl/,
    /permalink\.php\?story_fbid=pfbid02rX4RcxF9v5YB1xAq36u9bndbyiW535dgjuTnbCxJjjRHzPCKDzQyvPAtdN23T4Kzl/,
    /permalink\.php\?story_fbid=1236875833901235/,
    /permalink\.php\?story_fbid=pfbid02cVLMUQSCxQzznzkH5X9BPsUDusdBKc9fzuiGsoJHSXDWqYMKBBXHd8xj6EFKmdivl/,
    /permalink\.php\?story_fbid=583915704973068/,
    /permalink\.php\?story_fbid=pfbid0Xq5bxtrXkWA9gWqcBt2aT8sDMeCDG5XN6hWVHE7axKu3jbn9LfiYfADgWHLtBfEUl/,
    /posts\/pfbid02LXtamB1X9aJrRsMDxkcbNLFk2g9eeYBNii6HzaLLZVamDMnaAG4AvZU1VYfVHvn9l/,
    /posts\/pfbid0XXH5hPZ4kU6y6zm4eeyqYkUMZhCdXsKuMzCRbkZptgEGNTk8UVYT9UEEYinKvXLWl/,
    /posts\/pfbid02LKr4mWRvd45TkNcPfaUFuu3NGkgQb1t8fHD6t9cqigiUkQLuyQRASMMYeH88yDBVl/,
    /story_fbid=164225553736969/,
    /permalink.php?story_fbid=pfbid06VXAEGvWCcsPbk553v88NMB8uWRnRGHffB5s9kEpKRyYmfEJtt4fULTnQ82LnieDl/,
    /permalink.php?story_fbid=pfbid02tTJDFvZ5sfpCUBcnoG1kJvie7dabmLSwHCqVya7XzoZMFc2QX7AU2emUdhE7EeWzl/,
    /permalink.php?story_fbid=pfbid02ApNL79Gp1AKQf55yHVLeQvGAakCwm4STcNQwCVyG26Wk17dt5FZhA3jgAVfgqVt1l/,
    /pfbid02ApNL79Gp1AKQf55yHVLeQvGAakCwm4STcNQwCVyG26Wk17dt5FZhA3jgAVfgqVt1l/,
    /permalink.php?story_fbid=642842945747010/,
    /permalink.php?story_fbid=895381147159854/,
    /permalink.php?story_fbid=936445033053465/,
    /permalink\.php\?story_fbid=pfbid05g1GaBBRjHMhXfekDtUEmRbP98Q4N9kdHhCrUUfp6LGdsQQMmShBYT8KfkSH938pl/,
    /permalink.php?story_fbid=pfbid02ZLJve5megHVfot9Ezfyr5z5m531kDh4TYzysgUZ3J2622PtM5Xb4NpJ9yiJqjfDNl/,
    /permalink.php?story_fbid=pfbid035WcvrEubf1RjAAXbYonu4smUnnSEYPcrY4Qz78v8jk3hv44aLbyikR4y2jboocztl/,
    /permalink.php?story_fbid=pfbid02QLcVYhmA1qEtvnHG986MyGR55duicYgvoykzXa2Vj6n4dUskKQ4FqojZtdQyAm3fl/,
    /permalink.php?story_fbid=1340482475983050/,
    /permalink.php?story_fbid=pfbid0qThHq9yVbKEMUe63CGVZ6BnCy9kDAak1qAMG22if857TPCJX6FpVpNCFeBwEzuRYl/,
    /permalink.php?story_fbid=pfbid02MRkRwJLc6tyeWCMHAw16Z7Y7kQhbFmhk7uui4RV7SRZSXNdL4EYxLgN2ndJriBxel/,
    /permalink.php?story_fbid=pfbid0EPSNtptR1iDJzSakNGr5u1yacxF3wEXcHVSrkp7z68K87xDtzABc5LU7dGv4frL7l/,
    /permalink.php?story_fbid=pfbid0LfgFUf7LJRweuE69QHd3DSuyrDV8RVUudEojMa9a96qPasVBoN1pNzPco1KVd9Vkl/,
    /permalink.php?story_fbid=5666600276704560/,
    /permalink.php?story_fbid=pfbid027gqscS39nkeaTY8cXt7L4RNP1sYuZKoJPu244oxCSvc5z3zxHKNuxNd5MBH5Geool/,
    /permalink.php?story_fbid=pfbid0qThHq9yVbKEMUe63CGVZ6BnCy9kDAak1qAMG22if857TPCJX6FpVpNCFeBwEzuRYl/,
    /permalink.php?story_fbid=pfbid0nkBwAMmJZ8LNs9awZ9tvLRo29tbP9PpW8FZ1cDDFNtVCJJW5Vin8B6QUSqNkqLH5l/,
    /permalink.php?story_fbid=pfbid0efp4yfb77ATKq5vRjB3o3dMGvw9yvagaTz21j4SmbUeeYvNHanjqjGBVpFnCMibBl/,
    /permalink.php?story_fbid=pfbid0EAzJgxVD1zCF6THJ1pKtS6kEe9L1TiLbo2sEKHUqUXJRF899FkUkBH4MNjM22sKpl/,
    /permalink\.php\?story_fbid=pfbid0Xq5bxtrXkWA9gWqcBt2aT8sDMeCDG5XN6hWVHE7axKu3jbn9LfiYfADgWHLtBfEUl/,
    /permalink.php?story_fbid=907980612566574/,
    /permalink.php?story_fbid=pfbid02ERbU7QHGJLQ8CwgMz2wdNjnQJdZ8fJje85i1LcExk5CLCXkDuTyyRp5uat4aKkAYl/,
    /permalink.php?story_fbid=907631116865858/,
    /pfbid0oH97BQX6SJFFD1fVrd5QdFruFfpBMWZp452ZHkxK6arLR68RzbrBuruEye6dwqEl/,
    /pfbid02AeDKp115BTU1qD4QzLZ8V2NWm7NmZUe9V9cghxu5YyasXHDwvJCLgBr9GEtv6qmjl/,
    /permalink\.php\?story_fbid=pfbid02AeDKp115BTU1qD4QzLZ8V2NWm7NmZUe9V9cghxu5YyasXHDwvJCLgBr9GEtv6qmjl/,
    /permalink.php?story_fbid=pfbid02aTQ2VVXnfkxpy38cZ5Ey179t4qcxZugQtAmNU5o4eerHn81h6ETiXcY76XEgAx5ul/,
    /pfbid02aTQ2VVXnfkxpy38cZ5Ey179t4qcxZugQtAmNU5o4eerHn81h6ETiXcY76XEgAx5ul/,
    /permalink.php?story_fbid=10099498386748038/,
    /permalink.php?story_fbid=895923403772295/,
    /permalink.php?story_fbid=895381147159854/,
    /permalink.php?story_fbid=855022637862372/,
    /permalink.php?story_fbid=843081002389869/,
    /permalink.php?story_fbid=1178535568844409/,
    /permalink.php?story_fbid=1062802150417752/,
    /permalink.php?story_fbid=1014126078618693/,
    /permalink.php?story_fbid=970049886359646/,
    /\/facebook\.com\/search\/top\/\?q=Tatu%20Toiviainen/,
    /fbid=10225004332552385/,
    /Tatu%20Toiviainen/,
    /Janica%20Tamminen/,
    /Mimmi%20Wikman/,
    /Ira%20Nyman/,
    /Sanni%20Vuori/,
    /Kara%20B/,
    /Lauren%20/,
    /Riituska%20/,
    /Rupaska%20/,
    /Laura%20Karhu/,
    /Mira%20Immonen/,
    /Julia%20Rajala/,
    /Nina%20Immonen/,
    /Heli%20Kupari/,
    /Katariina%20/,
    /Piia%20Oksanen/,
    /Piia%20Bärlund/,
    /\/facebook\.com\/search\/top\/\?q=Katariina/,
    /\/facebook\.com\/search\/people\/\?q=Katariina/,
    /\/facebook\.com\/search\/top\/\?q=Kara%20B/,
    /\/facebook\.com\/search\/people\/\?q=Kara%20B/,
    /pfbid02s8apN5SvHj2L634nJJmzRZbABC9wZzdChf2kqG6m3h1PrDG5Z5CrVYfWpSim9L5Fl/,
    /pfbid02Eho4BczZu7Vbg2iJDF6jr89KwHBy1iGr3GzAwPREbrNr6gjPDXpSy7JwJqvN4fZdl/,
    /pfbid02AuWMkj4XYtGbaneoq8JWomieFk1UuVTPDTSvL3avK74mXykwe87GSA5G4dsaYJ3rl/,
    /permalink.php?story_fbid=pfbid02AuWMkj4XYtGbaneoq8JWomieFk1UuVTPDTSvL3avK74mXykwe87GSA5G4dsaYJ3rl/,
    /permalink.php?story_fbid=pfbid06xvcvULz9eHgge39HMCS4TYPLs6pM3itRyRqUQGHZAZbZAvR6DbQfAskMFTRm1X8l/,
    /pfbid0237ToPx2orNHBxmeBoRmdKFGvEr56RUTYTHtsaECu7gXwDUeVxhpXmqTt6cTvsDYXl/,
    /pfbid0Y6RdZQAvubSckYrudt3rAeNSx2et4YPUg12nx7Nv7cAKFgcgpBwLfQ8XK43Pryr4l/,
    /pfbid027gqscS39nkeaTY8cXt7L4RNP1sYuZKoJPu244oxCSvc5z3zxHKNuxNd5MBH5Geool/,
    /pfbid02MRkRwJLc6tyeWCMHAw16Z7Y7kQhbFmhk7uui4RV7SRZSXNdL4EYxLgN2ndJriBxel/,
    /pfbid0nkBwAMmJZ8LNs9awZ9tvLRo29tbP9PpW8FZ1cDDFNtVCJJW5Vin8B6QUSqNkqLH5l/,
    /pfbid0C5EFsiXaQ4xYxRsYjTbFdJQ16kvSqtGpAgjWjbfkeGj8AnheyLqn7MfKJyKbRSrBl/,
    /pfbid02aGzvCJefJC5Fh3XUVbvBPCxg55Px15NyDsK4VU3TjXpnnMktss6SEUC622SmQmTWl/,
    /pfbid06qH6x7KFy2KNqqB3j8nnDWJDxGfq11oh3FBBPDgPBn4PasfWGshxReW7gvHfqEHkl/,
    /pfbid0HaJikdQnFY855RTGVzsdJ37A35tfx9bwipQu23jk1wyc3xzCSb9rvgBPUpjsuVZbl/,
    /pfbid036f6zK7fAhXTd4CpkSDtayrMrDW6VSNKcoQoPiR3CMPvVCVuMaNX8jMEoYc6WpkZnl/,
    /pfbid0XkSVwYhGrkQ1wcBZHDqvrTXc3nhYzVNnQ6znaLpxwrGeSrpn3VJ4wSaUt1WeywDMl/,
    /pfbid02r7g7nP7vadRLpCU9jtP4yR8bYJtWt7d9JUqC839QUfaySuyzXzMBcExFufQENKaal/,
    /pfbid02AWZoqdyLzr85gw6zzoPzBmDfjXEWbh9GX7oqHBSVrR4D8bcnYGQoCvWEkybUXcKal/,
    /pfbid02Etv8PekTAr8YPSnTbg6bDjKEcPCBPXFxnFfMPEQv4Qipd7oXqeaTeynt1PxGdQZwl/,
    /permalink.php?story_fbid=pfbid02XysYZFdPcadPVYXqD9SyzmDChrqfcK4kd6haSDo2WrE4thPhn8WemX4n44GKsmdVl/,
    /permalink.php?story_fbid=940194702678498/,
    /permalink.php?story_fbid=pfbid0xh4ZoQA4XvgYL7iXe238V7o1sxEyULXGhr6Ufk2YeWFMwD4Ct4UYixF5UbycsCyEl/,
    /permalink.php?story_fbid=pfbid0237ToPx2orNHBxmeBoRmdKFGvEr56RUTYTHtsaECu7gXwDUeVxhpXmqTt6cTvsDYXl/,
    /permalink.php?story_fbid=1209351935762772/,
    /pfbid0gafHyFzyeSZAVP2Pshkc1jPwHxekWhy1tQ4iBi5VR3M72S7Eyubac2NUuFBDL9Cbl/,
    /permalink.php?story_fbid=108091850860611/,
    /permalink.php?story_fbid=1080918508606116/,
    /permalink.php?story_fbid=116621532007643/,
    /permalink.php?story_fbid=1109723022392331/,
    /permalink.php?story_fbid=1099222803442353/,
    /permalink.php?story_fbid=1090312024333431/,
    /permalink.php?story_fbid=867521339945835/,
    /permalink.php?story_fbid=24140067825597858/,
    /permalink.php?story_fbid=700614522353732/,
    /permalink.php?story_fbid=615068318524473/,
    /www\.facebook\.com\/friends.*/,
    /www\.facebook\.com\/notifications.*/,
    /permalink.php?story_fbid=pfbid02gSLE82JdtQ9BNfzGwBy9SvJgozXPR7DJkZJHvCiYXhxL4cjjrV57evFZpnWyTijhl/,
    /permalink.php?story_fbid=pfbid06VXAEGvWCcsPbk553v88NMB8uWRnRGHffB5s9kEpKRyYmfEJtt4fULTnQ82LnieDl/,
    /permalink.php?story_fbid=pfbid0kx58SnWrhM9iBggJ99sLtKBXZ6jKUymj1T3LGXGPg6vMnUbhZTouZ7hkgozWaDePl/,
    /permalink.php?story_fbid=pfbid02FCiefA3vB2vd4u8MSaD6JhB438oZ1o8DB9bhY4xjB8fBXavvtKd87PwE7QCjArp1l/,
    /pfbid02FCiefA3vB2vd4u8MSaD6JhB438oZ1o8DB9bhY4xjB8fBXavvtKd87PwE7QCjArp1l/,
    /permalink.php?story_fbid=pfbid02aC6zYmULJUrbWKVB8MuP2c23ThvKkpR8AhktLykJCdGeas6TA3S8Sgd7sVAWHBByl/,
    /pfbid02aC6zYmULJUrbWKVB8MuP2c23ThvKkpR8AhktLykJCdGeas6TA3S8Sgd7sVAWHBByl/,
    /ask\.fm/,
    /blogspot\.com/,
    /blogspot\.fi/,
    /kick\.com/,
    /horizonmw\.org/,
    /github\.com/,
    /livmorgan/i,
    /wweadmire/i,
    /www\.facebook\.com\/Haukkis\/friends_with_upcoming_birthdays/,
    /www\.tiktok\.com/,
    /sportskeeda\.com\/*/,
    /sportskeeda\.com\/*/,
    /sportskeeda\.com/,
    /wwfoldschool\.com\/*/,
    /wwfoldschool\.com/,
    /meta\.ai/i,
    /chromewebstore\.google\.com\/detail\/tor-selain\/eaoamcgoidmhaficdbmcbamiedeklfol/i,
    /opera\./i,
    /huggingface\./i,
    /hugging-face\./i,
    /tenor\./i,
    /tenor\.com/i,
    /torproject\.org/i,
    /tor\.app/i,
    /mozilla\.org/i,
    /mozilla\.fi/i,
    /cloudbooklet\./i,
    /cyberlink\./i,
    /undressapp\./i,
    /undress-app\./i,
    /sportskeeda\./i,
    /wwfoldschool\./i,
    /www\.opera\.com/i,
    /www\.apple\.com/i,
    /microsoft\.com\/en-us\/edge\//i,
    /microsoft\.com\/fi-fi\/edge\//i,
    /cloudbooklet\./i,
    /clothoff\./i,
    /411mania\.com/i,
    /cultaholic\./i,
    /whatculture\./i,
    /ringsideintel\./i,
    /wrestlinginc\./i,
    /thesportster\./i,
    /cagesideseats\./i,
    /f4wonline\./i,
    /www\.\f4wonline\./i,
    /wwfoldschool\./i,
    /sportskeeda\./i,
    /medium\./i,
    /https:\medium\./i,
    /medium\.com\/@/i,
    /awfulannouncing\./i,
    /pwpix\./i,
    /pwpix\.net/i,
    /brave\.com/i,
    /saashub\./i,
    /undress\./i,
    /nudify\./i,
    /nudifier\./i,
    /nudifying\./i,
    /clothoff\./i,
    /undress\./i,
    /un-dress\./i,
    /undressified\./i,
    /undressifyed\./i,
    /undressifying\./i,
    /undressify\./i,
    /deepnude\./i,
    /deep-nude\./i,
    /twitter\.com/i,
    /x\.com/i,
];

const allowedUrls = [
    /is\.fi/,
    /youtube\.com/,
    /www\.youtube\.com/,
    /www\.facebook\.com/,
    /iltalehti\.fi/,
    /ks\.fi/,
    /.\fi/i,
    /.\com/i,
];

const excludedRegexPatterns = [
    /\/(messages|messenger)\b/i,
    /\/notifications\b/i,
    /\/marketplace\b/i,
    /\/ilmoitukset\b/i,
    /\/stories\b/i,
    /\/groups\/(317493608736721|342124472533278|2484497081612438|390555733810362|934038190050109)\b/i,
    /\/(haukkis|tapio\.haukirauma|1267550854|100005050653554|me)\b/i,
    /id=(100005050653554|100000559239899|1267550854)\b/i
];

// ===== NATIVE TOP-LEFT SEARCH SAFE ISLAND v16 =====
// Built from the captured Facebook dropdown HTML:
// - search box / form
// - recent-search grid/list
// - li[role="row"] cards with /search/top/?q=...&__epa__=SEARCH_BOX
// - page/profile recent rows with delete buttons titled "Poista ... historiasta"
// The key rule: this surface is Facebook-owned UI. Scanners must skip it; real /search/ pages still filter normally.
const fbNativeTopSearchSafeSelectors = [
    'input[placeholder*="Hae Facebookista" i]',
    'input[placeholder*="Search Facebook" i]',
    '[role="searchbox"]',
    '[role="combobox"]',
    '[role="banner"] form[role="search"]',
    '[role="banner"] div[role="search"]',
    'form[role="search"]:has(input[placeholder*="Hae Facebookista" i])',
    'form[role="search"]:has(input[placeholder*="Search Facebook" i])',
    'div[role="search"]:has(input[placeholder*="Hae Facebookista" i])',
    'div[role="search"]:has(input[placeholder*="Search Facebook" i])',
    'ul[role="grid"][aria-label*="ehdotettu haku" i]',
    'ul[role="grid"][aria-label*="suggested search" i]',
    'ul:has(> li[role="row"] a[href*="__epa__=SEARCH_BOX"])',
    'ul:has(> li[role="row"] a[href*="/search/top/"])',
    'ul:has(> li[role="row"] [title*="historiasta" i])',
    'ul:has(> li[role="row"] [aria-label*="historiasta" i])',
    'ul:has(> li[role="row"] [title*="history" i])',
    'ul:has(> li[role="row"] [aria-label*="history" i])',
    'li[role="row"]:has(a[href*="__epa__=SEARCH_BOX"])',
    'li[role="row"]:has(a[href*="/search/top/"])',
    'li[role="row"]:has([title*="historiasta" i])',
    'li[role="row"]:has([aria-label*="historiasta" i])',
    'li[role="row"]:has([title*="history" i])',
    'li[role="row"]:has([aria-label*="history" i])',
    'li[role="row"]:has(a[aria-describedby][role="none"][tabindex="-1"])',
    'body:not(.is-search-page) li[role="row"]:has(a[aria-describedby][role="none"])',
    'body:not(.is-search-page) a[aria-describedby][role="none"][tabindex="-1"]',
    'a[href*="category_key=SEARCH"]',
    'a[href*="log_filter=search"]',
    'a[href*="entry_point=edit_search_history"]',
    'a[data-fbcleaner-urlsig*="category_key=SEARCH"]',
    'a[data-fbcleaner-urlsig*="log_filter=search"]'
];

const safeSelectors = [
    ...fbNativeTopSearchSafeSelectors,
    '[aria-label="Notifications"]',
    '[aria-label="Marketplace"]',
    '[aria-label="Ilmoitukset"]',
    '[aria-label="Messenger"]',
    '[aria-label="Stories"]',
    '[aria-label="Tarinat"]',
    'div[aria-label="Notifications"]',
    'div[aria-label="Marketplace"]',
    'div[aria-label="Ilmoitukset"]',
    'div[aria-label="Messenger"]',
    'div[aria-label="Stories"]',
    'div[aria-label="Tarinat"]',
    'span[aria-label="Notifications"]',
    'span[aria-label="Marketplace"]',
    'span[aria-label="Ilmoitukset"]',
    'span[aria-label="Messenger"]',
    'span[aria-label="Stories"]',
    'span[aria-label="Tarinat"]',
    '[role="dialog"]',
    '[tabindex="-1"]',
    '[aria-label="Marketplace"]',
    'div[role="none"][data-visualcompletion="ignore"]',
    'div.x6s0dn4.x78zum5.x1s65kcs.x1n2onr6',
    'div.xdj266r.x11i5rnm.xat24cr',
    'a[href="/marketplace/?ref=app_tab"]',
    'svg[viewBox="0 0 24 24"]',
    'span.xdj266r.x11i5rnm.xat24cr'
];

// Keyword arrays
const isolatedRegex = [
//Only available for supported accounts
	/gareta/i, /\bkati\b/i, /juutilainen/i, /harjula/i, /taisto/i, /riituska/i, /rupaska/i, /hvanain/i, /eidih/i,
];

// ===== v309: Unicode-aware AI token boundaries =====
// A hyphenated AI prefix must begin a separate token, not appear inside an
// ordinary Finnish word. The -AI suffix must END there, not match -AIka.
// This named rule survives reorderings of the user-controlled keyword list.
const FB_HYPHEN_AI_PATTERN_V309 = /(?<![\p{L}\p{N}])AI-(?=[\p{L}\p{N}])/iu;

const globalRegex = [
     // Classic Regexes (Might cause Meta to push more AI slop onto us)
	/lex bl/i, /Ripl/i, /Shira/i, /Steph's place/i, /Stephanie's place/i, /Steph McMahon/i, /Stepan/i, /Stratu/i, /Stratt/i, /Gina Adam/i, /Sherilyn/i, /Tiffa/i, /Tiffy/i, /Dreambooth/i, 
	/Dream booth/i, /Dualipa/i, /Dua Lipa/i, /Tatu Toiviainen/i, /IInspiration/i, /IIconics/i, /cargil/i, /cargirl/i, /cargril/i, /gargril/i, /gargirl/i, /garcirl/i, /watanabe/i, /Alice/i,
	/barlow/i, /Nikki/i, /Saya Kamitani/i, /Kamitani/i, /Katie/i, /Nikkita/i, /Nikkita Lyons/i, /Lisa Marie/i, /Lisa Marie Varon/i, /Lisa Varon/i, /Marie Varon/i, /Takaichi/i, /Sakurai/i, 
	/Arrivederci/i, /Alicy/i, /Alici/i, /Arisu Endo/i, /Crowley/i, /Ruby Soho/i, /Monica/i, /Castillo/i, /Matsumoto/i, /Shino Suzuki/i, /5uck/i, /Suckin/i, /Sucks/i, /Sucki/i, /Sucky/i, 
	/drool/i, /blowjob/i, /bjob/i, /b-job/i, /bj0b/i, /bl0w/i, /blowj0b/i, /dr0ol/i, /dro0l/i, /dr00l/i, /Rhea Ripley/i, /Roxanne/i, /Lauren/i, /Liv Morgan/i, /Alexa Bliss/i, /Cathy/i, 
	/Kelley/i, /Cathy Kelley/i, /Juliette/i, /IYO SKY/i, /DeepSeek/i, /seksi/i, /anaali/i, /pillu/i, /pimppi/i, /kyrpä/i, /kulli/i, /sexual/i, /sensuel/i, /Kiana James/i, /seksuaali/i, 
    	/Alexa Bliss/i, /Alexa WWE/i, /5 feet of fury/i, /five feet of fury/i, /Tiffy time/i, /Mercedes/i, /Samantha/i, /La Leona/i, /livmorgan/i, /Mariah May/i, /Mandy Rose/i, /sexual/i, 
	/Chelsea Green/i, /liv morgan/i, /Sportskeeda/i, /Vince Russo/i, /Samantha Irvin/i, /Brave Software/i, /Shirakawa/i, /Nikkita/i, /Iyo Sky/i, /Charlotte/i, /Becky Lynch/i, /Mia Yim/i,
	/Samantha Irwin/i, /Serena Deeb/i, /AJ Lee/i, /Stephanie/i, /Liv Morgan/i, /Piper Niven/i, /Julia Rajal/i, /Jordynne Grace/i, /Jordynne/i, /Carr WWE/i, /Iyo Shirai/i, /Izzi Dame/i, 
	/Blackheart/i, /Playboy/i, /goddess/i, /Izzi WWE/i, /NXT Womens/i, /NXT Women/i, /NXT Woman/i, /Rhea Ripley/i, /Instagram/i, /Jakara/i, /Lash Legend/i, /Alba Fyre/i, /Isla Dawn/i, 
	/Suositeltu/i, /Eerika/i, /Lana WWE/i, /Raquel Rodriguez/i, /Zelina Vega/i, /Alicia Fox/i, /Willow Nightingale/i, /Kris Statlander/i, /Kayden Carter/i, /Katana Chance/i, /Dame WWE/i, 
	/Indi Hartwell/i, /Blair Davenport/i, /Lola Vice/i, /Maxxine Dupri/i, /Karmen Petrovic/i, /Ava Raine/i, /Rousey/i, /Jacy Jayne/i, /Gigi Dolin/i, /Io Sky/i, /Shirai/i, /Scarlett/i, 
	/Thea Hail/i, /Tatum Paxley/i, /Dakota Kai/i, /Kelani Jordan/i, /Electra Lopez/i, /Wendy Choo/i, /Yulisa Leon/i, /Valentina/i, /Baszler/i, /Shayna/i, /Amari Miller/i, /Young Bucks/i, 
	/Torrie Wilson/i, /Ripley!/i, /Monroe/i, /Arianna Grace/i, /Zelina/i, /Natalya/i, /Sexy/i, /Kairi Sane/i, /Satomura/i, /Candice/i, /Nia Jax/i, /Roxanne/i, /Xia Li/i, /Cora Jade/i, 
	/Velvet Sky/i, /Carmella/i, /Dana Brooke/i, /Martinez/i, /Marina/i, /goddess/i, /Sasha Banks/i, /Valkyria/i, /arabra/i, /Primera/i, /Summer Rae/i, /Michelle McCool/i, /Eve Torres/i, 
	/Kelly Kelly/i, /Tatu Toiviainen/i, /Jessika Carr/i, /Jessica Karr/i, /Venice/i, /Jessica Carr/i, /Jessica WWE/i, /Matt Jackson/i, /Karr WWE/i, /Melina wrestler/i, /Beth Phoenix/i, 
	/Kaipio/i, /Victoria/i, /Jazz WWE/i, /Molly Holly/i, /Priscilla/i, /Red Velvet/i, /sasha/i, /Awesome Kong/i, /Madison Rayne/i, /Angelina/i, /Tessmacher/i, /Su Yung/i, /Nyla Rose/i, 
	/woman/i,  /women/i, /Taya Valkyrie/i, /Bianca Belair/i, /Skye Blue/i, /Bordeaux/i, /Brooke/i, /Purrazzo/i, /Toni Storm/i, /Jamie Hayter/i, /Anna Jay/i, /Hikaru/i, /Sakazaki/i,  
	/Sakura/i, /Penelope Ford/i, /Julia Hart/i, /Kamifuku/i, /Elayna/i, /Juliette/i, /Juliana/i, /Julianna/i, /Henley/i, /Saya Kamitani/i, /AJ Lee's/i, /Nikkita Lyons/i, /Lisa Varon/i, 
	/Marie Varon/i, /Irving/i, /Belts Mone/i, /Amanda Huber/i, /Megan Bayne/i, /Wren Sinclair/i, /Bella Twins/i, /Britt Baker/i, /Sexxy/i, /Xia Li/i, /Kairii/i, /Kairi's/i, /Sexx/i, 
	/Sexi/i, /Monroe/i, /Girlfriend/i, /Girl's/i, /Women's/i, /Woman's/i, /Lady's/i, /Ladies'/i, /Toni Harsunen/i, /Wikman/i, /Vikman/i, /Jaida Parker/i, /Kiana/i, /suositukset/i, 
	/ehdotukset/i, /Kamitani/i, /Mira Immo/i, /Serrano/i, /Nina Immo/i, /heli kupa/i, /eikk turp/i, /20\. heinäkuu klo/i, /Jessika WWE/i, /Fallon Henley/i, /kendal.*(grey|gray)/i, 
	/QTCinderella/i, /KaliArmstrong/i, /Kali Armstrong/i, /#Kali/i, /#KaliArmstrong/i, /DeepSeek/i, /Gail Kim/i, /leila.*(grey|gray)/i, /CJ Perry/i, /Elegance Brand/i, /By Elegance/i, 
	/Jada Stone/i, /Sisältö ei ole käytettävissä tällä hetkellä/i, /sinulle ehdotettu/i, /Fatal Influence/i, /Tayleigh/i, /Robertson/i, /Amy Barnett/i, /Amy Barnett/i, /Elyse Finch/i,
	

     // AI-handling/regexes
FB_HYPHEN_AI_PATTERN_V309, /-AI(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI-suck(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AIsuck(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI-suck(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI creative(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI created(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])Artificial(?![\p{L}\p{N}])/iu, /Powered by AI(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI made(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AI creation(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])gener(?:at|o(?:i|it))/iu, 
	/(?<![\p{L}\p{N}])AI create(?![\p{L}\p{N}])/iu, /DeepSeek AI(?![\p{L}\p{N}])/iu, /Artificial Intelligence(?![\p{L}\p{N}])/iu, /Tekoäly/i, /Teko äly/i, /Teko-äly/i, /Teko_äly/i, /generoiva/i, /generoitu/i, /(?<![\p{L}\p{N}])generated(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])generative(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])generation(?![\p{L}\p{N}])/iu, 
	 /Meta AI(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])RemovingAI(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])AIblow(?![\p{L}\p{N}])/iu, /Meta AI(?![\p{L}\p{N}])/iu, /\bBy AI(?![\p{L}\p{N}])/iu, /(?<![\p{L}\p{N}])Ais(?![\p{L}\p{N}])/iu, 


     // Boundaried regexes (separated for clarity)
	/\bVaughn\b/i, /\bEvelyn\b/i, /\bSol\b/i, /\bShe\b/i, /\bHer\b/i, /\bHer's\b/i, /\bShe's\b/i, /\bRiho\b/i, /\bCum\b/i, /\bSlut\b/i, /\bTor\b/i, /\bIzzi\b/i, /\bDame\b/i, /\bNox\b/i, 
	/\bLiv\b/i, /\bAlexa\b/i, /\bTay\b/i, /\bMelo\b/i, /\bConti\b/i, /\bPaige\b/i, /\bShotzi\b/i, /\bTiffy\b/i, /\bStratton\b/i, /\bIvory\b/i, /\bposing\b/i, /\bSasha\b/i, /\bAnal\b/i, 
	/\bBliss\b/i, /\bODB\b/i, /\bZoey\b/i, /\bGay\b/i, /\bTransvestite\b/i, /\bTransu\b/i, /\bPride\b/i, /\bLesbian\b/i, /\bLesbo\b/i, /\bHomo\b/i, /\bQueer\b/i, /\bSable\b/i, /\bBella\b/i, 
	/\bNikki\b/i, /\bTegan\b/i, /\bGoddess\b/i, /\bLita\b/i, /\bRusso\b/i, /\bLGBT\b/i, /\bLGBTQ\b/i, /\bMami\b/i, /\bTrish\b/i, /\bStratus\b/i, /\bGiulia\b/i, /\bMichin\b/i, /\bJayne\b/i, 
	/\bLLM\b/i, /\bMLM\b/i, /\bG1na\b/i, /\bGlna\b/i, /\bG!na\b/i, /\bChyna\b/i, /\bSaraya\b/i, /\bBrooke\b/i, /\bCora\b/i, /\bGin4\b/i, /\bG1n4\b/i, /\bKara\b/i, /\bTessa\b/i, /\bRuca\b/i, 
	/\bRuby\b/i, /\bSoho\b/i, /\bTrans\b/i, /\bposed\b/i, /\bLayla\b/i, /\bLana\b/i, /\bJacy\b/i, /\bKara\b/i, /\bBrie\b/i, /\bYung\b/i, /\bHavok\b/i, /\bJade\b/i, /\bAthena\b/i, /\bFuku\b/i, 
	/\bGina\b/i, /\bSex\b/i, /\bKairi\b/i, /\bKiana\b/i, /\bGirl\b/i, /\bGirls\b/i, /\bThekla\b/i, /\bWoman\b/i, /\bWomen\b/i, /\bWomens\b/i, /\bWomans\b/i, /\bShafir\b/i, /\bValhalla\b/i,
	/\bLadies\b/i, /\bLadys\b/i, /\bMarie\b/i, /\bKairi\b/i, /\bAsuka\b/i, /\bB-Fab\b/i, /\bTiffany\b/i, /\bStratton\b/i, /\bPerez\b/i, /\bPerze\b/i, /\bHavok\b/i, /\bJillian\b/i, /\bTiff\b/i,
	/\bMickie\b/i, /\bFlair\b/i, /\bMeltzer\b/i, /\bLayla\b/i, /\bBlake\b/i, /\bRipley\b/i, /\bKatie\b/i, /\bLady\b/i,  /\bKeibler\b/i, /\bMaryse\b/i, /\bStacy\b/i, /\bTrish\b/i, /\bSarray\b/i, 
	/\bXia\b/i, /\bRonda\b/i, /\bNattie\b/i, /\bBayley\b/i, /\bGiulia\b/i, /\bFallon\b/i, /\bMichin\b/i, /\bStratus\b/i, /\bKelly\b/i, /\bKarr\b/i, /\bFallon\b/i, /\bDeonna\b/i, /\bErika\b/i, 
	/\bLeRae\b/i, /\bTamina\b/i, /\bNaomi\b/i, /\bKanellis/i, /\bSKADI/i, /\bElyse/i, /\bCamila/i, /\bChelsea/i, /\bChelsey/i,
];

// v32: Dynamic wrestler names from wrestling.js/background storage.
// Facebook did not previously consume wrestling_women_urls, so names only present in
// SmackDownHotel dynamic storage were invisible to FB search/feed filtering.
const FB_DYNAMIC_WRESTLER_FALLBACK_URLS = [
    // v36: local fallback mirrors the important SmackDownHotel manual bans so FB search
    // still has useful wrestler-name coverage before extension storage arrives.
	'/wrestlers/pj-vasa', '/wrestlers/lainey-reid', '/wrestlers/kellyanne', '/wrestlers/kellyanne-english', '/wrestlers/nikita-naridian', '/wrestlers/riho', '/wrestlers/thekla', '/wrestlers/raquel',
	'/wrestlers/chyna', '/wrestlers/dani-sekelsky', '/wrestlers/kelly-kelly', '/wrestlers/alba-fyre','/roster/wwe2k26/alundra-blayze', '/wrestlers/roxxi', '/wrestlers/kamille',  '/wrestlers/rosita', 
	'/wrestlers/lita', '/wrestlers/maryse', '/wrestlers/aksana', '/wrestlers/kaitlyn', '/wrestlers/su-yung', '/wrestlers/tamina', '/wrestlers/jacqueline', '/wrestlers/odb', '/wrestlers/zelina-vega',
	'/wrestlers/debra', '/wrestlers/lana', '/wrestlers/sable', '/wrestlers/tori', '/wrestlers/carmella', '/wrestlers/mia-yim', '/wrestlers/asya', '/wrestlers/francine', '/wrestlers/trinity', 
	'/wrestlers/cherry', '/wrestlers/sarita', '/wrestlers/shaniqua', '/wrestlers/ivy-nile', '/wrestlers/gail-kim', '/wrestlers/eve-torres', '/wrestlers/dawn-marie', '/wrestlers/joy-giovanni', 
	'/wrestlers/cora-jade', '/wrestlers/taya-valkyrie', '/wrestlers/brie-bella', '/wrestlers/layla',
];
let fbDynamicWrestlerRegexes = [];
let fbDynamicWrestlerRegexSources = new Set();
// v310: compact hashtag names from SmackDownHotel storage/fallback.
let fbDynamicWrestlerHashtagKeysV310 = [];
let fbDynamicWrestlerVersion = 0;

const buildFBWrestlerRegexes = (urls) => {
    try {
        const escapeRegexLiteral = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const makeFlexibleNamePattern = (name) => String(name || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map(escapeRegexLiteral)
            .join('[\\s_\\-]+');
        const visibleLetterCount = (name) => String(name || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ]/g, '').length;
        const localExclusions = new Set(['melina', 'aj']);

        const combinedUrls = Array.from(new Set([
            ...FB_DYNAMIC_WRESTLER_FALLBACK_URLS,
            ...((Array.isArray(urls) ? urls : []))
        ].filter(Boolean)));

        const next = [];
        const nextSources = new Set();
        const nextHashtagKeys = [];
        combinedUrls.forEach(url => {
            try {
                const raw = String(url || '').trim();
                if (!raw) return;
                const parts = raw.split('/').filter(Boolean);
                const slug = String(parts[parts.length - 1] || '').toLowerCase();
                if (!slug || localExclusions.has(slug)) return;
                const name = slug.replace(/-/g, ' ').trim();
                const namePattern = makeFlexibleNamePattern(name);
                if (!namePattern) return;
                const shouldBoundary = visibleLetterCount(name) <= 5;
                const source = shouldBoundary ? ('\\b' + namePattern + '\\b') : namePattern;
                if (nextSources.has(source)) return;
                nextSources.add(source);
                next.push(new RegExp(source, 'i'));
                nextHashtagKeys.push(name.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase());
            } catch (e) {}
        });

        fbDynamicWrestlerRegexes = next;
        fbDynamicWrestlerRegexSources = nextSources;
        fbDynamicWrestlerHashtagKeysV310 = nextHashtagKeys;
        fbDynamicWrestlerVersion++;
        return true;
    } catch (e) {
        return false;
    }
};

const clearFBSearchProcessedCache = () => {
    try {
        document.querySelectorAll('.fb-search-processed,[data-processed-text]').forEach(node => {
            try {
                node.classList.remove('fb-search-processed');
                node.removeAttribute('data-processed-text');
                node.removeAttribute('data-processed-key-v32');
            } catch (e) {}
        });
    } catch (e) {}
};

const applyFBDynamicWrestlerBans = (urls) => {
    try {
        buildFBWrestlerRegexes(urls);
        refreshAccountScopedFilters();
        clearFBSearchProcessedCache();

        // These scanners are declared later in the file as consts, so touching them too early can
        // hit the TDZ. Defer one tick; if the script is still initializing, the try/catch keeps it safe.
        addTimeout(() => {
            // Storage refreshes may arrive while the full Messenger app is open.
            // Update the lists, but never wake content/profile scanners on that surface.
            if (isFBMessengerPath(window.location.href)) return;
            try { processSearchResults(); } catch (e) {}
            try { if (!updateFBCommentOverlayClass() && !isFBNoPostScanUrl(window.location.href)) scanFBCanonicalPostsInRootV65(document, 64, true); } catch (e) {}
            try { if (!updateFBCommentOverlayClass()) scanAndBanProfileCards(); } catch (e) {}
        }, 0);
    } catch (e) {}
};

// Fallback is active immediately; storage strengthens it when available.
buildFBWrestlerRegexes([]);

let regexBlockedWords = [];
// v310: generated from active rules, never an independent ban list.
let __fbHashtagCompactAliasesV310 = new Map();

// Extract only literal phrases. Never try to strip arbitrary regex syntax:
// alternations, wildcards and lookarounds could silently broaden a user's rule.
const getFBHashtagLiteralPhraseV310 = (pattern) => {
    try {
        let source = String(pattern?.source || '');
        const lead = '(?<![\\p{L}\\p{N}])';
        const tail = '(?![\\p{L}\\p{N}])';
        if (source.startsWith(lead)) source = source.slice(lead.length);
        if (source.endsWith(tail)) source = source.slice(0, -tail.length);
        if (source.startsWith('\\b')) source = source.slice(2);
        if (source.endsWith('\\b')) source = source.slice(0, -2);
        if (!/^[\p{L}\p{N}][\p{L}\p{N} ._\-'’]*[\p{L}\p{N}]$/u.test(source)) return '';
        // Joining multi-word names is useful; compacting a single ordinary
        // word would introduce overbroad prefix matching in hashtags.
        if (!/[ ._\-'’]/u.test(source)) return '';
        return source.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    } catch (e) { return ''; }
};

const rebuildFBHashtagAliasesV310 = () => {
    const aliases = new Map();
    for (let i = 0; i < regexBlockedWords.length; i++) {
        const key = getFBHashtagLiteralPhraseV310(regexBlockedWords[i]);
        if (key && !aliases.has(key)) aliases.set(key, i);
    }
    // The SmackDownHotel patterns contain [\s_\-]+ separators, so the
    // validated storage/fallback slugs give us safer compact equivalents.
    // Every key shares its index with its generated dynamic wrestler regex.
    const dynamicStart = regexBlockedWords.length - fbDynamicWrestlerRegexes.length;
    fbDynamicWrestlerHashtagKeysV310.forEach((key, i) => {
        if (key && !aliases.has(key)) aliases.set(key, dynamicStart + i);
    });
    __fbHashtagCompactAliasesV310 = aliases;
};
let __fbLastStrictScope = null;
let __fbLastWrestlerVersion = -1;
const refreshAccountScopedFilters = () => {
    try {
        const nextStrictScope = isStrictAccountEnabled();
        if (__fbLastStrictScope === nextStrictScope && __fbLastWrestlerVersion === fbDynamicWrestlerVersion) {
            __fbStrictAccountEnabled = nextStrictScope;
            return nextStrictScope;
        }
        __fbLastStrictScope = nextStrictScope;
        __fbLastWrestlerVersion = fbDynamicWrestlerVersion;
        __fbStrictAccountEnabled = nextStrictScope;
        __fbElementHidingAccountEnabled = __fbStrictAccountEnabled;
        syncFBEarlyNavPrehideV321(getEarlyLoggedInFacebookAccountFbid());
        syncFBEarlyFeedGateV311();
        try {
            if (document.documentElement) {
                const messengerNative = isFBMessengerPath(window.location.href);
                document.documentElement.classList.toggle('fb-messenger-native-v54', messengerNative);
                document.documentElement.classList.toggle('fb-strict-element-hiding-v37', __fbElementHidingAccountEnabled && !messengerNative);
                document.documentElement.classList.toggle('fb-isolated-identity-prehide-v56', __fbElementHidingAccountEnabled);
            }
        } catch (e) {}
        blockedFbids = __fbStrictAccountEnabled ? isolatedFbids : [];
        const baseRegexWords = __fbStrictAccountEnabled ? globalRegex.concat(isolatedRegex) : globalRegex;
        regexBlockedWords = baseRegexWords.concat(fbDynamicWrestlerRegexes);
        rebuildFBHashtagAliasesV310();
        return __fbStrictAccountEnabled;
    } catch (e) {
        __fbStrictAccountEnabled = false;
        __fbElementHidingAccountEnabled = false;
        try { document.documentElement?.classList.remove('fb-strict-element-hiding-v37'); } catch (e) {}
        blockedFbids = [];
        regexBlockedWords = globalRegex.concat(fbDynamicWrestlerRegexes);
        rebuildFBHashtagAliasesV310();
    }
};
refreshAccountScopedFilters();

// v311: Initial dynamic name loading is a POLICY prerequisite for newly
// encountered posts, not something that may ban already-painted posts later.
// Hold only until first storage result; retain the static fallback when storage
// cannot be reached. A bounded timeout prevents a permanently blank timeline.
let __fbWrestlerStorageInitialPendingV311 = false;
let __fbWrestlerStorageInitialDoneV311 = false;
let __fbWrestlerStorageInitialSourceV311 = 'fallback-only';
const finishFBInitialWrestlerStorageV311 = (source) => {
    if (__fbWrestlerStorageInitialDoneV311) return;
    __fbWrestlerStorageInitialDoneV311 = true;
    __fbWrestlerStorageInitialPendingV311 = false;
    __fbWrestlerStorageInitialSourceV311 = source;
    // Release withheld posts only through their normal scanner; no CSS-only unhide.
    addTimeout(() => {
        try {
            if (!isFBMessengerPath(window.location.href) && !isFBNoPostScanUrl(window.location.href))
                scanFBCanonicalPostsInRootV65(document, 64, true);
        } catch (e) {}
    }, 0);
};
const consumeFBWrestlingStoragePayload = (payload, source = 'storage-loaded') => {
    try {
        const urls = payload && Array.isArray(payload.wrestling_women_urls) ? payload.wrestling_women_urls : [];
        applyFBDynamicWrestlerBans(urls);
    } catch (e) {}
    finishFBInitialWrestlerStorageV311(source);
};
let __fbWrestlerStorageInitialRequestedV311 = false;
try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local?.get) {
        __fbWrestlerStorageInitialRequestedV311 = true;
        __fbWrestlerStorageInitialPendingV311 = true;
        chrome.storage.local.get(['wrestling_women_urls'], result => {
            try {
                if (chrome.runtime?.lastError) {
                    finishFBInitialWrestlerStorageV311('chrome-error-fallback');
                    return;
                }
            } catch (e) {}
            consumeFBWrestlingStoragePayload(result, 'chrome-storage');
        });
    }
} catch (e) { finishFBInitialWrestlerStorageV311('chrome-error-fallback'); }
try {
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged &&
        !window.__fbWrestlingChromeStorageListenerV36Installed) {
        window.__fbWrestlingChromeStorageListenerV36Installed = true;
        chrome.storage.onChanged.addListener((changes, areaName) => {
            try {
                if (areaName !== 'local' || !changes.wrestling_women_urls) return;
                applyFBDynamicWrestlerBans(Array.isArray(changes.wrestling_women_urls.newValue)
                    ? changes.wrestling_women_urls.newValue : []);
            } catch (e) {}
        });
    }
} catch (e) {}
try {
    if (!__fbWrestlerStorageInitialRequestedV311 &&
        typeof browser !== 'undefined' && browser.storage?.local?.get) {
        __fbWrestlerStorageInitialRequestedV311 = true;
        __fbWrestlerStorageInitialPendingV311 = true;
        Promise.resolve(browser.storage.local.get(['wrestling_women_urls']))
            .then(result => consumeFBWrestlingStoragePayload(result, 'browser-storage'))
            .catch(() => finishFBInitialWrestlerStorageV311('browser-error-fallback'));
    }
    if (typeof browser !== 'undefined' && browser.storage?.onChanged &&
        !window.__fbWrestlingBrowserStorageListenerV36Installed) {
        window.__fbWrestlingBrowserStorageListenerV36Installed = true;
        browser.storage.onChanged.addListener((changes, areaName) => {
            try {
                if (areaName !== 'local' || !changes.wrestling_women_urls) return;
                applyFBDynamicWrestlerBans(Array.isArray(changes.wrestling_women_urls.newValue)
                    ? changes.wrestling_women_urls.newValue : []);
            } catch (e) {}
        });
    }
} catch (e) { finishFBInitialWrestlerStorageV311('browser-error-fallback'); }
if (__fbWrestlerStorageInitialPendingV311) {
    // Chrome storage generally returns much faster. Never make the wait endless.
    addTimeout(() => finishFBInitialWrestlerStorageV311('timeout-fallback'), 2200);
}
// No supported storage API means the already-built local fallback is ready.
if (!__fbWrestlerStorageInitialRequestedV311 && !__fbWrestlerStorageInitialDoneV311)
    finishFBInitialWrestlerStorageV311('fallback-only');
window.__FBCleanerWrestlerReadinessV311 = () => ({
    pending: __fbWrestlerStorageInitialPendingV311,
    completed: __fbWrestlerStorageInitialDoneV311,
    source: __fbWrestlerStorageInitialSourceV311,
    dynamicNames: fbDynamicWrestlerRegexes.length
});

// ===== SAFE MATCH HELPERS =====
// Keeps the old feed approval behavior alive while using the new regex-only blocklists.
const testRegexPattern = (pattern, value) => {
    try {
        if (!pattern) return false;
        pattern.lastIndex = 0;
        return pattern.test(String(value || ''));
    } catch (e) {
        return false;
    }
};

const getFBFirstBlockedHashtagRegexIndexV310 = (value) => {
    try {
        const text = String(value || '');
        if (!text.includes('#')) return -1;
        const matches = text.matchAll(/(?<![\p{L}\p{N}_])#([\p{L}\p{N}_]{2,72})/gu);
        let checked = 0;
        for (const match of matches) {
            if (++checked > 20) break;
            const tag = match[1];
            const joined = tag.replace(/_/g, '').toLowerCase();
            const exactIndex = __fbHashtagCompactAliasesV310.get(joined);
            if (exactIndex !== undefined) return exactIndex;
            const split = tag.replace(/_/g, ' ')
                .replace(/([\p{Ll}\p{N}])([\p{Lu}])/gu, '$1 $2')
                .replace(/([\p{Lu}])([\p{Lu}][\p{Ll}])/gu, '$1 $2');
            if (split === tag) continue;
            for (let i = 0; i < regexBlockedWords.length; i++) {
                try {
                    const pattern = regexBlockedWords[i];
                    pattern.lastIndex = 0;
                    const hit = pattern.exec(split);
                    if (!hit) continue;
                    // The CamelCase form creates genuine word boundaries.
                    // Don't let /Chelsea Green/i falsely match #ChelseaGreenland.
                    const before = hit.index ? split[hit.index - 1] : '';
                    const after = split[hit.index + hit[0].length] || '';
                    if ((!before || !/[\p{L}\p{N}]/u.test(before)) &&
                        (!after || !/[\p{L}\p{N}]/u.test(after))) return i;
                } catch (e) {}
            }
        }
    } catch (e) {}
    return -1;
};

const getFBFirstMatchingActiveRegexIndexV310 = (value) => {
    const text = String(value || '');
    if (!text) return -1;
    for (let i = 0; i < regexBlockedWords.length; i++) {
        if (testRegexPattern(regexBlockedWords[i], text)) return i;
    }
    return getFBFirstBlockedHashtagRegexIndexV310(text);
};

const matchesAnyActiveRegex = (value) => getFBFirstMatchingActiveRegexIndexV310(value) >= 0;

const matchesAnyBlockedUrl = (value) => {
    const text = String(value || '');
    if (!text) return false;
    return blockedUrls.some((pattern) => testRegexPattern(pattern, text));
};

const matchesAnyBlockedFbid = (value) => {
    const text = String(value || '');
    if (!text) return false;
    return blockedFbids.some((fbid) => {
        const id = String(fbid || '').trim();
        return !!id && (
            text.includes(id) ||
            text.includes(`id=${id}`) ||
            text.includes(`fbid=${id}`) ||
            text.includes(`profile.php?id=${id}`) ||
            text.includes(`/messages/t/${id}`)
        );
    });
};

const hideElementHard = (element, className = 'fb-element-banned') => {
    if (!element || !element.style) return;
    try {
        if (typeof isFBCommentSurfaceElement === 'function' && isFBCommentSurfaceElement(element)) {
            protectFBCommentSurfaces(element.closest?.('[role="dialog"], [role="main"], [role="article"]') || element);
            return;
        }
    } catch (e) {}
    try {
        if (isNotificationPanelElement(element)) {
            protectNotificationSurfaces(element.closest('[role="dialog"], [role="menu"], [role="region"], [role="list"]') || element);
            return;
        }
    } catch (e) {}
    try {
        if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(element)) return;
    } catch (e) {}

    // v66: determine a safe one-post shell while the card still has its native geometry.
    let terminalFeedUnit = null;
    let terminalFeedShell = null;
    try {
        terminalFeedUnit = getFBFeedUnitWrapper(element);
        if (terminalFeedUnit === element && element.closest?.('[role="feed"]')) {
            terminalFeedShell = getFBTerminalDirectFeedItemV68(element);
            if (!terminalFeedShell || terminalFeedShell === element) {
                terminalFeedShell = getFBTerminalBanShellV66(element);
            }
        }
    } catch (e) {}

    try { element.classList.add(className); } catch (e) {}
    element.style.setProperty('display', 'none', 'important');
    element.style.setProperty('visibility', 'hidden', 'important');
    element.style.setProperty('opacity', '0', 'important');
    element.style.setProperty('pointer-events', 'none', 'important');
    element.style.setProperty('position', 'absolute', 'important');
    element.style.setProperty('left', '-9999px', 'important');
    element.style.setProperty('top', '-9999px', 'important');
    element.style.setProperty('height', '0', 'important');
    element.style.setProperty('width', '0', 'important');
    element.style.setProperty('overflow', 'hidden', 'important');

    try {
        if (terminalFeedUnit === element) collapseFBFeedSlot(element, terminalFeedShell);
    } catch (e) {}
};

const allowedWords = [
// Regex-based allowed words (global); explicit blocked terms always win
	/Lähetä/i, /Viesti/i, /Lähetä viesti/i, /Send a message/i, /Send message/i, /Send/i, /message/i, /Battlefield/i, /BF/i, /BF6/i, /BF1/i, /BF4/i, /BF 1942/i, /BF2/i, /Battle field/i, /memes/i, /masterrace/i, /#itsevarmuus/i,
	/#memes/i, /meme/i, /#meme/i, /Pearl/i, /Harbor/i, /Market/i, /Bro/i, /Brother/i, /Metallica/i, /Sabaton/i, /Joakim/i, /James/i, /Hetfield/i, /PC/i, /Build/i, /Memory/i, /Ram/i, /Motherboard/i, /Mobo/i, /Cooling/i, /pcmaster/i,
	/AIO/i, /CPU/i, /GPU/i, /Radeon/i, /GeForce/i, /GTX/i, /RTX/i, /50/i, /60/i, /70/i, /80/i, /90/i, /X3D/i, /50TI/i, /60TI/i, /70TI/i, /80TI/i, /90TI/i, /Processor/i, /Graphics/i, /Card/i, /Intel/i, /AMD/i, /NVidia/i, /RGB/i, /cooler/i,
	/#healing/i, /#heal/i, /#itsetunto/i, /😂/i, /🤣/i, /😭/i, /Lisa Su/i, /Jensen Huang/i, /Chip/i, /Android/i, /Huawei/i, /Tech/i, /Patch/i, /MSI/i, /Asus/i, /ROG/i, /Strix/i, /TUF/i, /Suprim/i, /Gaming/i, /OSRS/i, /RS3/i, /Jagex/i,
	/Old School/i, /RuneScape/i,  /Sea Shanty 2/i, /Sailor's Dream/i, /Sailing/i, /Skilling/i, /Bossing/i, /Boss/i, /Mod Ash/i, /JMod/i, /Reddit/i, /Core/i, /Cores/i, /3DVCache/i, /VCache/i, /Inno3D/i, /Inno 3D/i, /Sapphire/i, /XFX/i,
	/Nitro/i, /Pure/i, /Asus Prime/i, /X570/i, /B550/i, /B650/i, /B650E/i, /X670/i, /X670E/i, /B850/i, /X870/i, /X870E/i, /B450/i, /X470/i, /B350/i, /X370/i, /LGA/i, /1150/i, /1151/i, /1155/i, /AM4/i, /AM5/i, /AM6/i, /Corsair/i, /Kingston/i,
	/PowerColor/i, /DDR5/i, /DDR4/i, /DDR3/i, /Computing/i, /Computer/i, /AData/i, /AM3/i, /AM3\+/i, /AM2/i, /GSkill/i, /Memory/i, /Ram/i, /Turbo/i, /Overclock/i, /Overclocked/i, /Air cooling/i, /Radiator/i, /Pump/i, /Header/i, /Water/i,
	/GTA/i, /Grand Theft Auto/i, /PlayStation/i, /PS1/i, /PS2/i, /PS3/i, /PS4/i, /PS5/i, /Xbox/i, /Series/i, /Pro/i, /Console/i, /Sega/i, /MegaDrive/i, /Genesis/i, /Nintendo/i, /Upgrade/i, /Room/i, /Setup/i, /Christmas/i, /Wordables/i,
	/Wordable/i, /lifelearnedfeelings/i, /feel/i, /feelings/i, /feeling/i, /pcmasterrace_official/i, /pcmasterrace/i, /pc masterrace/i, /pc master race/i, /gaming/i, /game/i, /gamer/i, /Tarina/i, /Tarinat/i, /Story/i, /Stories/i,
	/Vice City/i, /Liberty City/i, /San Andreas/i, /North Yankton/i, /Yankton/i, /Rockstar/i, /North/i, /South/i, /West/i, /East/i, /Johanna/i, /Jojo/i, /Lääkäri/i, /Lääke/i, /Lääkis/i, /Koulu/i, /Oppilaitos/i, /Sairaanhoitaja/i,
	/Tohtori/i, /Professori/i, /Yliopisto/i, /Perho/i, /Perhon/i, /Perhonjokilaakso/i, /Jokilaakso/i, /Talouskauppa/i, /Ikiliikku/i, /KPO/i, /S-Market/i, /K-Market/i, /Tikkari/i, /Valkeinen/i, /OP/i, /Osuuspankki/i, /Pankki/i,
	/Sairaus/i, /Sairas/i, /Sairastaa/i, /Sairastu/i, /Sairastuin/i, /Sairastuimme/i, /Korona/i, /Koronavirus/i, /Covid-19/i, /SARS-COV/i, /SARS-COV2/i, /Koronatesti/i, /Koronatestit/i, /Testi/i, /Testata/i, /Testissä/i, /Testit/i,
	/Veikonkone/i, /Euromarket/i, /Taloustalo/i, /Kipakka/i, /Rautakauppa/i, /Kauppa/i, /Google/i, /Naamakirja/i, /Veispuuk/i, /Veispuukki/i, /naama kirja/i, /Lärvikirja/i, /Lärvi kirja/i, /Grilli/i, /Grilla/i, /Klaara/i, /Klara/i,
	/Kappeli/i, /Botnia/i, /Makkara/i, /Makkaro/i, /Mauste/i, /Mausta/i, /Sipuli/i, /Valkosipuli/i, /Dippi/i, /Dippejä/i, /Dipit/i, /Dipata/i, /Dippaaminen/i, /Dippaus/i,  /K-Market/i, /S-Market/i, /KMarket/i, /SMarket/i, /Market/i,
	/KPO/i, /Kesko/i, /Kuluttaja/i, /Tarjous/i, /Tarjoukset/i, /Etuus/i, /Osuus/i, /Pankki/i, /Arthur(?!\s*Morgan)/i,
 ];

const restrictedPhrases = [
    /Ryhmiä Sinulle/i, /Liity/i, /Meta AI/i, /Ihmisiä,/i, /Joita saatat tuntea/i, /Ihmisiä, joita saatat tuntea/i, /Kun lisäät kavereita, näet tässä listan ihmisistä, jotka saatat tuntea\./i, /Lisää kavereita saadaksesi suosituksia/i, /Sisältö ei ole käytettävissä tällä hetkellä/i, /sinulle ehdotettu/i, /sinulle ehdotettua/i,
    /sinulle suositeltua/i, /suositeltua/i, /tilaa/i,
];

// Allowed-word regexes are positive classification signals only. Never let a
// generic term such as /PC/i or /Pro/i override a blocked name or restricted CTA.
const matchesAnyAllowedWordRegex = (value) => {
    const text = String(value || '');
    return !!text && allowedWords.some(pattern => testRegexPattern(pattern, text));
};

const matchesAnyRestrictedPhraseRegex = (value) => {
    const text = String(value || '');
    return !!text && restrictedPhrases.some(pattern => testRegexPattern(pattern, text));
};

// Function to check if current path is excluded
const isExcludedPath = (path) => excludedRegexPatterns.some((pattern) => {
    try {
        pattern.lastIndex = 0;
        return pattern.test(String(path || ''));
    } catch (e) {
        return false;
    }
});

// Function to check if element matches any safe selector.
// v16: the native top-left Facebook search dropdown/search form is a hard safe island.
// No scanners, no row repair, no layout cleanup, no hard-hide classes. Real /search/ pages still filter normally.
const matchesClosestSelectorSafe = (element, selectors) => {
    try {
        if (!element || !element.closest || !Array.isArray(selectors)) return false;
        return selectors.some(selector => {
            try { return !!element.closest(selector); }
            catch (e) { return false; }
        });
    } catch (e) {
        return false;
    }
};

const isFBNativeTopSearchSafeIsland = (element) => {
    try {
        if (!element || !element.closest) return false;

        // Never let this helper immunize real search result pages or feed content.
        if (isFBSearchPagePath && isFBSearchPagePath()) return false;
        if (element.closest('[role="main"]') && !element.closest('[role="banner"]')) return false;

        if (matchesClosestSelectorSafe(element, fbNativeTopSearchSafeSelectors)) return true;

        const row = element.closest('li[role="row"]');
        if (row) {
            const hasSearchBoxHref = !!row.querySelector('a[href*="__epa__=SEARCH_BOX"], a[href*="/search/top/"]');
            const hasHistoryDelete = !!row.querySelector('[title*="historiasta" i], [aria-label*="historiasta" i], [title*="history" i], [aria-label*="history" i], [title*="Remove" i], [aria-label*="Remove" i], [title*="Delete" i], [aria-label*="Delete" i]');
            const looksLikeNativeRow = !!row.querySelector('a[aria-describedby][role="none"][tabindex="-1"]');
            if (hasSearchBoxHref || hasHistoryDelete || looksLikeNativeRow) return true;
        }

        return false;
    } catch (e) {
        return false;
    }
};

const isSafeElement = (element) => {
    try {
        if (isFBInsideEmbeddedChatSurfaceV56(element)) return true;
        if (isNotificationPanelElement(element)) return true;
        if (isFBNativeTopSearchSafeIsland(element)) return true;
        if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(element)) return true;
    } catch (e) {}
    try {
        return matchesClosestSelectorSafe(element, safeSelectors);
    } catch (e) {
        return false;
    }
};

// ===== TOP-LEFT SEARCH DROPDOWN SURFACE DETECTION =====
// v12: cheap, hands-off detection. This helper is called by broad scanners every 250ms,
// so it must NOT walk large subtrees or read innerText on random page elements.
// It only answers: "is this node part of Facebook's native top-left search surface?"
const fbTopSearchDropdownDeleteSelector = [
    '[title*="Poista" i]',
    '[aria-label*="Poista" i]',
    '[title*="Remove" i]',
    '[aria-label*="Remove" i]',
    '[title*="Delete" i]',
    '[aria-label*="Delete" i]',
    'svg[title*="Poista" i]',
    'svg[title*="Remove" i]',
    'svg[title*="Delete" i]'
].join(',');

const fbTopLeftSearchDropdownRectOkay = (el) => {
    try {
        if (!el || !el.getBoundingClientRect) return false;
        const rect = el.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return false;
        // Native FB search dropdown lives in the upper-left-ish header/portal area.
        return rect.top < 700 && rect.left < 980;
    } catch (e) {
        return false;
    }
};

const fbElementLooksLikeNativeSearchRow = (row) => {
    try {
        if (!row || !row.matches || !row.matches('li[role="row"]')) return false;
        const anchor = row.querySelector(':scope > a[aria-describedby], :scope > a[href], a[href*="__epa__=SEARCH_BOX"], a[href*="/search/top/"]');
        if (!anchor) return false;

        const href = String(anchor.getAttribute('href') || anchor.href || '');
        return !!(
            row.querySelector(fbTopSearchDropdownDeleteSelector) ||
            /__epa__=SEARCH_BOX/i.test(href) ||
            /\/search\/top\/?\?q=/i.test(href) ||
            /\/profile\.php\?/i.test(href) ||
            /^\/[A-Za-z0-9._-]+(?:[/?#]|$)/i.test(href) ||
            /facebook\.com\/[A-Za-z0-9._-]+/i.test(href)
        );
    } catch (e) {
        return false;
    }
};

const getFBTopSearchDropdownContainer = (element) => {
    try {
        if (!element || !element.closest) return null;

        // Never classify normal /search/ results or feed content as the native top-left dropdown.
        if (element.closest('[role="main"]') && !element.closest('[role="banner"]')) return null;

        // Cheapest and most stable case: inside the Facebook header search surface.
        const bannerSearch = element.closest('[role="banner"] form[role="search"], [role="banner"] div[role="search"]');
        if (bannerSearch) return bannerSearch;

        const directSearch = element.closest('form[role="search"], div[role="search"]');
        if (directSearch && fbTopLeftSearchDropdownRectOkay(directSearch)) return directSearch;

        // Portal-ish dropdown rows: protect only if the row/list is physically in the top-left area.
        const row = element.closest('li[role="row"]');
        if (row && fbElementLooksLikeNativeSearchRow(row)) {
            const list = row.closest('ul') || row;
            if (fbTopLeftSearchDropdownRectOkay(row) || fbTopLeftSearchDropdownRectOkay(list)) return list;
        }

        // Search input itself, if Facebook changes wrappers again.
        const input = element.closest('input[placeholder*="Hae Facebookista" i], input[placeholder*="Search Facebook" i], [role="searchbox"], [role="combobox"]');
        if (input && fbTopLeftSearchDropdownRectOkay(input)) return input.closest('form, div') || input;

        return null;
    } catch (e) {
        return null;
    }
};

const isTopLeftSearchDropdownElement = (element) => isFBNativeTopSearchSafeIsland(element) || !!getFBTopSearchDropdownContainer(element);

// ===== FACEBOOK NATIVE TOP-LEFT SEARCH SAFE ISLAND v16 =====
// This intentionally copies the stable 25.1.5 philosophy instead of trying to micro-manage the dropdown:
// - filter real /search/ result pages;
// - do not scan, approve, restyle, repair, or hard-hide the native header search dropdown;
// - keep scanners/CSS alive; only treat the native dropdown itself as a safe Facebook-owned surface.
let __fbNativeTopSearchActiveUntil = 0;

const markFBNativeTopSearchActive = () => {
    try {
        if (isFBMessengerPath(window.location.href)) return;
        __fbNativeTopSearchActiveUntil = Math.max(__fbNativeTopSearchActiveUntil, performance.now() + 3000);
        refreshFBNativeTopSearchHandoff();
        addTimeout(refreshFBNativeTopSearchHandoff, 400);
        addTimeout(refreshFBNativeTopSearchHandoff, 1200);
        addTimeout(refreshFBNativeTopSearchHandoff, 3200);
    } catch (e) {}
};

const fbNativeTopSearchDropdownExists = () => {
    try {
        if (isFBSearchPagePath()) return false;
        return !!document.querySelector([
            'ul[role="grid"][aria-label*="ehdotettu haku" i]',
            'ul[role="grid"][aria-label*="suggested search" i]',
            'li[role="row"]:has(a[href*="__epa__=SEARCH_BOX"])',
            'li[role="row"]:has(a[href*="/search/top/"])',
            'li[role="row"]:has([title*="historiasta" i])',
            'li[role="row"]:has([aria-label*="historiasta" i])',
            'li[role="row"]:has([title*="history" i])',
            'li[role="row"]:has([aria-label*="history" i])'
        ].join(','));
    } catch (e) {
        return false;
    }
};

const activeElementIsNativeTopSearch = () => {
    try {
        const el = document.activeElement;
        if (!el || !el.closest) return false;
        if (el === document.body || el === document.documentElement) return false;
        return !!(
            el.closest('input[placeholder*="Hae Facebookista" i], input[placeholder*="Search Facebook" i], [role="searchbox"], [role="combobox"]') ||
            el.closest('[role="banner"] form[role="search"], [role="banner"] div[role="search"]') ||
            isTopLeftSearchDropdownElement(el)
        );
    } catch (e) {
        return false;
    }
};

const isFBNativeTopSearchActive = () => {
    try {
        if (isFBSearchPagePath()) return false;
        if (performance.now() < __fbNativeTopSearchActiveUntil) return true;
        if (activeElementIsNativeTopSearch()) return true;
        // v53: focus/pointer/input listeners and the mutation router mark this surface when
        // it opens. Do not run a document-wide pack of :has() selectors on every filter tick
        // merely to prove that the dropdown is absent.
    } catch (e) {}
    return false;
};

const setFBInlineStylePausedForNativeSearch = (_active) => {
    // v16: scanners and CSS stay alive.
    // If a previous v14 run left fb-inline-style disabled with media="not all", restore it.
    try {
        const style = document.getElementById('fb-inline-style');
        if (!style) return;
        if (style.hasAttribute('data-fbcleaner-v15-original-media')) {
            const original = style.getAttribute('data-fbcleaner-v15-original-media') || '';
            if (original) style.setAttribute('media', original);
            else style.removeAttribute('media');
            style.removeAttribute('data-fbcleaner-v15-original-media');
        }
        if (style.getAttribute('media') === 'not all') style.removeAttribute('media');
        style.removeAttribute('data-fbcleaner-v14-original-media');
    } catch (e) {}
};

const refreshFBNativeTopSearchHandoff = () => {
    try {
        if (isFBMessengerPath(window.location.href)) {
            document.documentElement?.classList.remove('fb-native-top-search-handoff-v15');
            return false;
        }
        const active = isFBNativeTopSearchActive();
        if (document.documentElement) {
            document.documentElement.classList.toggle('fb-native-top-search-handoff-v15', active);
        }
        setFBInlineStylePausedForNativeSearch(active);
        return active;
    } catch (e) {
        return false;
    }
};

const installFBNativeTopSearchHandoff = () => {
    try {
        // Remove stale active dropdown styles from v9-v11. v15 does not inject any row styling.
        [
            'fb-top-search-dropdown-protect-style-v9',
            'fb-top-search-dropdown-native-guard-v10',
            'fb-top-search-dropdown-native-guard-v11'
        ].forEach((id) => {
            try { const style = document.getElementById(id); if (style) style.remove(); } catch (e) {}
        });

        if (document.documentElement) {
            document.documentElement.classList.remove(
                'fb-top-search-dropdown-active-v9',
                'fb-top-search-dropdown-active-v10',
                'fb-top-search-dropdown-active-v11'
            );
        }

        const removeFBCleanerHardHideFromNativeDropdownNode = (el) => {
            try {
                if (!el || !el.classList || !el.style) return;
                el.classList.remove(
                    'fb-element-banned',
                    'fb-post-banned',
                    'fb-search-banned',
                    'fb-search-dropdown-row-banned',
                    'fb-search-dropdown-row-banned-v9',
                    'fb-post-approved',
                    'fb-search-approved',
                    'fb-search-processed',
                    'fb-post-processed'
                );
                [
                    'display',
                    'visibility',
                    'opacity',
                    'pointer-events',
                    'position',
                    'left',
                    'top',
                    'width',
                    'min-width',
                    'max-width',
                    'height',
                    'min-height',
                    'max-height',
                    'margin',
                    'padding',
                    'overflow',
                    'content-visibility'
                ].forEach(prop => {
                    try { el.style.removeProperty(prop); } catch (e) {}
                });
                el.removeAttribute('data-processed-text');
            } catch (e) {}
        };

        const repairFBTopSearchDropdownOnce = () => {
            try {
                const candidates = document.querySelectorAll([
                    'li[role="row"]',
                    'li[role="row"] *',
                    'a[aria-describedby]',
                    'a[href*="__epa__=SEARCH_BOX"]',
                    'a[href*="/search/top/"]'
                ].join(','));

                candidates.forEach((el) => {
                    try {
                        if (!isTopLeftSearchDropdownElement(el)) return;
                        const row = el.closest && el.closest('li[role="row"]');
                        if (row) removeFBCleanerHardHideFromNativeDropdownNode(row);
                        removeFBCleanerHardHideFromNativeDropdownNode(el);
                    } catch (e) {}
                });
            } catch (e) {}
        };

        const schedulePassiveNativeDropdownRepair = () => {
            // v16: intentionally no-op.
            // The old v15 repair walked every dropdown descendant and removed inline width/height/display,
            // which broke Facebook's native row layout into avatars/black squares. Protection now happens by
            // exempting the native search surface from scanners before they touch it.
            try { refreshFBNativeTopSearchHandoff(); } catch (e) {}
        };

        const maybeNativeSearchInteraction = (event) => {
            try {
                if (isFBMessengerPath(window.location.href)) return;
                const target = event && event.target;
                if (!target || !target.closest) return;
                if (
                    target.closest('input[placeholder*="Hae Facebookista" i], input[placeholder*="Search Facebook" i], [role="searchbox"], [role="combobox"]') ||
                    target.closest('[role="banner"] form[role="search"], [role="banner"] div[role="search"]') ||
                    isTopLeftSearchDropdownElement(target)
                ) {
                    markFBNativeTopSearchActive();
                }
            } catch (e) {}
        };

        onWindowEvent(document, 'focusin', maybeNativeSearchInteraction, true);
        onWindowEvent(document, 'pointerdown', maybeNativeSearchInteraction, true);
        onWindowEvent(document, 'click', maybeNativeSearchInteraction, true);
        onWindowEvent(document, 'input', maybeNativeSearchInteraction, true);
        onWindowEvent(document, 'keydown', maybeNativeSearchInteraction, true);
        onWindowEvent(document, 'focusout', () => {
            if (!isFBMessengerPath(window.location.href)) addTimeout(refreshFBNativeTopSearchHandoff, 250);
        }, true);
        onWindowEvent(document, 'keyup', () => {
            if (!isFBMessengerPath(window.location.href)) addTimeout(refreshFBNativeTopSearchHandoff, 250);
        }, true);
        refreshFBNativeTopSearchHandoff();
    } catch (e) {
        console.log('[FBCleaner] Native search dropdown v15 handoff error: ' + e.message);
    }
};

// Function to get regex blocked words (maintain function signature)
const getRegexBlockedWords = () => regexBlockedWords;

// Function to get allowed URLs (maintain function signature)
const getAllowedUrls = () => allowedUrls;
const isAllowedUrl = (value = '') => {
    if (isFBCentralAllowedURL(value)) return true;
    const text = String(value || '');
    return allowedUrls.some(pattern => testRegexPattern(pattern, text));
};

// v63: internal URL cleanup must not look like a brand-new SPA route to our own history hook.
let __fbInternalHistoryWriteV63 = false;

// Function to clean the current URL
const cleanUrl = () => {
    try {
        if (isNotificationOpenedPostUrl(window.location.href)) return;
        devLog('Cleaning URL parameters');
        const url = new URL(window.location.href);
        let modified = false;

        paramsToDelete.forEach(param => {
            if (url.searchParams.has(param)) {
                url.searchParams.delete(param);
                modified = true;
            }
        });

        if (modified) {
            __fbInternalHistoryWriteV63 = true;
            try {
                window.history.replaceState({}, document.title, url.toString());
            } finally {
                __fbInternalHistoryWriteV63 = false;
            }
            devLog('URL parameters cleaned');
        }
    } catch (e) {
        console.log('Error cleaning URL: ' + e.message);
    }
};

// ===== REDIRECT / IDENTITY HELPERS =====
const normalizeFBText = (value = '') => {
    try {
        return String(value || '')
            .replace(/[\u200B-\u200D\uFEFF]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    } catch (e) {
        return '';
    }
};

const safeDecodeFBValue = (value = '') => {
    try {
        let out = String(value || '');
        for (let i = 0; i < 3; i++) {
            try {
                const decoded = decodeURIComponent(out);
                if (decoded === out) break;
                out = decoded;
            } catch (e) { break; }
        }
        return out
            .replace(/\\u0025/g, '%')
            .replace(/\\u0026/g, '&')
            .replace(/\\u003d/g, '=')
            .replace(/\\u003f/g, '?')
            .replace(/\\u002f/g, '/')
            .replace(/\\\//g, '/')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#034;/g, '"')
            .replace(/&#039;/g, "'");
    } catch (e) {
        return String(value || '');
    }
};

const isSafeWhitelistedPath = (path = window.location.pathname, url = window.location.href) => {
    try {
        const p = String(path || '').toLowerCase();
        const u = String(url || '').toLowerCase();
        return excludedRegexPatterns.some(regex => {
            try {
                regex.lastIndex = 0;
                if (regex.test(p)) return true;
                regex.lastIndex = 0;
                return regex.test(u);
            } catch (e) { return false; }
        });
    } catch (e) {
        return false;
    }
};

// ===== v40: native Stories overlay light-lane =====
// URL-only by design: the light-lane must only activate on /stories and sub-URLs.
// Earlier DOM/aria detection was too broad because Facebook can keep Stories widgets
// mounted on normal pages, which made heavy profile/contact scrubbers bail out there.
const isFBStoriesPath = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const path = String(url.pathname || '').toLowerCase().replace(/\/+$/, '');
        return path === '/stories' || path.startsWith('/stories/');
    } catch (e) {
        const raw = String(inputUrl || '').toLowerCase();
        try {
            const match = raw.match(/facebook\.com(\/[^?#]*)/i);
            const path = match && match[1] ? match[1].replace(/\/+$/, '') : '';
            return path === '/stories' || path.startsWith('/stories/');
        } catch (ignored) {
            return raw.includes('facebook.com/stories/');
        }
    }
};

const isFBStoriesNativeSurface = (inputUrl = window.location.href) => {
    try { return isFBStoriesPath(inputUrl); } catch (e) { return false; }
};

const updateFBStoriesNativeClass = () => {
    try {
        const active = isFBStoriesNativeSurface(window.location.href);
        if (document.documentElement) {
            document.documentElement.classList.toggle('fb-stories-native-surface-v40', active);
        }
        return active;
    } catch (e) {
        return false;
    }
};

const runFBStoriesNativeMaintenance = () => {
    try {
        if (!updateFBStoriesNativeClass()) return false;

        // Keep only the cheap/native-safe pieces alive. This preserves nav hiding and native handoffs,
        // but avoids scanning/crawling the whole animated Stories overlay every interval/mutation.
        try { refreshFBNativeTopSearchHandoff(); } catch (e) {}
        try { runFBNativeTransientMenuMaintenance(); } catch (e) {}
        hideCriticalNavOnly();
        return true;
    } catch (e) {
        return false;
    }
};

const isNotificationNavigationUrl = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        return (
            url.searchParams.has('notif_id') ||
            url.searchParams.has('notif_t') ||
            url.searchParams.get('ref') === 'notif' ||
            /\/(notifications|ilmoitukset)\b/i.test(url.pathname)
        );
    } catch (e) {
        return false;
    }
};

const getSanitizedPathSearchForMatching = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        ['notif_id', 'notif_t', 'ref'].forEach(param => {
            if (param !== 'ref' || url.searchParams.get('ref') === 'notif') {
                url.searchParams.delete(param);
            }
        });
        return normalizeFBText(safeDecodeFBValue(url.pathname + url.search));
    } catch (e) {
        return '';
    }
};

const getFBCentralURLCandidates = (value = '') => {
    const output = [];
    const add = (candidate) => {
        const href = FB_normalizeCentralPolicyURL(candidate);
        if (href && !output.includes(href)) output.push(href);
    };

    const decoded = safeDecodeFBValue(value);
    const raw = String(decoded || '').trim();
    if (!raw) return output;

    try {
        const direct = new URL(raw, window.location.origin);
        if (direct.protocol === 'http:' || direct.protocol === 'https:') {
            add(direct.href);
            if (/facebook\.com$/i.test(direct.hostname) || /\.facebook\.com$/i.test(direct.hostname)) {
                ['u', 'url', 'href', 'target'].forEach(key => {
                    const embedded = direct.searchParams.get(key);
                    if (embedded) add(safeDecodeFBValue(embedded));
                });
            }
        }
    } catch (e) {}

    const urlRegex = /https?:\/\/[^\s"'<>]+/gi;
    let match = null;
    while ((match = urlRegex.exec(raw)) && output.length < 32) add(match[0]);
    return output;
};

const hasFBCentralBlockedURL = (value = '') => {
    const candidates = getFBCentralURLCandidates(value);
    return candidates.some(candidate => FB_centralPolicyCachedVerdict(candidate) === 'block');
};

const isFBCentralAllowedURL = (value = '') => {
    const candidates = getFBCentralURLCandidates(value);
    return candidates.some(candidate => FB_centralPolicyCachedVerdict(candidate) === 'allow');
};

const stripFBCentralAllowedURLSignals = (value = '') => {
    let text = String(value || '');
    const candidates = getFBCentralURLCandidates(text);

    for (const candidate of candidates) {
        if (FB_centralPolicyCachedVerdict(candidate) !== 'allow') continue;
        const variants = new Set([
            candidate,
            safeDecodeFBValue(candidate),
            candidate.replace(/^https?:\/\//i, ''),
            candidate.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
            candidate.replace(/\/$/, '')
        ]);
        for (const variant of variants) {
            if (!variant) continue;
            text = text.split(variant).join(' ');
        }
    }

    return text;
};

const matchesBlockedUrlCandidates = (value = '') => {
    try {
        if (hasFBCentralBlockedURL(value)) return true;
        const decoded = safeDecodeFBValue(value);
        const filteredDecoded = stripFBCentralAllowedURLSignals(decoded);
        const filteredRaw = stripFBCentralAllowedURLSignals(String(value || ''));
        return matchesAnyBlockedUrl(filteredDecoded) || matchesAnyBlockedUrl(filteredRaw);
    } catch (e) {
        return matchesAnyBlockedUrl(value);
    }
};

// Redirects must only use blockedUrls when the *current Facebook URL itself* is blocked.
// External domains inside l.php/u= links, feed descriptions, or post link previews are handled by DOM hiding,
// not by redirecting every Facebook route to home.
const looksLikeDirectFacebookBlockedUrlPattern = (pattern) => {
    try {
        const src = String(pattern && pattern.source || pattern || '').toLowerCase();
        return (
            src.includes('facebook') ||
            src.includes('profile') ||
            src.includes('permalink') ||
            src.includes('story_fbid') ||
            src.includes('pfbid') ||
            src.includes('fbid') ||
            src.includes('posts') ||
            src.includes('photo') ||
            src.includes('photos') ||
            src.includes('video') ||
            src.includes('watch') ||
            src.includes('reel') ||
            src.includes('share') ||
            src.includes('search') ||
            src.includes('friends') ||
            src.includes('notifications') ||
            src.includes('id=')
        );
    } catch (e) {
        return false;
    }
};

const matchesDirectFacebookBlockedUrlForRedirect = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        if (!/facebook\.com$/i.test(url.hostname) && !/\.facebook\.com$/i.test(url.hostname)) return false;

        // Raw/current URL only. Do NOT decode embedded outbound links here.
        const rawCandidates = [
            String(inputUrl || ''),
            url.href,
            url.pathname + url.search,
            url.pathname
        ];

        return blockedUrls.some((pattern) => {
            try {
                if (!looksLikeDirectFacebookBlockedUrlPattern(pattern)) return false;
                return rawCandidates.some(candidate => {
                    try {
                        pattern.lastIndex = 0;
                        return pattern.test(candidate);
                    } catch (e) {
                        return false;
                    }
                });
            } catch (e) {
                return false;
            }
        });
    } catch (e) {
        return false;
    }
};

const currentFBSearchUrlHasBlockedQuery = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        if (!/\/search(?:\/|$)/i.test(url.pathname || '')) return false;

        const qValues = [];
        ['q', 'query', 'keyword'].forEach(param => {
            try {
                const value = url.searchParams.get(param);
                if (value) qValues.push(value);
            } catch (e) {}
        });

        const rawSignal = [
            String(inputUrl || ''),
            url.href,
            url.pathname + url.search,
            ...qValues
        ].join(' ');
        const decodedSignal = safeDecodeFBValue(rawSignal);
        const normalizedSignal = normalizeFBText(decodedSignal);

        return matchesDirectFacebookBlockedUrlForRedirect(url.href) ||
               matchesAnyActiveRegex(normalizedSignal) ||
               matchesBlockedUrlCandidates(decodedSignal) ||
               matchesAnyBlockedFbid(decodedSignal);
    } catch (e) {
        return false;
    }
};

const fbValueHasBlockedFbid = (value = '') => {
    try {
        refreshAccountScopedFilters();
        if (!value || !blockedFbids.length) return false;
        const decoded = safeDecodeFBValue(value);
        return blockedFbids.some(fbid => {
            const id = String(fbid || '').trim();
            return !!id && decoded.includes(id);
        });
    } catch (e) {
        return false;
    }
};

const fbLooksLikeExplicitIdentityCarrier = (value = '') => {
    try {
        const decoded = safeDecodeFBValue(value).toLowerCase();
        return decoded.includes('hovercard') ||
               decoded.includes('profile.php?id=') ||
               decoded.includes('user.php?id=') ||
               decoded.includes('page.php?id=') ||
               decoded.includes('profile_id') ||
               decoded.includes('profileid') ||
               decoded.includes('page_id') ||
               decoded.includes('pageid') ||
               decoded.includes('actor_id') ||
               decoded.includes('actorid') ||
               decoded.includes('entity_id') ||
               decoded.includes('entityid') ||
               decoded.includes('owner_id') ||
               decoded.includes('ownerid') ||
               decoded.includes('user_id') ||
               decoded.includes('userid') ||
               decoded.includes('/messages/t/');
    } catch (e) {
        return false;
    }
};

const fbExplicitIdentityValueHasBlockedFbid = (value = '') => {
    try {
        return fbValueHasBlockedFbid(value) && fbLooksLikeExplicitIdentityCarrier(value);
    } catch (e) {
        return false;
    }
};

const fbElementHasBlockedIdentity = (element) => {
    try {
        if (!element || !element.getAttribute) return false;
        refreshAccountScopedFilters();
        if (!blockedFbids.length) return false;

        const exactAttrs = [
            'data-profileid', 'data-profile-id',
            'data-pageid', 'data-page-id',
            'data-ownerid', 'data-owner-id',
            'data-actorid', 'data-actor-id',
            'data-entityid', 'data-entity-id',
            'data-fbid'
        ];

        for (let i = 0; i < exactAttrs.length; i++) {
            const value = element.getAttribute(exactAttrs[i]);
            if (value && blockedFbids.includes(String(value).trim())) return true;
        }

        const identityAttrs = [
            'href', 'data-hovercard', 'ajaxify', 'data-lynx-uri',
            'data-store', 'data-ft', 'data-testid', 'aria-describedby'
        ];

        for (let i = 0; i < identityAttrs.length; i++) {
            const attr = identityAttrs[i];
            const value = (element.getAttribute(attr) || element[attr] || '');
            if (fbExplicitIdentityValueHasBlockedFbid(value)) return true;
        }
    } catch (e) {}
    return false;
};

const fbScopedDocumentHasBlockedIdentity = (allowScriptScan = false) => {
    try {
        refreshAccountScopedFilters();
        if (!blockedFbids.length) return false;

        const scopedElements = document.querySelectorAll([
            '[data-pagelet="ProfileHeader"] [href]',
            '[data-pagelet="ProfileHeader"] [data-hovercard]',
            '[data-pagelet="ProfileHeader"] [ajaxify]',
            '[data-pagelet="ProfileHeader"] [data-profileid]',
            '[data-pagelet="ProfileHeader"] [data-pageid]',
            '[data-pagelet="ProfileHeader"] [data-fbid]',
            '[data-pagelet="PageHeader"] [href]',
            '[data-pagelet="PageHeader"] [data-hovercard]',
            '[data-pagelet="PageHeader"] [ajaxify]',
            '[data-pagelet="PageHeader"] [data-profileid]',
            '[data-pagelet="PageHeader"] [data-pageid]',
            '[data-pagelet="PageHeader"] [data-fbid]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3 [href]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3 [data-hovercard]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3 [ajaxify]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3 [data-profileid]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3 [data-fbid]',
            'meta[property="al:android:url"]',
            'meta[property="al:ios:url"]',
            'meta[property="og:url"]',
            'meta[content*="profile.php?id="]',
            'meta[content*="page.php?id="]'
        ].join(','));

        for (let i = 0; i < scopedElements.length; i++) {
            const el = scopedElements[i];
            const value = (
                el.content ||
                el.href ||
                el.getAttribute('href') ||
                el.getAttribute('data-hovercard') ||
                el.getAttribute('ajaxify') ||
                el.getAttribute('data-profileid') ||
                el.getAttribute('data-pageid') ||
                el.getAttribute('data-fbid') ||
                el.getAttribute('data-store') ||
                ''
            );

            if (fbValueHasBlockedFbid(value)) return true;
            if (fbElementHasBlockedIdentity(el)) return true;
        }

        // Delayed profile/page script scan from the older working file.
        // This is the part that often exposes numeric FBIDs on vanity/profile routes.
        if (allowScriptScan && isLikelyProfileOrPageRoute()) {
            const scripts = document.querySelectorAll('script[type="application/json"], script[data-content-len]');
            for (let i = 0; i < scripts.length && i < 30; i++) {
                const text = scripts[i].textContent || '';
                if (!text || text.length > 350000) continue;

                const decoded = safeDecodeFBValue(text);

                for (let j = 0; j < blockedFbids.length; j++) {
                    const fbid = String(blockedFbids[j] || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    if (!fbid) continue;

                    const pattern = new RegExp(
                        '(?:profile_id|profileID|profileid|page_id|pageID|pageid|actor_id|actorID|actorid|entity_id|entityID|entityid|user_id|userID|userid|owner_id|ownerID|ownerid|id)[^0-9]{0,80}' +
                        fbid +
                        '|' +
                        fbid +
                        '[^a-zA-Z0-9]{0,80}(?:profile|page|actor|entity|user|owner)',
                        'i'
                    );

                    if (pattern.test(decoded)) return true;
                }
            }
        }
    } catch (e) {}
    return false;
};

const fbClickedTargetHasBlockedIdentity = (anchor) => {
    try {
        if (!anchor) return false;
        if (fbElementHasBlockedIdentity(anchor)) return true;

        const children = anchor.querySelectorAll ? anchor.querySelectorAll([
            '[data-profileid]', '[data-profile-id]',
            '[data-pageid]', '[data-page-id]',
            '[data-ownerid]', '[data-owner-id]',
            '[data-actorid]', '[data-actor-id]',
            '[data-entityid]', '[data-entity-id]',
            '[data-hovercard]', '[ajaxify]', '[data-store]',
            '[data-ft]', '[data-fbid]'
        ].join(',')) : [];

        for (let i = 0; i < children.length && i < 20; i++) {
            if (fbElementHasBlockedIdentity(children[i])) return true;
        }

        let parent = anchor.parentElement;
        let depth = 0;
        while (parent && parent !== document.body && depth < 3) {
            if (parent.matches && parent.matches([
                '[data-profileid]', '[data-profile-id]',
                '[data-pageid]', '[data-page-id]',
                '[data-ownerid]', '[data-owner-id]',
                '[data-actorid]', '[data-actor-id]',
                '[data-entityid]', '[data-entity-id]',
                '[data-hovercard]', '[ajaxify]', '[data-fbid]'
            ].join(','))) {
                if (fbElementHasBlockedIdentity(parent)) return true;
            }
            if (parent.matches && parent.matches('[role="article"], [role="feed"], [role="dialog"], main, [role="main"]')) break;
            parent = parent.parentElement;
            depth++;
        }
    } catch (e) {}
    return false;
};

const isInsideComment = (element) => {
    try {
        if (!element || !element.closest) return false;
        if (typeof isInsideFBActiveCommentOverlay === 'function' && isInsideFBActiveCommentOverlay(element)) return true;
        if (typeof isFBCommentSurfaceElement === 'function' && isFBCommentSurfaceElement(element)) return true;
        if (element.closest('[aria-label*="komment" i], [aria-label*="comment" i], [title*="komment" i], [title*="comment" i], [data-testid*="comment" i]')) return true;

        const article = element.closest('[role="article"]');
        if (article && article.parentElement && article.parentElement.closest('[role="article"]')) return true;

        if (element.closest('ul[role="list"]') && element.closest('[role="dialog"]')) return true;
    } catch (e) {}
    return false;
};

const isPostLikeContentUrl = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const raw = url.href.toLowerCase();
        const path = url.pathname.toLowerCase();
        return /\/(posts|permalink|photos|photo|videos|watch|reel|share)(?:\/|$)/i.test(path) ||
               /\/groups\/[^/]+\/(permalink|posts)\/[^/?#]+/i.test(path) ||
               /(story_fbid|fbid|multi_permalinks|v)=/i.test(url.search) ||
               raw.includes('/story.php');
    } catch (e) {
        return false;
    }
};

// ===== APPROVED BROWSE CACHE =====
// Allows comment/permalink/media pages opened from already-approved feed posts.
// Still lets direct blocked FBID URLs and direct blocked Facebook URLs override the cache.
const APPROVED_BROWSE_CACHE_STORAGE_KEY = 'fbcleaner_approved_browse_cache_v1';
const APPROVED_BROWSE_PENDING_NAV_STORAGE_KEY = 'fbcleaner_approved_browse_pending_nav_v1';
const APPROVED_BROWSE_CACHE_LIMIT = 1250; // MW2 flawless FFA nuke score. Obviously.
const APPROVED_BROWSE_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const APPROVED_BROWSE_PENDING_NAV_TTL_MS = 45 * 1000;
let __approvedBrowseCache = null;
let __approvedBrowseCacheLoadedAt = 0;

const markApprovedBrowsePendingNavigation = () => {
    try {
        sessionStorage.setItem(APPROVED_BROWSE_PENDING_NAV_STORAGE_KEY, String(Date.now()));
    } catch (e) {}
};

const hasFreshApprovedBrowsePendingNavigation = () => {
    try {
        const ts = Number(sessionStorage.getItem(APPROVED_BROWSE_PENDING_NAV_STORAGE_KEY) || 0);
        return !!ts && Date.now() - ts <= APPROVED_BROWSE_PENDING_NAV_TTL_MS;
    } catch (e) {
        return false;
    }
};

const clearApprovedBrowsePendingNavigation = () => {
    try { sessionStorage.removeItem(APPROVED_BROWSE_PENDING_NAV_STORAGE_KEY); } catch (e) {}
};

const getFacebookContentKeys = (inputValue = '') => {
    const keys = new Set();
    const add = (prefix, value) => {
        try {
            const clean = safeDecodeFBValue(String(value || '')).replace(/[\s"'<>]+$/g, '').trim();
            if (clean) keys.add(`${prefix}:${clean}`);
        } catch (e) {}
    };

    try {
        const raw = safeDecodeFBValue(String(inputValue || ''));
        if (!raw) return [];

        let url = null;
        try { url = new URL(raw, window.location.origin); } catch (e) {}

        if (url) {
            const path = url.pathname || '';

            const groupMatch = path.match(/\/groups\/[^/]+\/(?:permalink|posts)\/(\d+)/i);
            if (groupMatch && groupMatch[1]) {
                add('group-post', groupMatch[1]);
                add('post', groupMatch[1]);
            }

            const pathPost = path.match(/\/(?:posts|permalink)\/(pfbid[^/?#]+)/i);
            if (pathPost && pathPost[1]) add('pfbid', pathPost[1]);

            const pathNumericPost = path.match(/\/(?:posts|permalink)\/(\d+)/i);
            if (pathNumericPost && pathNumericPost[1]) add('post', pathNumericPost[1]);

            const reel = path.match(/\/reel\/(\d+)/i);
            if (reel && reel[1]) add('reel', reel[1]);

            const videoPath = path.match(/\/videos\/(\d+)/i);
            if (videoPath && videoPath[1]) add('video', videoPath[1]);

            const params = url.searchParams;
            const addMultiPermalinkValue = (value) => {
                try {
                    safeDecodeFBValue(String(value || ''))
                        .split(/[,.]/)
                        .map(v => v.trim())
                        .filter(Boolean)
                        .forEach(v => {
                            add('multi-permalink', v);
                            add('story', v);
                            add('post', v);
                            add('group-post', v);
                        });
                } catch (e) {}
            };

            ['story_fbid', 'fbid', 'multi_permalinks', 'v'].forEach((name) => {
                const values = params.getAll(name);
                if (!values || !values.length) return;
                values.forEach((value) => {
                    if (!value) return;
                    if (name === 'story_fbid') { add('story', value); add('post', value); }
                    else if (name === 'fbid') { add('fbid', value); add('post', value); }
                    else if (name === 'multi_permalinks') { addMultiPermalinkValue(value); }
                    else if (name === 'v') { add('video', value); }
                });
            });
        }

        const haystack = raw + ' ' + safeDecodeFBValue(raw);
        const regexes = [
            [/\/groups\/[^/"'\s]+\/(?:permalink|posts)\/(\d+)/ig, ['group-post', 'post']],
            [/[?&]story_fbid=([^&#"'\s]+)/ig, ['story', 'post']],
            [/[?&]fbid=([^&#"'\s]+)/ig, ['fbid', 'post']],
            [/[?&]multi_permalinks=([^&#"'\s]+)/ig, ['multi-permalink', 'story', 'post', 'group-post']],
            [/[?&]v=(\d+)/ig, ['video']],
            [/\/(pfbid[^/?#"'\s]+)/ig, ['pfbid']],
            [/\/reel\/(\d+)/ig, ['reel']],
            [/\/videos\/(\d+)/ig, ['video']]
        ];

        regexes.forEach(([regex, prefixes]) => {
            let match;
            regex.lastIndex = 0;
            while ((match = regex.exec(haystack)) !== null) {
                prefixes.forEach(prefix => add(prefix, match[1]));
            }
        });
    } catch (e) {}

    return Array.from(keys);
};

const loadApprovedBrowseCache = () => {
    const now = Date.now();
    if (__approvedBrowseCache && now - __approvedBrowseCacheLoadedAt < 1500) return __approvedBrowseCache;

    const map = new Map();
    try {
        const raw = sessionStorage.getItem(APPROVED_BROWSE_CACHE_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
            parsed.forEach((entry) => {
                if (!entry) return;
                const key = String(entry.key || entry[0] || '');
                const ts = Number(entry.ts || entry[1] || 0);
                if (key && ts && now - ts <= APPROVED_BROWSE_CACHE_TTL_MS) {
                    const old = map.get(key) || 0;
                    if (ts > old) map.set(key, ts);
                }
            });
        }
    } catch (e) {}

    __approvedBrowseCache = map;
    __approvedBrowseCacheLoadedAt = now;
    return map;
};

const saveApprovedBrowseCache = () => {
    try {
        const now = Date.now();
        const map = loadApprovedBrowseCache();
        const entries = Array.from(map.entries())
            .filter(([, ts]) => now - ts <= APPROVED_BROWSE_CACHE_TTL_MS)
            .sort((a, b) => b[1] - a[1])
            .slice(0, APPROVED_BROWSE_CACHE_LIMIT)
            .map(([key, ts]) => ({ key, ts }));

        __approvedBrowseCache = new Map(entries.map(({ key, ts }) => [key, ts]));
        __approvedBrowseCacheLoadedAt = now;
        sessionStorage.setItem(APPROVED_BROWSE_CACHE_STORAGE_KEY, JSON.stringify(entries));
    } catch (e) {}
};

const rememberApprovedContentKeys = (keys) => {
    try {
        if (!keys || !keys.length) return;
        const now = Date.now();
        const map = loadApprovedBrowseCache();
        let changed = false;

        keys.forEach((key) => {
            key = String(key || '').trim();
            if (!key) return;
            if ((map.get(key) || 0) < now) {
                map.set(key, now);
                changed = true;
            }
        });

        if (changed) saveApprovedBrowseCache();
    } catch (e) {}
};

const rememberApprovedSignalForBrowsing = (signal) => {
    try {
        const keys = getFacebookContentKeys(signal);
        if (keys.length) rememberApprovedContentKeys(keys);
    } catch (e) {}
};

const rememberApprovedPostForBrowsing = (post) => {
    try {
        if (!post || !post.classList || !post.classList.contains('fb-post-approved')) return;
        if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) return;

        const signals = [];
        const push = (value) => { if (value) signals.push(String(value)); };
        push(post.getAttribute && post.getAttribute('data-ft'));
        push(post.getAttribute && post.getAttribute('data-store'));
        push(post.getAttribute && post.getAttribute('data-fbcleaner-urlsig'));
        push(post.getAttribute && post.getAttribute('data-fb-urlsig'));

        const nodes = post.querySelectorAll ? Array.from(post.querySelectorAll('a[href], [data-ft], [data-store], [data-fbcleaner-urlsig], [data-fb-urlsig], [ajaxify], [data-hovercard]')).slice(0, 140) : [];
        nodes.forEach((node) => {
            push(node.href || '');
            push(node.getAttribute('href') || '');
            push(node.getAttribute('data-ft') || '');
            push(node.getAttribute('data-store') || '');
            push(node.getAttribute('data-fbcleaner-urlsig') || '');
            push(node.getAttribute('data-fb-urlsig') || '');
            push(node.getAttribute('ajaxify') || '');
            push(node.getAttribute('data-hovercard') || '');
        });

        const keys = new Set();
        signals.forEach((signal) => getFacebookContentKeys(signal).forEach(key => keys.add(key)));
        rememberApprovedContentKeys(Array.from(keys));
    } catch (e) {}
};

const currentUrlIsApprovedForBrowsing = (inputUrl = window.location.href) => {
    try {
        const keys = getFacebookContentKeys(inputUrl);
        if (!keys.length) return false;
        const map = loadApprovedBrowseCache();
        const now = Date.now();

        const cached = keys.some((key) => {
            const ts = map.get(key) || 0;
            return ts && now - ts <= APPROVED_BROWSE_CACHE_TTL_MS;
        });
        if (cached) return true;

        // Some FB comment buttons open /groups/<id>/?multi_permalinks=<postid>
        // through React/modal plumbing where the clicked target does not expose a useful href.
        // If the click came from an already-approved post moments ago, bless this new
        // post-like URL once, cache its canonical keys, and then clear the pending pass.
        if (hasFreshApprovedBrowsePendingNavigation() && isPostLikeContentUrl(inputUrl)) {
            rememberApprovedContentKeys(keys);
            clearApprovedBrowsePendingNavigation();
            return true;
        }

        return false;
    } catch (e) {
        return false;
    }
};

const approveCurrentApprovedBrowseSurface = () => {
    try {
        if (!currentUrlIsApprovedForBrowsing(window.location.href)) return false;

        const selectors = [
            '[role="dialog"] [role="article"]',
            '[role="article"]',
            'div[data-pagelet^="FeedUnit_"]',
            'div[data-pagelet^="TimelineFeedUnit_"]',
            'div[data-ad-rendering-role="story_message"]',
            'div[data-ad-preview="message"]',
            'div[data-ad-comet-preview="message"]',
            '[data-pagelet="MediaViewer_Sidebar"]',
            '[data-pagelet="TahoeRightRail"]',
            '[data-pagelet="MediaViewerPhoto"]',
            'div.x1iyjqo2.x1vjfegm'
        ].join(',');

        let approvedCount = 0;
        document.querySelectorAll(selectors).forEach((el) => {
            if (!el || !el.classList) return;
            if (el.classList.contains('fb-post-banned') || el.classList.contains('fb-element-banned')) return;
            el.classList.add('fb-post-approved', 'fb-approved-browse-surface', 'fb-post-processed');
            el.classList.remove('fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-post-screening-v47', 'fb-post-resume-screening-v60');
            approvedCount++;
        });

        if (approvedCount > 0) devLog(`Approved ${approvedCount} cached browse surface nodes`);
        return true;
    } catch (e) {
        return false;
    }
};

let lastVanityUrl = '';
let vanityCheckCount = 0;

const checkVanityProfileFBID = () => {
    try {
        refreshAccountScopedFilters();
        if (isRedirecting) return;

        const currentUrlFull = window.location.href;
        if (isFBNoPostScanUrl(currentUrlFull) || isFBCommentUrl(currentUrlFull)) return;
        const currentUrl = currentUrlFull.split('?')[0];
        const currentPath = window.location.pathname.toLowerCase();

        if (isSafeWhitelistedPath(currentPath, currentUrlFull)) return;
        if (currentPath === '/' || currentPath.includes('/home.php') || currentPath.includes('/search/')) {
            vanityCheckCount = 151;
            return;
        }

        if (currentUrl !== lastVanityUrl) {
            lastVanityUrl = currentUrl;
            vanityCheckCount = 0;
        }

        if (currentUrl === lastVanityUrl && vanityCheckCount > 150) return;
        vanityCheckCount++;

        // Direct numeric FBIDs and explicit entity carriers must always win,
        // including after SPA navigation. The deeper scan is restricted to
        // profile/page routes so comments/posts do not inherit random IDs.
        if (fbValueHasBlockedFbid(currentUrlFull)) {
            triggerRedirect('blocked numeric FBID in current URL');
            return;
        }

        // If this post/media/permalink was opened from an already-approved feed card,
        // do not let hydrated sidebar/comment/profile identity soup re-trigger redirects.
        if (currentUrlIsApprovedForBrowsing(currentUrlFull)) return;

        if (fbScopedDocumentHasBlockedIdentity(vanityCheckCount >= 2)) {
            // Positive numeric identity resolution on the actual profile route:
            // remember its vanity alias so future search cards can be blocked cheaply.
            rememberFBCurrentVanityProfileAsBlocked(currentUrlFull);
            triggerRedirect('blocked numeric FBID in scoped page identity');
            return;
        }
    } catch(e) {}
};

const isLikelyProfileOrPageRoute = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const path = url.pathname.toLowerCase();
        if (path === '/' || path === '/home.php') return false;
        if (/\/(posts|permalink|photos|photo|videos|watch|reel|share|groups|events|marketplace|messages|messenger|notifications|search|stories|friends|gaming|settings|help)(?:\/|$)/i.test(path)) return false;
        if (url.searchParams.has('comment_id') || url.searchParams.has('reply_comment_id') || url.searchParams.has('focused_comment_id')) return false;
        if (/(story_fbid|fbid|multi_permalinks|v)=/i.test(url.search)) return false;
        return path === '/profile.php' || /^\/[a-z0-9_.-]+\/?$/i.test(path);
    } catch (e) {
        return false;
    }
};

const urlPathOrTitleHasBlockedTerms = (inputUrl = window.location.href) => {
    try {
        const raw = getSanitizedPathSearchForMatching(inputUrl);
        const spaced = raw.replace(/[\.\,\-\=\!\?\+\_\@\/]+/g, ' ');
        const compact = raw.replace(/[\.\,\-\=\!\?\+\_\s\@\/]+/g, '');
        const title = normalizeFBText(document.title || '');

        if (matchesAnyActiveRegex(raw) || matchesAnyActiveRegex(spaced) || matchesAnyActiveRegex(title)) return true;

        // Helps with names like first.last.5 or first-last where the regex is plain /first/i.
        return regexBlockedWords.some(regex => {
            try {
                regex.lastIndex = 0;
                return regex.test(compact);
            } catch (e) { return false; }
        });
    } catch (e) {
        return false;
    }
};

// ===== SCOPED OPEN SHADOW DOM TEXT HELPERS =====
// Purposefully narrow: open Shadow DOM may contribute TEXT to word/phrase scanners,
// but never FBID/URL identity signals. Performance version avoids duplicate parent/child
// text aggregation and uses capped TreeWalkers instead of broad querySelectorAll('*') crawls.
const FB_SHADOW_TEXT_SELECTOR = [
    'span[dir="auto"]',
    'div[dir="auto"]',
    'h1', 'h2', 'h3', 'h4',
    '[data-ad-comet-preview="message"]',
    '[data-ad-preview="message"]',
    '[data-ad-rendering-role="story_message"]',
    'p',
    'span',
    'div'
].join(',');

const FB_PROFILE_HEADER_PROTECT_SELECTOR = [
    '[data-pagelet="ProfileHeader"]',
    '[data-pagelet="PageHeader"]',
    '[data-pagelet="ProfileActions"]',
    'h1',
    'svg[role="img"][style*="168px"]',
    'a[aria-label][href*="/photo/?fbid="]',
    'a[href*="/friends_all/"]',
    'a[href*="/friends_mutual/"]',
    '[role="button"][aria-label="Kaverit"]',
    '[role="button"][aria-label="Friends"]',
    '[role="button"][aria-label="Lähetä viesti"]',
    '[role="button"][aria-label="Message"]',
    '[aria-label="Profiilikuvan toiminnot"]',
    '[aria-label="Profile picture actions"]',
    '[aria-label="Muokkaa kansikuvaa"]',
    '[aria-label="Edit cover photo"]',
    'a[aria-label="Lisää tarinaan"]',
    'a[aria-label="Add to story"]',
    'a[aria-label="Muokkaa profiilia"]',
    'a[aria-label="Edit profile"]'
].join(',');

const __fbRestrictedWordsChecked = new WeakSet();
const __fbRestrictedPhraseHeadersChecked = new WeakSet();

const shadowTextOptions = (options = {}) => ({
    maxHostSearchNodes: options.maxHostSearchNodes ?? 160,
    maxShadowHosts: options.maxShadowHosts ?? 8,
    maxShadowNodes: options.maxShadowNodes ?? 70,
    maxTextNodes: options.maxTextNodes ?? 90,
    maxNestedHosts: options.maxNestedHosts ?? 4,
    maxChars: options.maxChars ?? 8000,
    maxDepth: options.maxDepth ?? 1,
    includeAttributes: options.includeAttributes === true,
    selector: options.selector || FB_SHADOW_TEXT_SELECTOR
});

const isProfileHeaderProtectedArea = (element) => {
    try {
        return !!(
            element &&
            element.nodeType === 1 &&
            (
                (element.matches && element.matches(FB_PROFILE_HEADER_PROTECT_SELECTOR)) ||
                (element.closest && element.closest(FB_PROFILE_HEADER_PROTECT_SELECTOR)) ||
                (element.querySelector && element.querySelector(FB_PROFILE_HEADER_PROTECT_SELECTOR))
            )
        );
    } catch (e) {
        return false;
    }
};

const isShadowTextUsableElement = (element) => {
    try {
        if (!element || element.nodeType !== 1) return false;
        if (element.matches && element.matches('script, style, template, noscript, meta, link')) return false;
        if (element.hidden || (element.getAttribute && element.getAttribute('aria-hidden') === 'true')) return false;
        if (element.closest && element.closest('[hidden], [aria-hidden="true"], script, style, template, noscript')) return false;
        if (isInsideComment(element)) return false;
        return true;
    } catch (e) {
        return false;
    }
};

const collectTextInsideOpenShadowRoot = (shadowRoot, options = {}, depth = 0, seenRoots) => {
    try {
        const opts = shadowTextOptions(options);
        if (!shadowRoot || depth > opts.maxDepth) return '';
        if (!seenRoots) seenRoots = new WeakSet();
        try {
            if (seenRoots.has(shadowRoot)) return '';
            seenRoots.add(shadowRoot);
        } catch (e) {}

        let text = '';
        let textNodes = 0;

        const push = (value) => {
            if (!value || text.length >= opts.maxChars) return;
            text += ' ' + String(value).slice(0, Math.max(0, opts.maxChars - text.length));
        };

        try {
            const walker = document.createTreeWalker(
                shadowRoot,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode(node) {
                        if (textNodes >= opts.maxTextNodes) return NodeFilter.FILTER_REJECT;
                        const value = node && node.nodeValue ? node.nodeValue.trim() : '';
                        if (!value) return NodeFilter.FILTER_REJECT;
                        const parent = node.parentElement || node.parentNode;
                        if (!isShadowTextUsableElement(parent)) return NodeFilter.FILTER_REJECT;
                        return NodeFilter.FILTER_ACCEPT;
                    }
                }
            );
            let node;
            while ((node = walker.nextNode()) && text.length < opts.maxChars && textNodes < opts.maxTextNodes) {
                textNodes++;
                push(node.nodeValue);
            }
        } catch (e) {}

        // Attribute text is opt-in and should only be used in narrow UI/button contexts.
        if (opts.includeAttributes && shadowRoot.querySelectorAll && text.length < opts.maxChars) {
            try {
                const attrMatches = shadowRoot.querySelectorAll('[aria-label], [title], img[alt]');
                for (let i = 0; i < attrMatches.length && i < opts.maxShadowNodes && text.length < opts.maxChars; i++) {
                    const el = attrMatches[i];
                    if (!isShadowTextUsableElement(el)) continue;
                    push((el.getAttribute && el.getAttribute('aria-label')) || '');
                    push((el.getAttribute && el.getAttribute('title')) || '');
                    push((el.getAttribute && el.getAttribute('alt')) || '');
                }
            } catch (e) {}
        }

        // Support nested open shadow roots, but keep it tiny. Facebook pages are already spicy enough.
        if (depth < opts.maxDepth && shadowRoot.querySelectorAll && text.length < opts.maxChars) {
            try {
                const walker = document.createTreeWalker(shadowRoot, NodeFilter.SHOW_ELEMENT);
                let el;
                let scanned = 0;
                let hosts = 0;
                while ((el = walker.nextNode()) && scanned < opts.maxHostSearchNodes && hosts < opts.maxNestedHosts && text.length < opts.maxChars) {
                    scanned++;
                    if (el && el.shadowRoot) {
                        hosts++;
                        push(collectTextInsideOpenShadowRoot(el.shadowRoot, opts, depth + 1, seenRoots));
                    }
                }
            } catch (e) {}
        }

        return text;
    } catch (e) {
        return '';
    }
};

const collectOpenShadowTextScoped = (root, options = {}) => {
    try {
        if (!root || root.nodeType !== 1) return '';
        const opts = shadowTextOptions(options);
        let text = '';
        let scanned = 0;
        let hosts = 0;

        const push = (value) => {
            if (!value || text.length >= opts.maxChars) return;
            text += ' ' + String(value).slice(0, Math.max(0, opts.maxChars - text.length));
        };

        if (root.shadowRoot) {
            hosts++;
            push(collectTextInsideOpenShadowRoot(root.shadowRoot, opts));
        }

        if (hosts >= opts.maxShadowHosts || text.length >= opts.maxChars) return text;

        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
            let el;
            while ((el = walker.nextNode()) && scanned < opts.maxHostSearchNodes && hosts < opts.maxShadowHosts && text.length < opts.maxChars) {
                scanned++;
                if (el && el.shadowRoot) {
                    hosts++;
                    push(collectTextInsideOpenShadowRoot(el.shadowRoot, opts));
                }
            }
        } catch (e) {}

        return text;
    } catch (e) {
        return '';
    }
};

const collectLightAndOpenShadowTextScoped = (root, lightText = '', options = {}) => {
    try {
        return normalizeFBText(String(lightText || '') + ' ' + collectOpenShadowTextScoped(root, options));
    } catch (e) {
        return normalizeFBText(lightText || '');
    }
};

const querySelectorAllOpenShadowScoped = (root, selector, options = {}) => {
    const results = [];
    const seen = new WeakSet();
    const add = (el) => {
        try {
            if (!el || seen.has(el)) return;
            seen.add(el);
            results.push(el);
        } catch (e) {}
    };

    try {
        if (!root || !selector) return results;
        const opts = shadowTextOptions(options);
        const maxNodes = options.maxNodes ?? 80;

        const scanRoot = (scanRootValue, depth) => {
            if (!scanRootValue || depth > opts.maxDepth || results.length >= maxNodes) return;
            try {
                if (scanRootValue.nodeType === 1 && scanRootValue.matches && scanRootValue.matches(selector)) add(scanRootValue);
            } catch (e) {}
            try {
                if (scanRootValue.querySelectorAll) {
                    const matches = scanRootValue.querySelectorAll(selector);
                    for (let i = 0; i < matches.length && results.length < maxNodes; i++) add(matches[i]);
                }
            } catch (e) {}
            try {
                const walker = document.createTreeWalker(scanRootValue, NodeFilter.SHOW_ELEMENT);
                let el;
                let scanned = 0;
                let hosts = 0;
                while ((el = walker.nextNode()) && scanned < opts.maxHostSearchNodes && hosts < opts.maxShadowHosts && results.length < maxNodes) {
                    scanned++;
                    if (el && el.shadowRoot) {
                        hosts++;
                        scanRoot(el.shadowRoot, depth + 1);
                    }
                }
            } catch (e) {}
            try {
                if (scanRootValue.shadowRoot) scanRoot(scanRootValue.shadowRoot, depth + 1);
            } catch (e) {}
        };

        scanRoot(root, 0);
    } catch (e) {}
    return results;
};

const collectScopedText = (root, maxNodes = 120) => {
    try {
        if (!root || !root.querySelectorAll) return '';
        const nodes = Array.from(root.querySelectorAll([
            'span[dir="auto"]',
            'div[dir="auto"]',
            'h1', 'h2', 'h3', 'h4',
            '[data-ad-comet-preview="message"]',
            '[data-ad-preview="message"]',
            '[data-ad-rendering-role="story_message"]',
            '[aria-label]',
            '[title]'
        ].join(','))).slice(0, maxNodes);

        let text = '';
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (isInsideComment(node)) continue;
            text += ' ' + (node.textContent || '');
            text += ' ' + ((node.getAttribute && node.getAttribute('aria-label')) || '');
            text += ' ' + ((node.getAttribute && node.getAttribute('title')) || '');
        }
        return text;
    } catch (e) {
        return '';
    }
};

const currentProfileOrPageHasBlockedIdentityOrTerms = () => {
    try {
        // Excluded/self/family-safe profile routes must never be redirected by broad
        // profile-header/title/metadata regex checks. Direct blocked FBID/current-URL
        // checks happen earlier in handleRedirects/checkVanityProfileFBID.
        if (isSafeWhitelistedPath(window.location.pathname, window.location.href)) return false;

        // Strictly header/title/url only. Do NOT scan ProfileTimeline/ProfileTilesFeed here,
        // because normal profile posts can contain banned terms and would otherwise redirect almost every profile.
        const areas = Array.from(document.querySelectorAll([
            '[data-pagelet="ProfileHeader"]',
            '[data-pagelet="PageHeader"]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3'
        ].join(','))).slice(0, 8);

        for (let i = 0; i < areas.length; i++) {
            const area = areas[i];
            const signalParts = [collectScopedText(area, 80)];

            const signalNodes = area.querySelectorAll ? area.querySelectorAll('a[href], [data-hovercard], [ajaxify], [data-profileid], [data-pageid], [data-fbid], [data-store], [aria-label], [title]') : [];
            for (let j = 0; j < signalNodes.length && j < 80; j++) {
                const el = signalNodes[j];
                if (fbElementHasBlockedIdentity(el)) return true;
                signalParts.push(el.href || '');
                signalParts.push(el.getAttribute('href') || '');
                signalParts.push(el.getAttribute('data-hovercard') || '');
                signalParts.push(el.getAttribute('ajaxify') || '');
                signalParts.push(el.getAttribute('data-profileid') || '');
                signalParts.push(el.getAttribute('data-pageid') || '');
                signalParts.push(el.getAttribute('data-fbid') || '');
                signalParts.push(el.getAttribute('data-store') || '');
                signalParts.push(el.getAttribute('aria-label') || '');
                signalParts.push(el.getAttribute('title') || '');
            }

            const signal = signalParts.join(' ');
            if (matchesAnyActiveRegex(signal) || matchesAnyBlockedFbid(signal)) return true;
            if (matchesDirectFacebookBlockedUrlForRedirect(signal)) return true;
        }

        // Metadata is okay for profile/page redirect because it represents the current page identity,
        // not random timeline/feed content.
        const metas = document.querySelectorAll('meta[property="og:title"], meta[property="og:url"], meta[property="al:android:url"], meta[property="al:ios:url"], meta[name="description"], title');
        for (let i = 0; i < metas.length; i++) {
            const el = metas[i];
            const value = el.content || el.textContent || '';
            if (matchesAnyActiveRegex(value) || fbExplicitIdentityValueHasBlockedFbid(value)) return true;
            if (matchesDirectFacebookBlockedUrlForRedirect(value)) return true;
        }
    } catch (e) {}
    return false;
};

// ===== v59: CANONICAL SPA ROUTE RUNTIME =====
// Facebook is a long-lived document. Treat URL transitions as lifecycle boundaries so delayed
// work from an older route cannot wake up against the new route's DOM.
const FB_SPA_RUNTIME = {
    currentUrl: '',
    routeKey: '',
    generation: 0,
    initialized: false,
    transitionPending: false
};

const getFBRouteKey = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);

        // v63: parameters BraveFox itself strips are not navigation boundaries. Ignoring
        // them here prevents harmless tracking/state cleanup from resetting SPA generation,
        // profile screening and hydration state while the user is simply scrolling.
        try {
            paramsToDelete.forEach(param => url.searchParams.delete(param));
        } catch (e) {}

        // v66: on designated protected Page surfaces, Facebook mutates query/hash state during
        // ordinary timeline hydration. That is not a navigation boundary and must not reset
        // BraveFox route-bound state or re-run Page prehide/profile-screening lifecycle work.
        if (isCurrentSpecificUrlSurface(url.href)) {
            const path = String(url.pathname || '/').replace(/\/+$/, '') || '/';
            return path;
        }

        return `${url.pathname || '/'}${url.search || ''}${url.hash || ''}`;
    } catch (e) {
        return String(inputUrl || '');
    }
};

const getFBProfileRouteKey = (inputUrl = window.location.href) => getFBRouteKey(inputUrl);

const getFBSpaGeneration = () => FB_SPA_RUNTIME.generation;

const isFBSpaGenerationCurrent = (generation) => {
    try {
        return generation === FB_SPA_RUNTIME.generation && !__fbCleanupRan;
    } catch (e) {
        return false;
    }
};

const initializeFBSPARuntime = () => {
    try {
        FB_SPA_RUNTIME.currentUrl = window.location.href;
        FB_SPA_RUNTIME.routeKey = getFBRouteKey(window.location.href);
        FB_SPA_RUNTIME.generation = 1;
        FB_SPA_RUNTIME.initialized = true;
        FB_SPA_RUNTIME.transitionPending = false;
    } catch (e) {
        FB_SPA_RUNTIME.currentUrl = '';
        FB_SPA_RUNTIME.routeKey = '';
        FB_SPA_RUNTIME.generation = 1;
        FB_SPA_RUNTIME.initialized = true;
        FB_SPA_RUNTIME.transitionPending = false;
    }
};

initializeFBSPARuntime();

// ===== v52: non-allowlisted profile screening veil =====
// Explicitly allowlisted/self/family profile routes remain immediate. Every other profile/page
// route is covered with a lightweight white veil while the existing identity/URL/header filters
// get three clean hydration passes plus one bounded deep identity scan. The veil fails open after a short window.
const FB_PROFILE_SCREENING = {
    routeKey: '',
    completedRouteKey: '',
    startedAt: 0,
    cleanPasses: 0,
    timerPending: false,
    timerGeneration: 0,
    deepScanDone: false
};

const isExplicitlyAllowedProfileRoute = (inputUrl = window.location.href) => {
    try {
        if (isFBProfileUrlIsolatedForCurrentAccount(inputUrl)) return false;
        if (isFBTrustedProfileRoute(inputUrl)) return true;
        const url = new URL(inputUrl, window.location.origin);
        return isSafeWhitelistedPath(url.pathname, url.href);
    } catch (e) {
        return isSafeWhitelistedPath('', inputUrl);
    }
};

const shouldScreenCurrentProfile = (inputUrl = window.location.href) => {
    try {
        // Exact supported pages already have the stricter specific-URL no-glimpse lane.
        // Stacking the full-page profile veil on top only creates a second competing gate.
        if (isCurrentSpecificUrlSurface(inputUrl)) return false;
        return isLikelyProfileOrPageRoute(inputUrl) && !isExplicitlyAllowedProfileRoute(inputUrl);
    } catch (e) {
        return false;
    }
};

const positionFBProfileScreeningOverlayV60 = (overlay) => {
    try {
        if (!overlay?.style) return;
        const main = document.querySelector('[role="main"], main');
        let left = 0;
        let top = 56;
        let width = Math.max(1, window.innerWidth || document.documentElement?.clientWidth || 1);
        let height = Math.max(1, (window.innerHeight || document.documentElement?.clientHeight || 1) - top);

        if (main?.getBoundingClientRect) {
            const rect = main.getBoundingClientRect();
            if (rect.width > 120 && rect.height > 80) {
                const viewportWidth = window.innerWidth || document.documentElement?.clientWidth || Math.ceil(rect.right);
                const viewportHeight = window.innerHeight || document.documentElement?.clientHeight || Math.ceil(rect.bottom);
                left = Math.max(0, Math.floor(rect.left));
                top = Math.max(56, Math.floor(rect.top));
                const right = Math.min(viewportWidth, Math.ceil(rect.right));
                const bottom = Math.min(viewportHeight, Math.ceil(rect.bottom));
                width = Math.max(1, right - left);
                height = Math.max(1, bottom - top);
            }
        }

        overlay.style.setProperty('left', `${left}px`, 'important');
        overlay.style.setProperty('top', `${top}px`, 'important');
        overlay.style.setProperty('width', `${width}px`, 'important');
        overlay.style.setProperty('height', `${height}px`, 'important');
        overlay.style.removeProperty('right');
        overlay.style.removeProperty('bottom');
        overlay.style.removeProperty('inset');
    } catch (e) {}
};

const ensureFBProfileScreeningOverlay = () => {
    try {
        let overlay = document.getElementById('fb-profile-screening-overlay-v44');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'fb-profile-screening-overlay-v44';
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.cssText = [
                'position:fixed',
                'z-index:2147483647',
                'display:block',
                'visibility:visible',
                'background:#ffffff',
                'background-color:#ffffff',
                'pointer-events:auto',
                'opacity:1',
                'transition:none',
                'animation:none',
                'mix-blend-mode:normal',
                'filter:none',
                'backdrop-filter:none',
                'isolation:isolate',
                'transform:translateZ(0)',
                'backface-visibility:hidden',
                'contain:strict',
                'cursor:progress',
                'overscroll-behavior:contain',
                'color-scheme:light'
            ].join(';') + ';';
            overlay.style.setProperty('background', '#ffffff', 'important');
            overlay.style.setProperty('background-color', '#ffffff', 'important');
            overlay.style.setProperty('opacity', '1', 'important');
            overlay.style.setProperty('visibility', 'visible', 'important');
            overlay.style.setProperty('transition', 'none', 'important');
            overlay.style.setProperty('z-index', '2147483647', 'important');
        }
        positionFBProfileScreeningOverlayV60(overlay);
        if (!overlay.isConnected) (document.documentElement || document.body).appendChild(overlay);
        return overlay;
    } catch (e) {
        return null;
    }
};

const releaseFBProfileScreeningOverlay = () => {
    try {
        const overlay = document.getElementById('fb-profile-screening-overlay-v44');
        if (overlay) overlay.remove();
    } catch (e) {}
};

const isFBProfileIdentityHydrated = () => {
    try {
        if (document.querySelector('[data-pagelet="ProfileHeader"], [data-pagelet="PageHeader"], [data-pagelet="ProfileActions"], [role="main"] h1')) {
            return true;
        }
        const title = fbNotifNorm(document.title || '');
        return !!title && !/^(facebook|log in|kirjaudu|loading|ladataan)(?:\s*[-|].*)?$/.test(title);
    } catch (e) {
        return false;
    }
};

// v59.1: vanity-route identity resolution. A SPA profile can become visually hydrated
// before Facebook exposes the destination user's numeric FBID in the DOM. Do not treat a
// generic h1/ProfileHeader as sufficient proof for a vanity route; wait for an identity
// carrier that actually belongs to the current profile route. This specifically closes the
// left-click SPA gap where refresh exposes the FBID but in-place navigation used to release
// the profile veil too early.
const isFBCurrentVanityProfileRoute = (inputUrl = window.location.href) => {
    try {
        const url = new URL(inputUrl, window.location.origin);
        const path = String(url.pathname || '/').replace(/\/+$/, '').toLowerCase();
        return path !== '/profile.php' && /^\/[a-z0-9_.-]+$/i.test(path);
    } catch (e) {
        return false;
    }
};

const fbCurrentVanityProfileIdentityResolved = (inputUrl = window.location.href) => {
    try {
        if (!isFBCurrentVanityProfileRoute(inputUrl)) return true;
        refreshAccountScopedFilters();
        if (!blockedFbids.length) return true;

        const url = new URL(inputUrl, window.location.origin);
        const targetPath = String(url.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
        const inspected = new WeakSet();

        const inspectNode = (node) => {
            try {
                if (!node || node.nodeType !== 1 || inspected.has(node)) return false;
                inspected.add(node);

                const exactAttrs = [
                    'data-profileid', 'data-profile-id',
                    'data-pageid', 'data-page-id',
                    'data-ownerid', 'data-owner-id',
                    'data-actorid', 'data-actor-id',
                    'data-entityid', 'data-entity-id',
                    'data-fbid'
                ];
                for (let i = 0; i < exactAttrs.length; i++) {
                    const value = node.getAttribute?.(exactAttrs[i]) || '';
                    if (value && blockedFbids.includes(String(value).trim())) return true;
                }

                const identityAttrs = [
                    'href', 'data-hovercard', 'ajaxify', 'data-lynx-uri',
                    'data-store', 'data-ft', 'data-testid', 'aria-describedby'
                ];
                for (let i = 0; i < identityAttrs.length; i++) {
                    const value = node.getAttribute?.(identityAttrs[i]) || node[identityAttrs[i]] || '';
                    if (fbExplicitIdentityValueHasBlockedFbid(value)) return true;
                }

                return false;
            } catch (e) {
                return false;
            }
        };

        // Prefer actual self-profile links for the current vanity route. Their ancestor
        // shells often receive the numeric identity attributes only after React hydration.
        const selfLinks = document.querySelectorAll([
            `a[href*="${targetPath}"]`,
            '[data-pagelet="ProfileHeader"] a[href]',
            '[data-pagelet="PageHeader"] a[href]'
        ].join(','));

        for (let i = 0; i < selfLinks.length && i < 120; i++) {
            const link = selfLinks[i];
            try {
                const href = String(link.href || link.getAttribute?.('href') || '');
                const parsed = new URL(href, window.location.origin);
                const linkPath = String(parsed.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
                if (linkPath !== targetPath) continue;
            } catch (e) {
                continue;
            }

            if (inspectNode(link)) return true;

            let shell = link.parentElement;
            for (let depth = 0; shell && depth < 10; depth++, shell = shell.parentElement) {
                if (inspectNode(shell)) return true;
                if (shell.matches?.('[role="main"], main, [data-pagelet="ProfileHeader"], [data-pagelet="PageHeader"], [data-pagelet="ProfileActions"]')) break;
            }
        }

        // Current-profile metadata can be updated independently of the visible header.
        const metadata = document.querySelectorAll([
            'link[rel="canonical"]',
            'meta[property="og:url"]',
            'meta[property="al:android:url"]',
            'meta[property="al:ios:url"]',
            'meta[content*="profile.php?id="]',
            'meta[content*="page.php?id="]'
        ].join(','));

        for (let i = 0; i < metadata.length && i < 20; i++) {
            if (inspectNode(metadata[i])) return true;
        }

        // Finally inspect the known profile identity surfaces themselves. This is intentionally
        // bounded to profile/header containers instead of opening a document-wide FBID scan.
        const identitySurfaces = document.querySelectorAll([
            '[data-pagelet="ProfileHeader"]',
            '[data-pagelet="PageHeader"]',
            '[data-pagelet="ProfileActions"]'
        ].join(','));
        for (let i = 0; i < identitySurfaces.length && i < 8; i++) {
            const surface = identitySurfaces[i];
            if (inspectNode(surface)) return true;
            const nodes = surface.querySelectorAll?.('[data-profileid], [data-profile-id], [data-pageid], [data-page-id], [data-fbid], [data-ownerid], [data-actorid], [data-entityid], [data-hovercard], [ajaxify], a[href]') || [];
            for (let j = 0; j < nodes.length && j < 160; j++) {
                if (inspectNode(nodes[j])) return true;
            }
        }

        return false;
    } catch (e) {
        return false;
    }
};

const scheduleFBProfileScreeningPass = (delay = 180) => {
    try {
        const expectedGeneration = getFBSpaGeneration();
        if (FB_PROFILE_SCREENING.timerPending && FB_PROFILE_SCREENING.timerGeneration === expectedGeneration) return;
        FB_PROFILE_SCREENING.timerPending = true;
        FB_PROFILE_SCREENING.timerGeneration = expectedGeneration;
        const expectedRoute = FB_PROFILE_SCREENING.routeKey;
        addTimeout(() => {
            if (FB_PROFILE_SCREENING.timerGeneration === expectedGeneration) FB_PROFILE_SCREENING.timerPending = false;
            if (!isFBSpaGenerationCurrent(expectedGeneration)) return;
            if (expectedRoute !== getFBProfileRouteKey()) {
                updateFBProfileScreening(true);
                return;
            }
            evaluateFBProfileScreening();
        }, delay);
    } catch (e) {}
};

const evaluateFBProfileScreening = () => {
    try {
        const currentUrl = window.location.href;
        const routeKey = getFBProfileRouteKey(currentUrl);

        if (!shouldScreenCurrentProfile(currentUrl)) {
            releaseFBProfileScreeningOverlay();
            return false;
        }

        if (routeKey !== FB_PROFILE_SCREENING.routeKey) {
            FB_PROFILE_SCREENING.routeKey = routeKey;
            FB_PROFILE_SCREENING.completedRouteKey = '';
            FB_PROFILE_SCREENING.startedAt = Date.now();
            FB_PROFILE_SCREENING.cleanPasses = 0;
            FB_PROFILE_SCREENING.deepScanDone = false;
        }

        // Screening is terminal for the current route. Without this guard every normal
        // filter tick recreated the white veil immediately after a successful release.
        if (FB_PROFILE_SCREENING.completedRouteKey === routeKey) {
            releaseFBProfileScreeningOverlay();
            return false;
        }

        ensureFBProfileScreeningOverlay();
        refreshAccountScopedFilters();

        const elapsed = Date.now() - FB_PROFILE_SCREENING.startedAt;
        let deepIdentityBlocked = false;
        if (elapsed >= 450 && !FB_PROFILE_SCREENING.deepScanDone) {
            FB_PROFILE_SCREENING.deepScanDone = true;
            deepIdentityBlocked = fbScopedDocumentHasBlockedIdentity(true);
        }

        const blocked =
            fbValueHasBlockedFbid(currentUrl) ||
            matchesDirectFacebookBlockedUrlForRedirect(currentUrl) ||
            urlPathOrTitleHasBlockedTerms(currentUrl) ||
            fbScopedDocumentHasBlockedIdentity(false) ||
            deepIdentityBlocked ||
            currentProfileOrPageHasBlockedIdentityOrTerms();

        if (blocked) {
            // Cache only when the profile screening itself has positively seen a blocked
            // identity on the current vanity route. Broad text/URL matches do not create aliases.
            try {
                if (isFBCurrentVanityProfileRoute(currentUrl) && (
                    fbValueHasBlockedFbid(currentUrl) ||
                    fbScopedDocumentHasBlockedIdentity(deepIdentityBlocked)
                )) {
                    rememberFBCurrentVanityProfileAsBlocked(currentUrl);
                }
            } catch (e) {}
            triggerRedirect('blocked profile/page during v44 screened hydration');
            return true;
        }

        const profileHydrated = isFBProfileIdentityHydrated();
        const vanityIdentityResolved = fbCurrentVanityProfileIdentityResolved(currentUrl);

        // A vanity route is not considered clean merely because an h1/header exists.
        // Facebook can paint that shell first and attach the numeric FBID later. Keep the
        // veil active until the current route exposes enough identity to make the numeric
        // block decision, or until the existing 3s fail-open safety window is reached.
        if (profileHydrated && vanityIdentityResolved) {
            FB_PROFILE_SCREENING.cleanPasses++;
        } else {
            FB_PROFILE_SCREENING.cleanPasses = 0;
        }

        if ((FB_PROFILE_SCREENING.cleanPasses >= 3 && elapsed >= 540) || elapsed >= 3000) {
            FB_PROFILE_SCREENING.completedRouteKey = routeKey;
            releaseFBProfileScreeningOverlay();
            return false;
        }

        scheduleFBProfileScreeningPass(180);
        return true;
    } catch (e) {
        try { FB_PROFILE_SCREENING.completedRouteKey = getFBProfileRouteKey(); } catch (ignored) {}
        releaseFBProfileScreeningOverlay();
        return false;
    }
};

const updateFBProfileScreening = (force = false) => {
    try {
        const currentUrl = window.location.href;
        const routeKey = getFBProfileRouteKey(currentUrl);

        if (!shouldScreenCurrentProfile(currentUrl)) {
            FB_PROFILE_SCREENING.routeKey = routeKey;
            FB_PROFILE_SCREENING.completedRouteKey = '';
            FB_PROFILE_SCREENING.startedAt = 0;
            FB_PROFILE_SCREENING.cleanPasses = 0;
            FB_PROFILE_SCREENING.deepScanDone = false;
            releaseFBProfileScreeningOverlay();
            return false;
        }

        if (routeKey !== FB_PROFILE_SCREENING.routeKey) {
            FB_PROFILE_SCREENING.routeKey = routeKey;
            FB_PROFILE_SCREENING.completedRouteKey = '';
            FB_PROFILE_SCREENING.startedAt = Date.now();
            FB_PROFILE_SCREENING.cleanPasses = 0;
            FB_PROFILE_SCREENING.deepScanDone = false;
        }

        if (FB_PROFILE_SCREENING.completedRouteKey === routeKey) {
            releaseFBProfileScreeningOverlay();
            return false;
        }

        ensureFBProfileScreeningOverlay();
        if (force) return evaluateFBProfileScreening();
        scheduleFBProfileScreeningPass(0);
        return true;
    } catch (e) {
        return false;
    }
};

// Initial direct profile load: install the veil synchronously before Facebook paints.
updateFBProfileScreening(true);

const currentMediaOrPostViewHasBlockedCaption = () => {
    try {
        if (!isPostLikeContentUrl(window.location.href)) return false;
        if (isFBNoPostScanUrl(window.location.href) || isFBCommentUrl(window.location.href)) return false;

        /*
         * Photo/post pages are annoying because the caption often is NOT inside
         * FeedUnit_/story_message nodes. In the current photo viewer dump, the useful
         * caption is this standalone wrapper:
         *
         *   div.xyinxu5.xyri2b.x1g2khh7.x1c1uobl > span[dir="auto"]
         *
         * The previous scanner mostly searched descendants of known pagelets, so this
         * exact caption node could sit there waving banned words at us like a tiny
         * goblin with diplomatic immunity. This scanner keeps the old safe behavior,
         * but adds the actual caption wrappers/selectors from the photo view.
         */
        const directCaptionSelectors = [
            'div.xyinxu5.xyri2b.x1g2khh7.x1c1uobl',
            'div.xyinxu5.xyri2b.x1g2khh7.x1c1uobl > span[dir="auto"]',
            'span.x193iq5w.xeuugli.x13faqbe.x1vvkbs.x1xmvt09.x1lliihq.x1s928wv.xhkezso.x1gmr53x.x1cpjm7i.x1fgarty.x1943h6x.xudqn12.x3x7a5m.x6prxxf.xvq8zen.xo1l8bm.xzsf02u[dir="auto"]',
            '[data-ad-rendering-role="story_message"]',
            '[data-ad-preview="message"]',
            '[data-ad-comet-preview="message"]'
        ].join(',');

        const areaSelectors = [
            '[data-pagelet="MediaViewer_Sidebar"]',
            '[data-pagelet="TahoeRightRail"]',
            '[data-pagelet="MediaViewerPhoto"]',
            '[data-pagelet^="FeedUnit_"]',
            '[data-pagelet^="TimelineFeedUnit_"]',
            'div[role="dialog"]',
            '[role="article"]',
            directCaptionSelectors
        ].join(',');

        const textNodesSelector = [
            directCaptionSelectors,
            'span[dir="auto"]',
            'div[dir="auto"]',
            'h1', 'h2', 'h3', 'h4',
            '[data-ad-comet-preview="message"]',
            '[data-ad-preview="message"]',
            '[data-ad-rendering-role="story_message"]',
            '[aria-label]',
            '[title]',
            'a[href]',
            '[data-fbcleaner-urlsig]',
            '[data-fb-urlsig]'
        ].join(',');

        const targetAreas = Array.from(document.querySelectorAll(areaSelectors)).slice(0, 40);
        let textToScan = '';

        const addNodeSignals = (node) => {
            try {
                if (!node || isInsideComment(node)) return;

                textToScan += ' ' + (node.textContent || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('aria-label')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('title')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('href')) || '');
                textToScan += ' ' + (node.href || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('data-fbcleaner-urlsig')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('data-fb-urlsig')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('data-hovercard')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('ajaxify')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('data-store')) || '');
                textToScan += ' ' + ((node.getAttribute && node.getAttribute('data-ft')) || '');
            } catch (e) {}
        };

        for (let i = 0; i < targetAreas.length; i++) {
            const area = targetAreas[i];
            if (!area || isInsideComment(area)) continue;

            // Include the area itself. This matters for exact caption wrappers.
            addNodeSignals(area);

            const nodes = Array.from(area.querySelectorAll ? area.querySelectorAll(textNodesSelector) : []).slice(0, 180);
            for (let j = 0; j < nodes.length; j++) {
                addNodeSignals(nodes[j]);
            }
        }

        // Fallback for photo URLs where FB doesn't expose stable pagelet wrappers:
        // scan the right-side visible caption-like text nodes directly, but still let
        // isInsideComment() reject actual comments/replies.
        if (!textToScan.trim()) {
            const looseCaptionNodes = Array.from(document.querySelectorAll(directCaptionSelectors)).slice(0, 25);
            for (let i = 0; i < looseCaptionNodes.length; i++) {
                addNodeSignals(looseCaptionNodes[i]);
            }
        }

        const rawSignal = safeDecodeFBValue(textToScan);
        const normalized = normalizeFBText(rawSignal);
        if (!normalized) return false;

        // Individual post/photo/video/reel pages should redirect when the caption or
        // description itself contains blocked terms. Do not apply allowedWords here:
        // UI words like "Send", "Message", "Reply", etc. would otherwise shield the page.
        return matchesAnyActiveRegex(normalized);
    } catch (e) {
        return false;
    }
};

// Handle redirects for blocked content
const handleRedirects = () => {
    try {
        refreshAccountScopedFilters();
        if (isRedirecting) return;

        const url = new URL(window.location.href);
        if (isFBNoPostScanUrl(url.href)) {
            devLog('Notification/notification-opened post surface: redirect logic bypassed');
            return;
        }
        if (isFBCommentUrl(url.href)) {
            devLog('Comment URL surface: redirect logic bypassed');
            return;
        }
        const isHome = url.pathname === '/' || url.pathname === '/home.php';
        if (isHome) return;
        if (lastRedirect === url.href) return;
        if (isSafeWhitelistedPath(url.pathname, url.href)) return;

        // v36: Real /search/ pages should redirect if the query itself is blocked
        // by active regexes/dynamic SDH wrestler names/direct blocked search URLs.
        if (currentFBSearchUrlHasBlockedQuery(url.href)) {
            triggerRedirect('blocked Facebook search URL/query');
            return;
        }

        // 1. Hard current-URL redirects only:
        //    - scoped blocked FBIDs anywhere in the current URL
        //    - blockedUrls only when the current Facebook URL itself is a directly-blocked FB URL
        if (fbValueHasBlockedFbid(url.href) || matchesDirectFacebookBlockedUrlForRedirect(url.href)) {
            triggerRedirect('blocked current URL/direct FB URL');
            return;
        }

        // v50 trusted profile policy: own, Dad, and learned friend profiles are native
        // territory. Haukkis-only isolated identities have already been rejected above.
        if (isFBTrustedProfileRoute(url.href)) return;

        // Approved browse cache: if this post/media/permalink/comment page came from an
        // already-approved feed card, let it breathe. Direct blocked FBIDs/URLs above still win.
        if (currentUrlIsApprovedForBrowsing(url.href)) {
            devLog('Allowing approved cached post/media/permalink browsing');
            return;
        }

        if (fbScopedDocumentHasBlockedIdentity(false)) {
            triggerRedirect('blocked scoped identity');
            return;
        }

        // 2. Profile/page route redirects by actual page identity: path/title/header/name/metadata.
        //    This intentionally does NOT scan normal timeline/feed content.
        if (isLikelyProfileOrPageRoute(url.href)) {
            if (urlPathOrTitleHasBlockedTerms(url.href) || currentProfileOrPageHasBlockedIdentityOrTerms()) {
                triggerRedirect('blocked profile/page identity/name/url');
                return;
            }
        }

        // 3. Photo/post/video/reel caption/description redirects.
        //    This is limited to post-like routes and skips comment-ish areas.
        if (currentMediaOrPostViewHasBlockedCaption()) {
            triggerRedirect('blocked media/post caption');
            return;
        }
    } catch (e) {
        console.log('Error handling redirects: ' + e.message);
    }
};

// Enhanced function to handle deleting images/links with blocked FBIDs and URLs.
// Optimized: scans only elements that can actually carry URLs/IDs and caches signatures.
const deleteBlockedElements = () => {
    try {
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        if (isFBNoPostScanUrl(window.location.href)) return;
        refreshAccountScopedFilters();
        // v65: the canonical post scanner is the sole owner of feed content. Keep this
        // fallback for navigation/profile/non-feed identity carriers only, so it cannot race
        // the post pipeline or walk thousands of feed links every maintenance pass.
        const elements = document.querySelectorAll([
            'img[src]:not([role="feed"] *)',
            'source[srcset]:not([role="feed"] *)',
            'a[href]:not([role="feed"] *)',
            '[data-fbid]:not([role="feed"] *)',
            '[data-profileid]:not([role="feed"] *)',
            '[data-pageid]:not([role="feed"] *)',
            '[data-hovercard]:not([role="feed"] *)',
            '[ajaxify]:not([role="feed"] *)',
            '[data-lynx-uri]:not([role="feed"] *)',
            '[data-store]:not([role="feed"] *)',
            '[data-ft]:not([role="feed"] *)'
        ].join(','));

        let deletedCount = 0;

        elements.forEach(element => {
            if (!element || element.closest?.('[role="feed"]') || isNotificationPanelElement(element) ||
                isSafeElement(element) || isTopLeftSearchDropdownElement(element) || isInsideComment(element)) return;
            const approvedPost = element.closest?.('.fb-post-approved[data-fb-v25-scan-complete="1"]');
            if (approvedPost && !approvedPost.classList.contains('fb-post-banned') && !approvedPost.classList.contains('fb-element-banned')) return;

            const values = [
                element.src || '',
                element.getAttribute('srcset') || '',
                element.href || '',
                element.getAttribute('href') || '',
                element.getAttribute('data-fbid') || '',
                element.getAttribute('data-profileid') || '',
                element.getAttribute('data-pageid') || '',
                element.getAttribute('data-hovercard') || '',
                element.getAttribute('ajaxify') || '',
                element.getAttribute('data-lynx-uri') || '',
                element.getAttribute('data-store') || '',
                element.getAttribute('data-ft') || ''
            ];

            const parentLink = element.closest && element.closest('a[href]');
            if (parentLink) {
                values.push(parentLink.href || '');
                values.push(parentLink.getAttribute('href') || '');
            }

            const signature = values.join('||');
            if (element.getAttribute('data-fbcleaner-urlsig') === signature) return;
            element.setAttribute('data-fbcleaner-urlsig', signature);

            const signal = safeDecodeFBValue(signature);
            const hasBlockedFbid = matchesAnyBlockedFbid(signal) || fbElementHasBlockedIdentity(element);
            const hasBlockedUrl = matchesBlockedUrlCandidates(signal);

            if (hasBlockedFbid || hasBlockedUrl) {
                const elementToDelete =
                    element.closest('[data-pagelet^="FeedUnit_"]') ||
                    element.closest('[data-pagelet^="TimelineFeedUnit_"]') ||
                    element.closest('[role="article"]') ||
                    element.closest('[role="listitem"], li, [role="row"]') ||
                    element.closest('div') ||
                    element;

                if (elementToDelete && !isNotificationPanelElement(elementToDelete) &&
                    !elementToDelete.closest('[role="banner"]') && !elementToDelete.closest('[role="navigation"]')) {
                    hideElementHard(elementToDelete, 'fb-element-banned');
                    deletedCount++;
                }
            }
        });

        if (deletedCount > 0) {
            devLog(`Deleted ${deletedCount} blocked elements`);
        }
    } catch (e) {
        console.log('Error deleting blocked elements: ' + e.message);
    }
};

// v308: accessibility labels on Facebook UI buttons describe the control, not
// the post. On /four3four an identical aria-label matching /AI-/i appeared in
// 96 different posts. Exclude only button-control aria/title from the broad
// keyword text; dedicated AI-info, Follow/Join and URL/FBID checks stay active.
const isFBPostUIControlAttributeV308 = (el, attribute) => {
    try {
        return (attribute === 'aria-label' || attribute === 'title') &&
            !!el?.matches?.('button, [role="button"], [role="menuitem"], [role="toolbar"]');
    } catch (e) { return false; }
};

// v65: comment-safe text collection for the canonical post scanner.
// Show More is never auto-clicked; user-triggered expansion is re-screened before repaint.
const collectPostTextForScan = (post) => {
    try {
        const chunks = [];
        const push = (value) => {
            if (value !== null && value !== undefined && value !== '') chunks.push(String(value));
        };

        const walker = document.createTreeWalker(post, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                try {
                    const parent = node.parentElement;
                    if (!parent) return NodeFilter.FILTER_REJECT;
                    if (isInsideComment(parent) || isNotificationPanelElement(parent)) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('[role="banner"], [role="navigation"], [aria-label*="Ilmoitukset" i], [aria-label*="Notifications" i]')) return NodeFilter.FILTER_REJECT;
                    const value = String(node.nodeValue || '').trim();
                    if (!value) return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                } catch (e) {
                    return NodeFilter.FILTER_REJECT;
                }
            }
        });

        let node;
        let count = 0;
        let total = 0;
        while ((node = walker.nextNode()) && count < 300 && total < 24000) {
            const value = String(node.nodeValue || '');
            push(value);
            total += value.length;
            count++;
        }

        const attrNodes = post.querySelectorAll([
            'a[href]', 'img[alt]', '[aria-label]', '[title]', '[data-ad-comet-preview="message"]',
            '[data-ad-preview="message"]', '[data-ad-rendering-role="story_message"]', '[data-store]', '[data-ft]'
        ].join(','));

        for (let i = 0; i < attrNodes.length && i < 180; i++) {
            const el = attrNodes[i];
            if (!el || isInsideComment(el) || isNotificationPanelElement(el)) continue;
            if (!isFBPostUIControlAttributeV308(el, 'aria-label'))
                push(el.getAttribute && el.getAttribute('aria-label'));
            if (!isFBPostUIControlAttributeV308(el, 'title'))
                push(el.getAttribute && el.getAttribute('title'));
            push(el.getAttribute && el.getAttribute('alt'));
            push(el.getAttribute && el.getAttribute('href'));
            push(el.href || '');
            // Do not treat Facebook's opaque tracking fields as human-readable
            // content. URL and blocked-FBID detection still inspect these fields
            // separately through postHasBlockedLinksOrFbids().
        }

        return fbNotifNorm(safeDecodeFBValue(chunks.join(' ')));
    } catch (e) {
        try { return fbNotifNorm(post.innerText || post.textContent || ''); }
        catch (ignored) { return ''; }
    }
};

// ===== v96: actual-caption AI term filter, restored from the earlier experiment =====
// Do not apply the standalone AI term to Facebook metadata or hidden hydration data.
// JavaScript \b treats Finnish ä/ö as non-word characters. Require actual Unicode
// letter/number boundaries instead, so "hammaslääkäri-AIka" is NOT an AI tag.
const FB_VISIBLE_CAPTION_AI_WORD_V96 = /(?<![\p{L}\p{N}])AI(?![\p{L}\p{N}])/iu;
const getFBVisibleCaptionTextV96 = (post) => {
    try {
        if (!post?.querySelectorAll) return '';
        const selectors = [
            '[data-ad-rendering-role="story_message"]',
            '[data-ad-preview="message"]',
            '[data-ad-comet-preview="message"]'
        ].join(',');
        const roots = post.querySelectorAll(selectors);
        const texts = [];
        for (let i = 0; i < roots.length && i < 18; i++) {
            const root = roots[i];
            if (root.closest('script, style, template, noscript') ||
                isInsideComment(root) || isNotificationPanelElement(root)) continue;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parent = node.parentElement;
                    return parent && !parent.closest('script, style, template, noscript')
                        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                }
            });
            let node, count = 0;
            while ((node = walker.nextNode()) && count++ < 160 && texts.length < 600) {
                const value = (node.nodeValue || '').trim();
                if (value) texts.push(value);
            }
        }
        return texts.join(' ').slice(0, 24000);
    } catch (e) { return ''; }
};
const postCaptionMentionsStandaloneAIV96 = (post) =>
    FB_VISIBLE_CAPTION_AI_WORD_V96.test(getFBVisibleCaptionTextV96(post));

// v331: a post approved from a shortened preview must be checked again when
// Facebook reveals more caption text. Only veto a proven blocked caption;
// clean native See more interactions retain their existing approval/layout.
const auditFBApprovedVisibleCaptionV331 = (post) => {
    try {
        if (!post?.isConnected || !isFBPostScannerSafeCandidateV65(post) ||
            !post.classList.contains('fb-post-approved') ||
            post.getAttribute('data-fb-v25-scan-complete') !== '1') return false;
        const caption = getFBVisibleCaptionTextV96(post);
        if (!caption || !(matchesAnyActiveRegex(caption) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(caption))) return false;
        banPostAfterScan(post, 'blocked text revealed in approved caption v331');
        return true;
    } catch (e) { return false; }
};

const postOrNetworkCaptionMentionsStandaloneAIV96 = (post, passiveCaption = '') =>
    postCaptionMentionsStandaloneAIV96(post) ||
    (!!passiveCaption && FB_VISIBLE_CAPTION_AI_WORD_V96.test(passiveCaption));

const isExactPostShowMoreControl = (btn) => {
    try {
        if (!btn || isInsideComment(btn) || isNotificationPanelElement(btn)) return false;
        const labels = [
            btn.textContent || btn.innerText || '',
            btn.getAttribute && btn.getAttribute('aria-label') || '',
            btn.getAttribute && btn.getAttribute('title') || ''
        ];
        // Facebook frequently duplicates the visible label in aria-label/title.
        // Comparing their concatenation made a genuine See more button fail.
        if (!labels.some(label => /^(näytä lisää|see more|show more)$/.test(fbNotifNorm(label)))) return false;
        const realLink = btn.closest && btn.closest('a[href]');
        if (realLink) {
            const href = String(realLink.getAttribute('href') || realLink.href || '').toLowerCase();
            if (href && href !== '#' && !href.startsWith('javascript:')) return false;
        }
        return true;
    } catch (e) {
        return false;
    }
};

const getShowMoreButtonsForPost = (post) => {
    try {
        if (!post || !post.querySelectorAll) return [];
        return Array.from(post.querySelectorAll('[role="button"], button, div[role="button"], span[role="button"]'))
            .filter(btn => post.contains(btn) && isExactPostShowMoreControl(btn));
    } catch (e) {
        return [];
    }
};

// Native See more can be a sibling of the caption or inside a wrapper next to
// it; it is not invariably a descendant of story_message. Stay within the
// caption's immediate wrappers so a comment or unrelated post cannot trigger it.
const hasFBTruncatedPostCaptionV331 = (post, caption) => {
    try {
        if (!post?.contains?.(caption)) return false;
        const controls = getShowMoreButtonsForPost(post);
        if (!controls.length) return false;
        return controls.some(button => {
            if (caption.contains(button)) return true;
            let holder = caption.parentElement;
            for (let depth = 0; holder && holder !== post && depth < 3;
                depth++, holder = holder.parentElement) {
                if (holder.contains(button)) return true;
            }
            // Some post renderers put the expander in a separate sibling branch.
            // An expander in the SAME article still belongs to its single caption;
            // comments and nested articles are rejected by the button classifier.
            const article = caption.closest?.('[role="article"]');
            return !!article && article === button.closest?.('[role="article"]') &&
                article.contains(button) && !isInsideComment(button);
        });
    } catch (e) { return false; }
};

// ===== v46 ONE-SHOT POST HYDRATION STATE =====
// A post is either waiting/hydrating, approved, or banned. Normal mutations inside an
// approved post never send it back through the scanner. Only a clearly different stable
// post identity inside a recycled FeedUnit can reopen the state machine.
const __fbPostHydrationState = new WeakMap();

const hasFBNativePostSkeleton = (post) => {
    try {
        return !!post?.querySelector?.('[data-visualcompletion="loading-state"], [role="progressbar"]');
    } catch (e) { return false; }
};

const applyFBPostScreeningClassV60 = (post, scanning = false) => {
    try {
        if (!post?.classList) return;
        const resume = isFBFeedResumeRecoveryActiveV60();
        post.classList.remove(resume ? 'fb-post-screening-v47' : 'fb-post-resume-screening-v60');
        post.classList.add(resume ? 'fb-post-resume-screening-v60' : 'fb-post-screening-v47');
        if (scanning) post.classList.add('fb-post-scanning');
    } catch (e) {}
};

const rememberFBPostScreenHeight = (post) => {
    try {
        if (!post?.style) return;

        // v64: screening is post-local. Never tag a Facebook parent slot.
        post.style.removeProperty('--fb-v47-screen-height');
        post.style.removeProperty('--fb-v51-screen-height');
        post.classList?.remove('fb-feed-slot-screening-v51', 'fb-feed-slot-hydrating-v52');
        post.removeAttribute?.('data-fb-v52-hydrating-slot');
    } catch (e) {}
};

const getFBStablePostIdentity = (post) => {
    try {
        if (!post?.querySelectorAll) return '';
        const strong = new Set();
        const weak = new Set();
        const addStrong = (prefix, value) => {
            const clean = safeDecodeFBValue(String(value || '')).replace(/[\s"'<>]+$/g, '').trim();
            if (clean) strong.add(`${prefix}:${clean}`);
        };
        const inspectUrl = (value) => {
            const raw = safeDecodeFBValue(String(value || '')).trim();
            if (!raw) return;
            try {
                const url = new URL(raw, location.origin);
                const path = url.pathname || '';
                let match = path.match(/\/groups\/[^/]+\/(?:permalink|posts)\/([^/?#]+)/i);
                if (match?.[1]) addStrong('group-post', match[1]);
                match = path.match(/\/(?:posts|permalink)\/([^/?#]+)/i);
                if (match?.[1]) addStrong('post', match[1]);
                match = path.match(/\/reel\/([^/?#]+)/i);
                if (match?.[1]) addStrong('reel', match[1]);
                match = path.match(/\/videos\/([^/?#]+)/i);
                if (match?.[1]) addStrong('video', match[1]);
                const story = url.searchParams.get('story_fbid');
                if (story) addStrong('post', story);
                const video = url.searchParams.get('v');
                if (video) addStrong('video', video);
                url.searchParams.getAll('multi_permalinks').forEach(value => {
                    safeDecodeFBValue(String(value || '')).split(/[,.]/).map(v => v.trim()).filter(Boolean)
                        .forEach(v => addStrong('post', v));
                });
            } catch (e) {}
        };
        const inspectPacked = (value) => {
            const raw = safeDecodeFBValue(String(value || ''));
            if (!raw) return;
            const pattern = /(?:top_level_post_id|mf_story_key|story_fbid|post_id)[^0-9]{0,20}(\d{8,})/gi;
            let match;
            let count = 0;
            while ((match = pattern.exec(raw)) && count++ < 8) addStrong('post', match[1]);
        };

        const pagelet = post.getAttribute?.('data-pagelet') || '';
        const pageletId = pagelet.match(/(\d{8,})/);
        if (pageletId?.[1]) weak.add('pagelet:' + pageletId[1]);
        inspectPacked(post.getAttribute?.('data-ft'));
        inspectPacked(post.getAttribute?.('data-store'));

        const nodes = post.querySelectorAll('a[href], [data-ft], [data-store]');
        for (let i = 0; i < nodes.length && i < 120 && strong.size < 16; i++) {
            const node = nodes[i];
            // Ignore nested comment/reply articles. Their permalinks are not the FeedUnit identity.
            const ownerArticle = node.closest?.('[role="article"]');
            const parentArticle = ownerArticle?.parentElement?.closest?.('[role="article"]');
            if (parentArticle && post.contains?.(parentArticle)) continue;
            inspectUrl(node.href || node.getAttribute?.('href'));
            inspectPacked(node.getAttribute?.('data-ft'));
            inspectPacked(node.getAttribute?.('data-store'));
        }

        if (strong.size) return 'v55:' + Array.from(strong).sort().slice(0, 16).join('|');
        if (weak.size) return 'weak-v55:' + Array.from(weak).sort().join('|');
        return '';
    } catch (e) { return ''; }
};

const parseFBStablePostIdentityV55 = (value = '') => {
    try {
        const raw = String(value || '');
        if (!raw.startsWith('v55:')) return [];
        return raw.slice(4).split('|').map(v => v.trim()).filter(Boolean);
    } catch (e) { return []; }
};

const getFBIntrinsicStablePostKeysV55 = (post) => {
    const keys = new Set();
    try {
        if (!post) return [];
        const inspectPacked = (value) => {
            const raw = safeDecodeFBValue(String(value || ''));
            if (!raw) return;
            const pattern = /(?:top_level_post_id|mf_story_key|story_fbid|post_id)[^0-9]{0,20}(\d{8,})/gi;
            let match;
            let count = 0;
            while ((match = pattern.exec(raw)) && count++ < 6) keys.add('post:' + match[1]);
        };
        inspectPacked(post.getAttribute?.('data-ft'));
        inspectPacked(post.getAttribute?.('data-store'));

        // Only inspect the canonical top-level article wrappers. Never borrow IDs from quoted
        // posts, comments, recommendations, or other links inside the post body.
        const articles = post.matches?.('[role="article"]')
            ? [post]
            : Array.from(post.querySelectorAll?.('[role="article"]') || []).filter(article => {
                const parentArticle = article.parentElement?.closest?.('[role="article"]');
                return !parentArticle || !post.contains?.(parentArticle);
            }).slice(0, 3);
        articles.forEach(article => {
            inspectPacked(article.getAttribute?.('data-ft'));
            inspectPacked(article.getAttribute?.('data-store'));
        });
    } catch (e) {}
    return Array.from(keys).sort().slice(0, 6);
};

// ===== v313/v314/v331: passive full-caption cache and availability audit =====
// The MAIN-world observer emits bounded GraphQL/Relay caption records. The
// Classic scanner consults exact-ID captions before approval on post surfaces.
// A bounded, deferred viewport audit also catches captions received after an
// approval; no network content is altered and no See more control is clicked.
const FB_PASSIVE_DIAG_MESSAGE_V313 = 'bravefox-fb-passive-caption-v295';
const FB_PASSIVE_DIAG_MAX_AGE_V313 = 35 * 60 * 1000;
const FB_PASSIVE_DIAG_MAX_KEYS_V313 = 600;
const FB_PASSIVE_DIAG_MIN_PREFIX_V313 = 105;
const __fbPassiveDiagRecordsV313 = new Map();
// v314: conflicting captions under the same exact post key are NOT safe
// to use for decisions. Keep conflicts separate from the read-only audit cache.
const __fbPassivePageConflictingKeysV314 = new Map();
const __fbPassiveDiagSlotIdsV313 = new WeakMap();
let __fbPassiveDiagNextSlotV313 = 0;
let __fbPassiveDiagRouteV313 = '';
let __fbPassiveDiagInstalledV313 = false;
let __fbPassiveDiagEventsV313 = 0;
let __fbPassiveDiagReceivedV313 = 0;
let __fbPassiveDiagRejectedV313 = 0;
// v316: diagnostic only, to distinguish completed responses from early chunks.
const __fbPassiveCaptureSourcesV316 = new Map();
// v315 is diagnostic ONLY. Keep post references weak; retain a bounded amount of
// internal identity/preview data, never expose either in the console report.
let __fbPassiveTimingByPostV315 = new WeakMap();
const __fbPassiveTimingSamplesV315 = [];
let __fbPassiveTimingSequenceV315 = 0;

const getFBPassiveDiagRouteV313 = () => {
    try {
        const path = (location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
        if (path === '/' || path === '/home.php') return '/';
        if (/^\/(?:messages|messenger|notifications)(?:\/|$)/.test(path)) return '';
        return path;
    } catch (e) { return ''; }
};

// v331: full-caption verification applies to genuine posts on every Facebook
// route. Messenger and notifications remain outside the post scanner.
const isFBStrictFullCaptionRouteV330 = (route = syncFBPassiveDiagRouteV313()) =>
    !!route;

const syncFBPassiveDiagRouteV313 = () => {
    const route = getFBPassiveDiagRouteV313();
    if (route !== __fbPassiveDiagRouteV313) {
        __fbPassiveDiagRecordsV313.clear();
        __fbPassivePageConflictingKeysV314.clear();
        __fbPassiveDiagEventsV313 = 0;
        __fbPassiveDiagReceivedV313 = 0;
        __fbPassiveDiagRejectedV313 = 0;
        __fbPassiveCaptureSourcesV316.clear();
        __fbPassiveTimingByPostV315 = new WeakMap();
        __fbPassiveTimingSamplesV315.length = 0;
        __fbPassiveTimingSequenceV315 = 0;
        __fbPassiveDiagRouteV313 = route;
    }
    return route;
};

const normalizeFBPassiveDiagTextV313 = (value) => String(value || '')
    .replace(/\s+/g, ' ').trim()
    .replace(/(?:\s*(?:Näytä lisää|See more|Show more))$/iu, '')
    .replace(/[.…\s]+$/u, '').trim();

// React renders caption emoji as <img alt="…">. Plain textContent omits that
// emoji, so a perfectly matching network caption can appear to have a different
// prefix. Read visible text and inline emoji in DOM order, without clicking,
// cloning the post or borrowing control/button text as caption content.
const getFBPassiveVisibleCaptionPrefixV330 = (caption) => {
    try {
        const parts = [];
        const walker = document.createTreeWalker(caption,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        let node;
        let examined = 0;
        while ((node = walker.nextNode()) && examined++ < 400 && parts.length < 240) {
            if (node.nodeType === 3) {
                const parent = node.parentElement;
                if (!parent || parent.closest('button, [role="button"], script, style, template, noscript')) continue;
                parts.push(node.nodeValue || '');
            } else if (node.nodeType === 1 && !node.closest('button, [role="button"]')) {
                if (node.matches?.('img[alt]')) parts.push(node.getAttribute('alt') || '');
                // Separate visible paragraph/line boundaries without inserting
                // spaces inside inline spans or split hashtags and names.
                else if (node.matches?.('div, p, br, li')) parts.push(' ');
            }
        }
        return normalizeFBPassiveDiagTextV313(parts.join(''));
    } catch (e) {
        return normalizeFBPassiveDiagTextV313(caption?.textContent || '');
    }
};

const getFBPassiveDiagPostKeysV313 = (post) => {
    const keys = new Set(getFBIntrinsicStablePostKeysV55(post)
        .filter(key => /^post:[a-z0-9_-]{8,110}$/i.test(key)).map(key => key.toLowerCase()));
    try {
        // Only timestamp/header permalinks of the outer article, not quoted posts,
        // attachment links or nested comments. The positive DOM identity is essential.
        const articles = post.matches?.('[role="article"]') ? [post] :
            Array.from(post.querySelectorAll('[role="article"]')).filter(article => {
                const ancestor = article.parentElement?.closest?.('[role="article"]');
                return !ancestor || !post.contains(ancestor);
            }).slice(0, 2);
        for (const article of articles) {
            const caption = article.querySelector?.('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
            const links = article.querySelectorAll('a[href*="/posts/"], a[href*="/permalink/"], a[href*="/reel/"], a[href*="/videos/"]');
            for (let i = 0; i < links.length && i < 25; i++) {
                const a = links[i];
                if (a.closest?.('[role="article"]') !== article) continue;
                if (caption && (caption.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
                const u = new URL(a.getAttribute('href') || '', location.origin);
                if (!/(^|\.)facebook\.com$/i.test(u.hostname)) continue;
                const m = u.pathname.match(/\/(?:posts|permalink|reel|videos)\/([^/?#]+)/i);
                if (m && /^[a-z0-9_-]{8,110}$/i.test(m[1])) keys.add('post:' + m[1].toLowerCase());
            }
        }
    } catch (e) {}
    return Array.from(keys).slice(0, 12);
};

const trimFBPassiveDiagCacheV313 = () => {
    const now = Date.now();
    for (const [key, entry] of __fbPassiveDiagRecordsV313) {
        if (now - entry.at > FB_PASSIVE_DIAG_MAX_AGE_V313 ||
            __fbPassiveDiagRecordsV313.size > FB_PASSIVE_DIAG_MAX_KEYS_V313)
            __fbPassiveDiagRecordsV313.delete(key);
    }
    for (const [key, at] of __fbPassivePageConflictingKeysV314) {
        if (now - at > FB_PASSIVE_DIAG_MAX_AGE_V313 ||
            __fbPassivePageConflictingKeysV314.size > FB_PASSIVE_DIAG_MAX_KEYS_V313)
            __fbPassivePageConflictingKeysV314.delete(key);
    }
};

// v331: reconcile a bounded viewport sample after a complete network-caption
// record arrives. Exact DOM post keys AND visible-prefix agreement are still
// mandatory. This never clicks, expands, or modifies Facebook's network data.
let __fbLateNetworkCaptionAuditQueuedV331 = false;
const queueFBLateNetworkCaptionAuditV331 = () => {
    try {
        if (__fbLateNetworkCaptionAuditQueuedV331 || document.hidden || isFBNoPostScanUrl()) return;
        __fbLateNetworkCaptionAuditQueuedV331 = true;
        const generation = getFBSpaGeneration();
        addTimeout(() => {
            __fbLateNetworkCaptionAuditQueuedV331 = false;
            if (!isFBSpaGenerationCurrent(generation) || document.hidden || isFBNoPostScanUrl()) return;
            for (const post of getFBVisibleCanonicalPostsV69(14)) {
                try {
                    if (!post?.isConnected || !isFBPostScannerSafeCandidateV65(post) ||
                        post.classList.contains('fb-post-banned')) continue;
                    const verdict = getFBPassivePageCaptionVerdictV314(post);
                    if (!verdict) continue;
                    if (verdict.blocked) {
                        banPostAfterScan(post, 'late exact-ID blocked full caption without See more v331');
                    } else if (!post.classList.contains('fb-post-approved')) {
                        screenFBCanonicalPostNowV65(post, true, generation);
                    }
                } catch (e) {}
            }
        }, 60);
    } catch (e) { __fbLateNetworkCaptionAuditQueuedV331 = false; }
};

const installFBPassiveDiagListenerV313 = () => {
    try {
        if (__fbPassiveDiagInstalledV313) return;
        __fbPassiveDiagInstalledV313 = true;
        syncFBPassiveDiagRouteV313();
        onWindowEvent(window, 'message', event => {
            try {
                if (event.source !== window || event.origin !== location.origin) return;
                const data = event.data;
                if (!data || data.type !== FB_PASSIVE_DIAG_MESSAGE_V313) return;
                const route = syncFBPassiveDiagRouteV313();
                if (!route || data.route !== route || !Array.isArray(data.posts) || data.posts.length > 80) return;
                __fbPassiveDiagEventsV313++;
                const source = ['xhr', 'fetch', 'relay-bootstrap'].includes(data.captureSource)
                    ? data.captureSource : 'legacy';
                const phase = data.capturePhase === 'stream' ? 'stream' : 'complete';
                const sourceKey = `${source}-${phase}`;
                __fbPassiveCaptureSourcesV316.set(sourceKey,
                    (__fbPassiveCaptureSourcesV316.get(sourceKey) || 0) + 1);
                const at = Date.now();
                for (const record of data.posts) {
                    if (!record || typeof record.text !== 'string' || !record.text ||
                        record.text.length > 16000 || !Array.isArray(record.keys) || record.keys.length > 6) {
                        __fbPassiveDiagRejectedV313++; continue;
                    }
                    const keys = record.keys.filter(key => typeof key === 'string' &&
                        /^post:[a-z0-9_-]{8,110}$/i.test(key)).map(key => key.toLowerCase());
                    if (!keys.length) { __fbPassiveDiagRejectedV313++; continue; }
                    // The observer can report the same ID with different message bodies
                    // (for example an attachment or a Facebook edit). Never let either
                    // conflicting body authorize a preapproval ban for that ID.
                    for (const key of keys) {
                        const prior = __fbPassiveDiagRecordsV313.get(key);
                        if (prior && prior.text !== record.text)
                            __fbPassivePageConflictingKeysV314.set(key, at);
                    }
                    const prev = keys.map(key => __fbPassiveDiagRecordsV313.get(key))
                        .find(entry => entry?.text === record.text);
                    const identity = prev?.identity || keys.find(key => /^post:\d{8,}$/.test(key)) || keys[0];
                    const entry = { identity, text: record.text, at };
                    for (const key of keys) __fbPassiveDiagRecordsV313.set(key, entry);
                    __fbPassiveDiagReceivedV313++;
                    // v315: correlate reception with earlier preapproval checks.
                    // Observation only: no DOM lookup, retries, approvals or bans.
                    try { noteFBPassiveTimingArrivalV315(keys, record.text, at); } catch (e) {}
                }
                trimFBPassiveDiagCacheV313();
                queueFBLateNetworkCaptionAuditV331();
            } catch (e) { /* Instrumentation must never affect the feed. */ }
        });
    } catch (e) {}
};

const inspectFBPassiveDiagPostV313 = (post) => {
    try {
        if (!post?.isConnected || !isFBPostScannerSafeCandidateV65(post)) return null;
        const caption = post.querySelector?.('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
        if (!caption) return null;
        const truncated = hasFBTruncatedPostCaptionV331(post, caption);
        const preview = normalizeFBPassiveDiagTextV313(caption.textContent || '');
        const keys = getFBPassiveDiagPostKeysV313(post);
        const now = Date.now();
        let entry = null;
        let status = 'unmatched';
        let reason = keys.length ? 'identity-not-in-cache' : 'no-exact-identity';
        for (const key of keys) {
            const next = __fbPassiveDiagRecordsV313.get(key);
            if (!next || now - next.at > FB_PASSIVE_DIAG_MAX_AGE_V313) continue;
            if (entry && entry.identity !== next.identity) {
                entry = null; status = 'ambiguous'; reason = 'conflicting-exact-identities'; break;
            }
            entry = next;
        }
        if (entry) { status = 'exact-id'; reason = ''; }
        // Diagnostic-only confidence tier. Never use prefix matches to ban posts.
        if (!entry && status !== 'ambiguous' && truncated &&
            syncFBPassiveDiagRouteV313() !== '/' &&
            preview.length >= FB_PASSIVE_DIAG_MIN_PREFIX_V313) {
            let candidate = null;
            const seen = new Set();
            for (const next of __fbPassiveDiagRecordsV313.values()) {
                if (now - next.at > FB_PASSIVE_DIAG_MAX_AGE_V313 ||
                    seen.has(next.identity)) continue;
                seen.add(next.identity);
                if (!normalizeFBPassiveDiagTextV313(next.text).startsWith(preview)) continue;
                if (candidate && candidate.identity !== next.identity) {
                    candidate = null; status = 'ambiguous'; reason = 'shared-caption-prefix'; break;
                }
                candidate = next;
            }
            if (candidate) { entry = candidate; status = 'unique-prefix-diagnostic'; reason = ''; }
            else if (status !== 'ambiguous') reason = 'no-unique-prefix-match';
        } else if (!entry && !keys.length && truncated && preview.length < FB_PASSIVE_DIAG_MIN_PREFIX_V313)
            reason = 'short-preview-and-no-id';
        const full = entry?.text || '';
        const previewBlocked = !!preview && (matchesAnyActiveRegex(preview) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(preview) || matchesBlockedUrlCandidates(preview));
        const fullBlocked = !!full && (matchesAnyActiveRegex(full) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(full) || matchesBlockedUrlCandidates(full));
        if (!__fbPassiveDiagSlotIdsV313.has(post))
            __fbPassiveDiagSlotIdsV313.set(post, ++__fbPassiveDiagNextSlotV313);
        return {
            slot: __fbPassiveDiagSlotIdsV313.get(post),
            truncated,
            decision: post.classList.contains('fb-post-banned') ? 'banned' :
                post.classList.contains('fb-post-approved') ? 'approved' : 'pending',
            match: status,
            ...(reason ? { reason } : {}),
            visibleChars: preview.length, fullChars: full.length,
            fullLongerThanPreview: !!full && full.length > preview.length + 10,
            visibleBlocked: previewBlocked,
            networkBlocked: fullBlocked,
            hiddenOnlyBlockCandidate: !!(truncated && entry && !previewBlocked && fullBlocked && full.length > preview.length + 10)
        };
    } catch (e) { return null; }
};

const auditFBPassiveCaptionsV313 = () => {
    try {
        const route = syncFBPassiveDiagRouteV313();
        if (!route) return { route: location.pathname, available: false,
            note: 'Post-caption audit disabled on Messenger and notifications' };
        trimFBPassiveDiagCacheV313();
        const posts = [], seen = new Set();
        const candidates = document.querySelectorAll(FB_CANONICAL_POST_SELECTOR_V65);
        for (let i = 0; i < candidates.length && i < 600 && posts.length < 100; i++) {
            const post = getFBCanonicalPostV65(candidates[i]) || candidates[i];
            if (!post?.isConnected || seen.has(post)) continue;
            seen.add(post);
            const info = inspectFBPassiveDiagPostV313(post);
            if (info) posts.push(info);
        }
        const truncated = posts.filter(post => post.truncated);
        const matched = truncated.filter(post => post.match === 'exact-id' || post.match === 'unique-prefix-diagnostic');
        const byMatch = {}, byReason = {};
        for (const post of truncated) {
            byMatch[post.match] = (byMatch[post.match] || 0) + 1;
            if (post.reason) byReason[post.reason] = (byReason[post.reason] || 0) + 1;
        }
        const unique = new Set(Array.from(__fbPassiveDiagRecordsV313.values(), entry => entry.identity));
        return {
            mode: 'READ-ONLY-AUDIT+ALL-POST-SURFACES-EXACT-PREAPPROVAL', route,
            observerEvents: __fbPassiveDiagEventsV313,
            observerRecordsAccepted: __fbPassiveDiagReceivedV313,
            observerRecordsRejected: __fbPassiveDiagRejectedV313,
            observerCaptureSourcesV316: Object.fromEntries(__fbPassiveCaptureSourcesV316),
            cachedPostIdentities: unique.size,
            cachedKeys: __fbPassiveDiagRecordsV313.size,
            domPostsSampled: posts.length,
            truncatedPosts: truncated.length,
            truncatedMatched: matched.length,
            exactIdMatches: matched.filter(post => post.match === 'exact-id').length,
            prefixOnlyMatches: matched.filter(post => post.match === 'unique-prefix-diagnostic').length,
            withLongerNetworkCaption: matched.filter(post => post.fullLongerThanPreview).length,
            networkBlockedWhilePreviewClean: matched.filter(post => post.hiddenOnlyBlockCandidate).length,
            unmatchedReasons: byReason, byMatch,
            sample: truncated.slice(-24),
            pagePreapprovalV314: {
                enabled: isFBStrictFullCaptionRouteV330(route),
                ...__fbPassivePagePreapprovalStatsV314,
                conflictingCachedKeys: __fbPassivePageConflictingKeysV314.size
            },
            pageArrivalTimingV315: getFBPassiveTimingAuditV315(route),
            pageNoGlimpseV317: { enabled: isFBStrictFullCaptionRouteV330(route),
                maxCaptionGraceMs: route === '/' || !isCurrentSpecificUrlSurface()
                    ? FB_HOME_CAPTION_GRACE_MS_V330 : FB_434_CAPTION_GRACE_MS_V317,
                ...__fb434NoGlimpseStatsV317 },
            note: 'The report is read-only. Across post surfaces the scanner verifies full captions by exact ID and quarantines unverifiable truncated captions. A bounded late-arrival audit may reject newly verified blocked captions without clicking or expanding posts.'
        };
    } catch (e) { return { error: 'Passive caption audit unavailable' }; }
};

// v313 console-context fallback. Userscript and DevTools may run in separate JS worlds.
// A native DOM event crosses those worlds; the result is a small, read-only JSON snapshot.
// Nothing here expands, hides, approves, bans, or relocates Facebook post elements.
const FB_PASSIVE_DIAG_AUDIT_EVENT_V313 = 'fbc-passive-caption-audit-request-v313';
const FB_PASSIVE_DIAG_RESULT_ELEMENT_V313 = 'fbc-passive-caption-audit-result-v313';
let __fbPassiveDiagAuditBridgeInstalledV313 = false;
const installFBPassiveDiagAuditBridgeV313 = () => {
    if (__fbPassiveDiagAuditBridgeInstalledV313) return;
    __fbPassiveDiagAuditBridgeInstalledV313 = true;
    onWindowEvent(document, FB_PASSIVE_DIAG_AUDIT_EVENT_V313, () => {
        try {
            const result = auditFBPassiveCaptionsV313();
            let output = document.getElementById(FB_PASSIVE_DIAG_RESULT_ELEMENT_V313);
            if (!output) {
                output = document.createElement('script');
                output.id = FB_PASSIVE_DIAG_RESULT_ELEMENT_V313;
                output.type = 'application/json';
                (document.head || document.documentElement).appendChild(output);
            }
            output.textContent = JSON.stringify(result);
        } catch (e) { /* Diagnostics must never interrupt Facebook. */ }
    }, false);
};
// Start observing BEFORE the rest of FBCleaner's startup and its early returns.
installFBPassiveDiagListenerV313();
installFBPassiveDiagAuditBridgeV313();

// ===== v314/v330/v331: all post surfaces, exact-ID approval-time caption veto =====
// Reuse the v313 cache. This preapproval check runs in the Classic scanner;
// the separate bounded late-arrival audit only checks exact-ID captions that
// missed the initial approval boundary. No expanded-click action is introduced.
const __fbPassivePagePreapprovalStatsV314 = {
    checks: 0, exactPreviewMatches: 0, blockedBeforeApproval: 0,
    hiddenOnlyBlocked: 0, matchedClean: 0, noExactRecord: 0,
    conflictingIdentity: 0, previewMismatch: 0, tooShortOrNotLonger: 0
};
// ===== v315: read-only arrival-vs-first-check timing (The 434 only) =====
// The timestamp is when the MAIN-world observer's postMessage is RECEIVED,
// not necessarily when Facebook's HTTP response first became available.
// There is no async wait, network-triggered scan or manipulation of Facebook's DOM.
const FB_PASSIVE_TIMING_LIMIT_V315 = 220;
const FB_PASSIVE_TIMING_AGE_V315 = 12 * 60 * 1000;

const noteFBPassiveTimingCaptionV315 = (sample, full, receivedAt) => {
    try {
        if (sample.receivedAt !== null || !full) return;
        sample.receivedAt = receivedAt;
        const normalized = normalizeFBPassiveDiagTextV313(full).toLowerCase();
        if (sample.previewCapped || sample.preview.length < 24 || normalized.length <= sample.preview.length + 10) {
            sample.prefix = 'not-verifiable';
            return;
        }
        if (!normalized.startsWith(sample.preview)) {
            sample.prefix = 'mismatch';
            return;
        }
        sample.prefix = 'verified';
        sample.previewBlocked = matchesAnyActiveRegex(sample.preview) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(sample.preview) ||
            matchesBlockedUrlCandidates(sample.preview);
        sample.fullBlocked = matchesAnyActiveRegex(full) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(full) ||
            matchesBlockedUrlCandidates(full);
    } catch (e) { sample.prefix = 'check-error'; }
};

const noteFBPassiveTimingFirstCheckV315 = (post, caption, keys) => {
    try {
        if (syncFBPassiveDiagRouteV313() !== '/four3four') return;
        const preview = normalizeFBPassiveDiagTextV313(caption.textContent || '').toLowerCase();
        // One record per post DOM identity and original truncated preview.
        // The same React slot may later be recycled into a different post.
        const signature = keys.join('|') + '::' + preview.slice(0, 180);
        const prior = __fbPassiveTimingByPostV315.get(post);
        if (prior?.signature === signature) return;
        const now = Date.now();
        // Hydrating a permalink later must not turn ONE Page post into two
        // first-check samples. Preserve the original timestamp and note the
        // exact ID appeared only after the first screening opportunity.
        if (prior && !prior.keys.length && keys.length && prior.preview === preview.slice(0, 1000)) {
            prior.keys = keys.slice(0, 12);
            prior.signature = signature;
            prior.identityAddedAfterCheck = true;
            const lateIdentityRecord = keys.map(key => __fbPassiveDiagRecordsV313.get(key))
                .filter(entry => entry && now - entry.at <= FB_PASSIVE_DIAG_MAX_AGE_V313)
                .sort((a, b) => a.at - b.at)[0];
            if (lateIdentityRecord) noteFBPassiveTimingCaptionV315(prior, lateIdentityRecord.text, lateIdentityRecord.at);
            return;
        }
        const sample = {
            slot: ++__fbPassiveTimingSequenceV315, signature,
            keys: keys.slice(0, 12), keysPresentAtFirstCheck: !!keys.length,
            identityAddedAfterCheck: false, preview: preview.slice(0, 1000),
            previewCapped: preview.length > 1000, previewChars: preview.length,
            checkedAt: now, receivedAt: null, terminalAt: null, terminal: 'not-observed',
            prefix: 'not-received', previewBlocked: false, fullBlocked: false
        };
        __fbPassiveTimingByPostV315.set(post, sample);
        __fbPassiveTimingSamplesV315.push(sample);
        // If the observer's text was already present, record its first cached receipt.
        // Never mistake missing identity for a late record.
        const existing = keys.map(key => __fbPassiveDiagRecordsV313.get(key))
            .filter(entry => entry && now - entry.at <= FB_PASSIVE_DIAG_MAX_AGE_V313)
            .sort((a, b) => a.at - b.at)[0];
        if (existing) noteFBPassiveTimingCaptionV315(sample, existing.text, existing.at);
        while (__fbPassiveTimingSamplesV315.length > FB_PASSIVE_TIMING_LIMIT_V315)
            __fbPassiveTimingSamplesV315.shift();
        // Age cleanup is read-only; weak post references are never retained here.
        while (__fbPassiveTimingSamplesV315.length &&
            now - __fbPassiveTimingSamplesV315[0].checkedAt > FB_PASSIVE_TIMING_AGE_V315)
            __fbPassiveTimingSamplesV315.shift();
    } catch (e) {}
};

const noteFBPassiveTimingArrivalV315 = (keys, text, at) => {
    try {
        if (__fbPassiveDiagRouteV313 !== '/four3four') return;
        const keySet = new Set(keys);
        for (const sample of __fbPassiveTimingSamplesV315) {
            if (sample.receivedAt !== null || !sample.keys.length ||
                !sample.keys.some(key => keySet.has(key))) continue;
            noteFBPassiveTimingCaptionV315(sample, text, at);
        }
    } catch (e) {}
};

const noteFBPassiveTimingTerminalV315 = (post, decision) => {
    try {
        if (__fbPassiveDiagRouteV313 !== '/four3four') return;
        const sample = __fbPassiveTimingByPostV315.get(post);
        if (sample && sample.terminalAt === null) {
            sample.terminalAt = Date.now();
            sample.terminal = decision;
        }
    } catch (e) {}
};

const getFBPassiveTimingAuditV315 = (route) => {
    if (route !== '/four3four') return { enabled: false, note: 'The 434 only; Home remains audit-only' };
    const now = Date.now();
    const samples = __fbPassiveTimingSamplesV315.filter(s =>
        now - s.checkedAt <= FB_PASSIVE_TIMING_AGE_V315);
    const bins = { '0-50ms': 0, '51-150ms': 0, '151-500ms': 0,
        '501-1500ms': 0, '1501-5000ms': 0, 'over-5000ms': 0 };
    const chooseBin = ms => ms <= 50 ? '0-50ms' : ms <= 150 ? '51-150ms' :
        ms <= 500 ? '151-500ms' : ms <= 1500 ? '501-1500ms' :
        ms <= 5000 ? '1501-5000ms' : 'over-5000ms';
    let noDomId = 0, identityAddedLater = 0, alreadyCached = 0, arrivedLate = 0,
        stillMissing = 0, arrivedAfterApproval = 0, arrivedBeforeDecision = 0,
        noTerminalDecision = 0, previewVerified = 0, mismatches = 0,
        hiddenOnlyBannedLate = 0, previewBlockedLate = 0;
    for (const s of samples) {
        if (!s.keysPresentAtFirstCheck) noDomId++;
        if (s.identityAddedAfterCheck) identityAddedLater++;
        if (!s.keys.length) continue;
        if (s.receivedAt === null) { stillMissing++; continue; }
        if (s.prefix === 'verified') previewVerified++;
        if (s.prefix === 'mismatch') mismatches++;
        if (s.receivedAt <= s.checkedAt) { alreadyCached++; continue; }
        arrivedLate++;
        bins[chooseBin(s.receivedAt - s.checkedAt)]++;
        if (s.terminalAt === null) noTerminalDecision++;
        else if (s.receivedAt > s.terminalAt && s.terminal === 'approved') {
            arrivedAfterApproval++;
            if (s.prefix === 'verified' && s.fullBlocked && !s.previewBlocked)
                hiddenOnlyBannedLate++;
        } else if (s.receivedAt <= s.terminalAt) arrivedBeforeDecision++;
        if (s.prefix === 'verified' && s.previewBlocked) previewBlockedLate++;
    }
    return {
        mode: 'READ-ONLY-observer-message-timing',
        measuredAt: new Date(now).toISOString(),
        enabled: true,
        sampledFirstChecks: samples.length,
        withoutExactDomIdentityAtFirstCheck: noDomId,
        identityAcquiredOnLaterRetry: identityAddedLater,
        withExactDomIdentityAtFirstCheck: samples.length - noDomId,
        recordAlreadyCachedAtCheck: alreadyCached,
        recordReceivedAfterCheck: arrivedLate,
        recordStillNotObserved: stillMissing,
        recordAfterApproval: arrivedAfterApproval,
        recordBeforeTerminalDecision: arrivedBeforeDecision,
        lateRecordWithoutTerminalDecision: noTerminalDecision,
        verifiedCaptionPrefixes: previewVerified,
        prefixMismatches: mismatches,
        hiddenOnlyBlockedAfterApproval: hiddenOnlyBannedLate,
        previewAlreadyBlockedAmongLate: previewBlockedLate,
        receptionDelayBuckets: bins,
        sample: samples.slice(-24).map(s => ({
            slot: s.slot, hadExactDomIdentityAtFirstCheck: s.keysPresentAtFirstCheck,
            identityAcquiredOnLaterRetry: s.identityAddedAfterCheck,
            decision: s.terminal, previewChars: s.previewChars,
            reception: !s.keys.length ? 'no-dom-id' : s.receivedAt === null ? 'not-observed' :
                s.receivedAt <= s.checkedAt ? 'already-cached' : 'after-first-check',
            msAfterCheck: s.receivedAt !== null && s.receivedAt > s.checkedAt ?
                s.receivedAt - s.checkedAt : null,
            msAfterDecision: s.receivedAt !== null && s.terminalAt !== null ?
                s.receivedAt - s.terminalAt : null,
            captionPrefix: s.prefix,
            hiddenOnlyBlocked: s.prefix === 'verified' && s.fullBlocked && !s.previewBlocked
        })),
        note: 'Timestamps measure when FBCleaner receives observer messages, not original HTTP response arrival. No decisions, visibility, or post DOM changed by timing instrumentation. Samples are bounded and route-scoped.'
    };
};

const getFBPassivePageCaptionVerdictV314 = (post) => {
    if (!isFBStrictFullCaptionRouteV330() || !post?.isConnected) return null;
    try {
        const caption = post.querySelector?.(
            '[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
        if (!caption || !hasFBTruncatedPostCaptionV331(post, caption)) return null;
        __fbPassivePagePreapprovalStatsV314.checks++;

        // DOM post ID is mandatory. A unique caption prefix alone NEVER bans a post.
        const keys = getFBPassiveDiagPostKeysV313(post);
        noteFBPassiveTimingFirstCheckV315(post, caption, keys);
        if (!keys.length) {
            __fbPassivePagePreapprovalStatsV314.noExactRecord++; return null;
        }
        let entry = null;
        const now = Date.now();
        for (const key of keys) {
            if (__fbPassivePageConflictingKeysV314.has(key)) {
                __fbPassivePagePreapprovalStatsV314.conflictingIdentity++; return null;
            }
            const found = __fbPassiveDiagRecordsV313.get(key);
            if (!found || now - found.at > FB_PASSIVE_DIAG_MAX_AGE_V313) continue;
            if (entry && (entry.identity !== found.identity || entry.text !== found.text)) {
                __fbPassivePagePreapprovalStatsV314.conflictingIdentity++; return null;
            }
            entry = found;
        }
        if (!entry) {
            __fbPassivePagePreapprovalStatsV314.noExactRecord++; return null;
        }
        // Confirm that the network message is THIS post's caption, not a linked
        // story or attachment whose ID happened to be present on the same card.
        const visible = getFBPassiveVisibleCaptionPrefixV330(caption).toLowerCase();
        const complete = normalizeFBPassiveDiagTextV313(entry.text).toLowerCase();
        if (visible.length < 24 || complete.length <= visible.length + 10) {
            __fbPassivePagePreapprovalStatsV314.tooShortOrNotLonger++; return null;
        }
        if (!complete.startsWith(visible)) {
            __fbPassivePagePreapprovalStatsV314.previewMismatch++; return null;
        }
        __fbPassivePagePreapprovalStatsV314.exactPreviewMatches++;
        const blocked = matchesAnyActiveRegex(entry.text) ||
            FB_VISIBLE_CAPTION_AI_WORD_V96.test(entry.text) ||
            matchesBlockedUrlCandidates(entry.text);
        if (blocked) {
            __fbPassivePagePreapprovalStatsV314.blockedBeforeApproval++;
            const previewBlocked = matchesAnyActiveRegex(visible) ||
                FB_VISIBLE_CAPTION_AI_WORD_V96.test(visible) ||
                matchesBlockedUrlCandidates(visible);
            if (!previewBlocked) __fbPassivePagePreapprovalStatsV314.hiddenOnlyBlocked++;
        } else {
            __fbPassivePagePreapprovalStatsV314.matchedClean++;
        }
        return { blocked };
    } catch (e) { return null; }
};

// Installation is near the existing startup hooks. Network observations populate
// the bounded caption cache and may queue one small, exact-ID viewport recheck.

// ===== v317/v330/v331: fail-closed preapproval for truncated post captions =====
// No one can reliably exclude hidden banned words if the full caption is not
// verifiable. Give the early streaming reader a very short, finite opportunity;
// then collapse ONLY that unverified truncated post. Never reveal it first,
// and never tie its visibility to a network event after approval.
const FB_434_CAPTION_GRACE_MS_V317 = 420;
const FB_HOME_CAPTION_GRACE_MS_V330 = 900;
const __fb434CaptionFirstCheckV317 = new WeakMap();
const __fb434NoGlimpseStatsV317 = {
    verifiedAllowed: 0,
    verifiedBlocked: 0,
    visibleCaptionBlocked: 0,
    heldForFullCaption: 0,
    unverifiableQuarantined: 0,
    blockedLinkBeforePaint: 0
};
const getFB434StrictCaptionResultV317 = (post, verdict, expectedGeneration) => {
    try {
        const route = syncFBPassiveDiagRouteV313();
        if (!isFBStrictFullCaptionRouteV330(route)) return 'not-applicable';
        const caption = post.querySelector?.(
            '[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
        if (!caption || !hasFBTruncatedPostCaptionV331(post, caption))
            return 'not-applicable';
        if (verdict) {
            __fb434CaptionFirstCheckV317.delete(post);
            if (verdict.blocked) __fb434NoGlimpseStatsV317.verifiedBlocked++;
            else __fb434NoGlimpseStatsV317.verifiedAllowed++;
            return verdict.blocked ? 'blocked' : 'verified-clean';
        }
        // A proven visible-caption violation needs no additional network wait.
        const preview = caption.textContent || '';
        if (matchesAnyActiveRegex(preview) || FB_VISIBLE_CAPTION_AI_WORD_V96.test(preview) ||
            matchesBlockedUrlCandidates(preview)) {
            __fb434NoGlimpseStatsV317.visibleCaptionBlocked++;
            __fb434CaptionFirstCheckV317.delete(post);
            return 'visible-blocked';
        }
        const now = Date.now();
        const graceMs = route === '/' || !isCurrentSpecificUrlSurface()
            ? FB_HOME_CAPTION_GRACE_MS_V330 : FB_434_CAPTION_GRACE_MS_V317;
        let first = __fb434CaptionFirstCheckV317.get(post);
        if (!first) {
            first = now;
            __fb434CaptionFirstCheckV317.set(post, first);
            // One finite deadline, INDEPENDENT of the classic generic retry count.
            // A long initial wrestler-storage load must never exhaust our final check.
            addTimeout(() => {
                try {
                    if (!isFBSpaGenerationCurrent(expectedGeneration) || !post.isConnected ||
                        syncFBPassiveDiagRouteV313() !== route ||
                        post.classList.contains('fb-post-approved') ||
                        post.classList.contains('fb-post-banned') ||
                        post.classList.contains('fb-element-banned')) return;
                    screenFBCanonicalPostNowV65(post, true, expectedGeneration);
                } catch (e) {}
            }, graceMs + 20);
        }
        if (now - first < graceMs) {
            __fb434NoGlimpseStatsV317.heldForFullCaption++;
            applyFBPostScreeningClassV60(post, true);
            return 'pending';
        }
        // A missing/conflicting caption is not a proven banned-word hit, but a
        // no-glimpse feed cannot safely approve its unverified hidden text.
        __fb434NoGlimpseStatsV317.unverifiableQuarantined++;
        __fb434CaptionFirstCheckV317.delete(post);
        return 'unverifiable';
    } catch (e) {
        // Never strand a visible-length Page slot behind a permanent paint gate.
        __fb434NoGlimpseStatsV317.unverifiableQuarantined++;
        return 'unverifiable';
    }
};

const __fbStablePostDecisionCacheV55 = new Map();
const FB_STABLE_POST_DECISION_TTL_V55 = 6 * 60 * 60 * 1000;
const FB_STABLE_POST_DECISION_LIMIT_V55 = 2400;

const rememberFBStablePostDecisionV55 = (post, decision) => {
    try {
        const keys = getFBIntrinsicStablePostKeysV55(post);
        if (!keys.length || (decision !== 'approved' && decision !== 'banned')) return;
        const now = Date.now();
        keys.forEach(key => __fbStablePostDecisionCacheV55.set(key, { decision, time: now }));
        if (__fbStablePostDecisionCacheV55.size > FB_STABLE_POST_DECISION_LIMIT_V55) {
            const ordered = Array.from(__fbStablePostDecisionCacheV55.entries()).sort((a, b) => a[1].time - b[1].time);
            ordered.slice(0, Math.max(1, ordered.length - FB_STABLE_POST_DECISION_LIMIT_V55)).forEach(([key]) => {
                __fbStablePostDecisionCacheV55.delete(key);
            });
        }
    } catch (e) {}
};

const getFBStablePostDecisionV55 = (post) => {
    try {
        if (!post?.isConnected || hasFBNativePostSkeleton(post)) return null;
        const keys = getFBIntrinsicStablePostKeysV55(post);
        if (!keys.length) return null;
        const now = Date.now();
        let decision = '';
        let hit = false;
        for (const key of keys) {
            const cached = __fbStablePostDecisionCacheV55.get(key);
            if (!cached) continue;
            if (now - cached.time > FB_STABLE_POST_DECISION_TTL_V55) {
                __fbStablePostDecisionCacheV55.delete(key);
                continue;
            }
            if (decision && decision !== cached.decision) return null;
            decision = cached.decision;
            hit = true;
        }
        return hit ? { cacheType: 'post', decision, reason: 'stable post identity v55', time: now } : null;
    } catch (e) { return null; }
};

const reopenFBRecycledPost = (post) => {
    try {
        if (!post?.classList) return false;
        // v312: a different post must never inherit a previous post's expansion exemption.
        __fbUserExpandedPostsV312.delete(post);
        forgetFBNativeSkeletonSnapshotV81(post);
        releaseFBFeedSlot(post);
        post.classList.remove('fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed', 'fb-native-skeleton-visible-v65');
        applyFBPostScreeningClassV60(post);
        post.removeAttribute('data-fb-v25-scan-complete');
        post.removeAttribute('data-fb-v25-showmore-clicked');
        post.removeAttribute('data-fb-v46-approved-key');
        post.removeAttribute('data-fb-v47-screen-start');
        post.removeAttribute('data-fb-v31-cache-type');
        post.removeAttribute('data-fb-v31-cache-decision');
        __fbElementDecisionCache.delete(post);
        __fbPostHydrationState.delete(post);
        try { __fbApprovedIdentityMismatchV55.delete(post); } catch (e) {}
        post.querySelectorAll?.('[role="article"]').forEach(article => {
            try { article.classList.remove('fb-post-approved'); } catch (e) {}
        });
        rememberFBPostScreenHeight(post);
        return true;
    } catch (e) { return false; }
};

const __fbApprovedIdentityMismatchV55 = new WeakMap();
const approvedPostIdentityChanged = (post) => {
    try {
        // Background tabs and native loading overlap are not evidence of a recycled post.
        // React can temporarily remove/reinsert permalink nodes while the page is hidden.
        if (document.hidden || hasFBNativePostSkeleton(post)) return false;
        const previous = post?.getAttribute?.('data-fb-v46-approved-key') || '';
        if (!previous) return false;
        const current = getFBStablePostIdentity(post);
        if (!current) return false;

        const previousKeys = parseFBStablePostIdentityV55(previous);
        const currentKeys = parseFBStablePostIdentityV55(current);
        // Upgrade an old v46 hash/weak key in place without revoking approval.
        if (!previousKeys.length || !currentKeys.length) {
            if (currentKeys.length) post.setAttribute?.('data-fb-v46-approved-key', current);
            __fbApprovedIdentityMismatchV55.delete(post);
            return false;
        }

        const previousSet = new Set(previousKeys);
        const overlap = currentKeys.some(key => previousSet.has(key));
        if (overlap) {
            const merged = Array.from(new Set([...previousKeys, ...currentKeys])).sort().slice(0, 16);
            post.setAttribute?.('data-fb-v46-approved-key', 'v55:' + merged.join('|'));
            __fbApprovedIdentityMismatchV55.delete(post);
            return false;
        }

        // A genuine recycled FeedUnit must present the same completely different canonical
        // identity for several visible, non-loading observations. One transient mutation is not enough.
        const now = Date.now();
        const state = __fbApprovedIdentityMismatchV55.get(post);
        if (!state || state.identity !== current || now - state.lastSeen > 1600) {
            __fbApprovedIdentityMismatchV55.set(post, { identity: current, firstSeen: now, lastSeen: now, observations: 1 });
            return false;
        }
        state.lastSeen = now;
        state.observations++;
        if (state.observations < 3 || now - state.firstSeen < 650) return false;
        __fbApprovedIdentityMismatchV55.delete(post);
        return true;
    } catch (e) { return false; }
};

const getFBPostHydrationSignature = (post) => {
    try {
        const textLength = Math.min(20000, String(post?.textContent || '').trim().length);
        const childCount = post?.childElementCount || 0;
        const articleCount = Math.min(12, post?.querySelectorAll?.('[role="article"]').length || 0);
        const linkCount = Math.min(80, post?.querySelectorAll?.('a[href]').length || 0);
        const imageCount = Math.min(40, post?.querySelectorAll?.('img, video').length || 0);
        const showMoreCount = Math.min(6, getShowMoreButtonsForPost(post).length);
        return [childCount, textLength, articleCount, linkCount, imageCount, showMoreCount].join('|');
    } catch (e) { return ''; }
};

// ===== v65 MUTATION-LOCAL CANONICAL POST PIPELINE =====
// Inspired by the architectural lesson from mature feed filters: touch only the post Facebook
// actually inserted, decide it in the MutationObserver turn, and leave React's surrounding tree alone.
const __fbPostScanRetryCountV65 = new WeakMap();

const getFBCanonicalPostV65 = (seed) => {
    try {
        const element = seed?.nodeType === 1 ? seed : seed?.parentElement;
        if (!element?.closest) return null;
        return getFBFeedUnitWrapper(element) ||
            element.closest?.(FB_CANONICAL_POST_SELECTOR_V65) || null;
    } catch (e) { return null; }
};

// v318: Facebook recommendation carousels may be approved after their internals
// are cosmetically hidden, creating the captured blank white FeedUnit. Recognize
// ONLY the carousel's own region/heading inside a home-feed post.
const isFBPeopleYouMayKnowFeedUnitV318 = (post) => {
    try {
        if (!post?.querySelector || !isFBHomeFeedSurface()) return false;
        if (post.querySelector('[role="region"][aria-label="Ihmisiä, jotka saatat tuntea"], [role="region"][aria-label="People You May Know"]')) return true;
        const headings = post.querySelectorAll('h2, h3');
        for (let i = 0; i < headings.length && i < 8; i++) {
            const title = String(headings[i].textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (title === 'ihmisiä, jotka saatat tuntea' || title === 'people you may know') return true;
        }
    } catch (e) {}
    return false;
};

const isFBPostScannerSafeCandidateV65 = (post) => {
    try {
        if (!post?.isConnected || !post.classList) return false;
        if (isFBMessengerPath(window.location.href) || isFBInsideEmbeddedChatSurfaceV56(post)) return false;
        if (isNotificationPanelElement(post) || isInsideComment(post) || isFBCommentSurfaceElement(post)) return false;
        if (post.closest?.('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')) return false;
        if (isFBSearchPagePath() && post.closest?.('[role="main"]')) return false;
        // v70: a real post may contain photo links or an embedded h1 that also occur in
        // profile headers. Do not reject the whole FeedUnit because a DESCENDANT matches
        // FB_PROFILE_HEADER_PROTECT_SELECTOR. Only reject nodes that themselves belong to
        // an actual header, while leaving the normal profile/header protections unchanged.
        if (post.matches?.(FB_PROFILE_HEADER_PROTECT_SELECTOR) ||
            post.closest?.(FB_PROFILE_HEADER_PROTECT_SELECTOR) ||
            isTopLeftSearchDropdownElement(post)) return false;
        return true;
    } catch (e) { return false; }
};

const scheduleFBPostScanRetryV65 = (post, expectedGeneration = getFBSpaGeneration()) => {
    try {
        if (!post?.isConnected) return;
        const attempts = (__fbPostScanRetryCountV65.get(post) || 0) + 1;
        __fbPostScanRetryCountV65.set(post, attempts);
        if (attempts > 12) return; // fail closed, but do not strand ordinary hydration after three tiny retries.
        const delay = attempts <= 3 ? attempts * 70 : Math.min(900, 220 + ((attempts - 3) * 110));
        addTimeout(() => {
            if (!isFBSpaGenerationCurrent(expectedGeneration) || !post.isConnected) return;
            screenFBCanonicalPostNowV65(post, true, expectedGeneration);
        }, delay);
    } catch (e) {}
};

// ===== v78: HOME FEED SCROLL-STABLE HYDRATION =====
// A React slot far ABOVE the viewport can hydrate long after it was passed. Do not
// let an old *undecided* slot receive a first-time approve/ban while the user is
// reading farther down; its real geometry can change and move every post beneath it.
// The existing viewport rescue resumes the same pending unit when the user scrolls
// back. This never defers terminal decisions or affects profiles/search/Messenger.
const shouldFBDeferPassedHomeFeedPostV78 = (post) => {
    try {
        if (!isFBHomeFeedSurface() || document.hidden || isFBFeedResumeRecoveryActiveV60()) return false;
        if (!post?.isConnected || post.classList?.contains('fb-post-approved') ||
            post.classList?.contains('fb-post-banned') || post.classList?.contains('fb-element-banned') ||
            post.getAttribute?.('data-fb-v25-scan-complete') === '1') return false;
        const viewportHeight = Math.max(1, window.innerHeight || document.documentElement?.clientHeight || 1);
        if ((window.scrollY || window.pageYOffset || 0) < Math.max(250, viewportHeight * 0.45)) return false;
        const rect = post.getBoundingClientRect?.();
        return !!(rect && rect.width > 0 && rect.bottom < -Math.min(220, viewportHeight * 0.2));
    } catch (e) { return false; }
};

const screenFBCanonicalPostNowV65 = (seed, forceRecheck = false, expectedGeneration = getFBSpaGeneration()) => {
    try {
        if (!isFBSpaGenerationCurrent(expectedGeneration)) return false;
        const post = getFBCanonicalPostV65(seed);
        if (!isFBPostScannerSafeCandidateV65(post)) return false;

        // v319: check an blocked primary-author signals BEFORE trusted-timeline release,
        // cached approvals and terminal-approved shortcuts. Do not block a post just
        // because this person appears as a recipient, commenter or link elsewhere.
        if (isFBBlockedPrimaryPostAuthorV319(post)) {
            if (!post.classList.contains('fb-post-banned')) {
                banPostAfterScan(post, 'blocked primary post author v319');
            }
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        // v327: both accounts, regardless of previous approved-cache state.
        // Never let a late sponsored badge or shopping CTA pass an early approval.
        const globalAdReasonV327 = getFBGlobalAdOrShoppingReasonV327(post);
        if (globalAdReasonV327) {
            if (!post.classList.contains('fb-post-banned')) {
                banPostAfterScan(post, globalAdReasonV327);
            }
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBNativeHydrationSlotV53(post);
            releaseFBTrustedTimelinePosts(post);
            return true;
        }

        // v318: check BEFORE the terminal-approved shortcut, so a carousel that
        // was prematurely approved loses its entire shell instead of leaving a gap.
        if (isFBPeopleYouMayKnowFeedUnitV318(post)) {
            banPostAfterScan(post, 'People You May Know carousel (whole FeedUnit) v318');
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        // v78: do not finalize a previously passed, still-undecided home-feed post
        // from a late mutation or fallback sweep. Its CSS no-glimpse state stays in
        // place until it approaches the viewport again. This happens before any
        // parent-shell release or transition from skeleton to real content.
        if (shouldFBDeferPassedHomeFeedPostV78(post)) {
            // A previously visible native skeleton can turn into real content while
            // far above the viewport. Retire its skeleton exemption immediately,
            // without approving or changing the slot's geometry.
            if (post.classList.contains('fb-native-skeleton-visible-v65') &&
                !isFBNativeHydrationOnlyPost(post, false)) {
                releaseFBNativeHydrationSlotV53(post);
                applyFBPostScreeningClassV60(post);
            }
            return false;
        }

        // A fresh post may arrive inside a Facebook shell that belonged to an older terminal
        // ban. Release that parent immediately; the new post itself remains no-glimpse screened.
        releaseFBTerminalParentShellForIncomingPostV67(post);

        if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) {
            if (!fbTerminalPostIdentityChangedV67(post)) return true;
            reopenFBRecycledBannedPostV67(post);
        }

        // Facebook's pure loading shell is allowed to stay layout-stable. No real post content is exposed:
        // the v65 CSS reveals only loading-state/progressbar descendants.
        if (isFBNativeHydrationOnlyPost(post, false)) {
            retainFBNativeHydrationSlotV53(post);
            return true;
        }
        releaseFBNativeHydrationSlotV53(post);
        showFBNativeSkeletonSnapshotWhilePendingV81(post);

        // v311: Static fallback names are ready, but storage can add wrestlers
        // that would otherwise appear briefly before a forced late ban.
        if (__fbWrestlerStorageInitialPendingV311 &&
            !(post.getAttribute('data-fb-v25-scan-complete') === '1' &&
              post.classList.contains('fb-post-approved'))) {
            applyFBPostScreeningClassV60(post, true);
            scheduleFBPostScanRetryV65(post, expectedGeneration);
            return false;
        }

        let terminalApproved = post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved');
        if (terminalApproved) {
            if (approvedPostIdentityChanged(post)) {
                // This is an actual recycled post, not a comment/video/widget hydration.
                reopenFBRecycledPost(post);
                terminalApproved = false;
            } else {
                // v78: ordinary childList changes NEVER revoke a stable approval.
                // Explicit policy refreshes can still ban new violations in place,
                // without first hiding and then re-approving an unchanged post.
                // v317: a new blocked attachment/link on an approved card must
                // be rejected in the SAME childList mutation turn, not 45ms later.
                // An explicit recheck must still catch an expanded caption.
                if (postHasBlockedLinksOrFbids(post)) {
                    banPostAfterScan(post, 'new blocked link/FBID in approved post v317');
                    __fb434NoGlimpseStatsV317.blockedLinkBeforePaint++;
                    return true;
                }
                if (forceRecheck) {
                    let reason = '';
                    if (postHasAIInfoTag(post)) reason = 'updated policy: Facebook AI-info disclosure';
                    else if (postCaptionMentionsStandaloneAIV96(post)) reason = 'updated policy: standalone AI caption term';
                    else if (hasRestrictedFeedCTAOrReels(post)) reason = 'updated policy: restricted feed content';
                    else if (matchesAnyActiveRegex(collectPostTextForScan(post))) reason = 'updated policy: blocked words/regex';
                    else if (postHasBlockedLinksOrFbids(post)) reason = 'updated policy: blocked FBID/URL';
                    if (reason) banPostAfterScan(post, reason);
                }
                return true;
            }
        }

        rememberFBPostScreenHeight(post);
        applyFBPostScreeningClassV60(post, true);
        post.classList.remove('fb-native-skeleton-visible-v65');

        // Do not let a cached early approval bypass an exact Join/Follow header signal.
        // This runs while the new post is still behind the existing paint gate.
        if (!forceRecheck && hasFBUnconnectedFeedHeaderCTAV77(post)) {
            banPostAfterScan(post, 'home-feed header Join/Follow CTA');
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        // v314/v330: Home and The 434, only before a terminal approval, and only when
        // exact-ID network text already exists and agrees with the visible preview.
        // Check BEFORE cached approvals, which otherwise bypass normal content scans.
        // No match means the Classic path proceeds immediately, without waiting.
        const fullCaptionVerdictV314 = getFBPassivePageCaptionVerdictV314(post);
        const strictCaptionV317 = getFB434StrictCaptionResultV317(post, fullCaptionVerdictV314, expectedGeneration);
        if (strictCaptionV317 === 'pending') return false;
        if (strictCaptionV317 === 'blocked' || strictCaptionV317 === 'visible-blocked' ||
            strictCaptionV317 === 'unverifiable') {
            banPostAfterScan(post, strictCaptionV317 === 'blocked'
                ? 'exact-ID full network caption before approval v314'
                : strictCaptionV317 === 'visible-blocked'
                ? 'blocked term in visible truncated caption before approval v317'
                : 'unverifiable truncated caption quarantined before approval v330');
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        if (!forceRecheck && applyCachedFBPostDecision(post)) {
            __fbPostScanRetryCountV65.delete(post);
            return true;
        }

        const decided = evaluatePostForBan(post);
        if (decided === false) {
            scheduleFBPostScanRetryV65(post, expectedGeneration);
            return false;
        }
        __fbPostScanRetryCountV65.delete(post);
        return true;
    } catch (e) {
        const post = getFBCanonicalPostV65(seed);
        if (post) {
            try { applyFBPostScreeningClassV60(post, true); } catch (ignored) {}
            scheduleFBPostScanRetryV65(post, expectedGeneration);
        }
        return false;
    }
};

const collectFBCanonicalPostsV65 = (root, output = new Set(), limit = 48) => {
    try {
        const element = root?.nodeType === 1 ? root : root?.parentElement;
        if (!element) return output;
        const add = (candidate) => {
            if (output.size >= limit || !candidate) return;
            const post = getFBCanonicalPostV65(candidate) || candidate;
            if (post?.isConnected) output.add(post);
        };
        add(element.closest?.(FB_CANONICAL_POST_SELECTOR_V65));
        if (element.matches?.(FB_CANONICAL_POST_SELECTOR_V65)) add(element);
        const descendants = element.querySelectorAll?.(FB_CANONICAL_POST_SELECTOR_V65) || [];
        for (let i = 0; i < descendants.length && output.size < limit; i++) add(descendants[i]);
    } catch (e) {}
    return output;
};

// ===== v69: viewport-first recovery for invisible virtual feed slots =====
// v65's childList-only observer can miss attribute/text hydration and the old document
// fallback selected the FIRST cards, rather than the cards next to the scrollbar.
// Only feed-item geometry is read: no parent rewrites, network calls, or content exposure.
const getFBVisibleCanonicalPostsV69 = (limit = 16) => {
    const found = new Set();
    const ranked = [];
    try {
        if (document.hidden || isFBNoPostScanUrl() || isFBSearchPagePath() ||
            isFBTrustedProfileTimelineSurface() || isFBMessengerPath()) return [];
        const height = Math.max(1, window.innerHeight || document.documentElement?.clientHeight || 1);
        const padding = Math.min(600, Math.round(height * 0.55));
        const nodes = document.querySelectorAll?.(FB_CANONICAL_POST_SELECTOR_V65) || [];
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            const post = getFBCanonicalPostV65(node) || node;
            if (!post?.isConnected || found.has(post)) continue;
            found.add(post);
            const rect = post.getBoundingClientRect?.();
            if (!rect || rect.width < 10 || rect.height < (isFBHomeFeedSurface() ? 1 : 4) ||
                rect.bottom < -padding || rect.top > height + padding) continue;
            const distance = Math.abs((rect.top + rect.bottom) / 2 - height / 2);
            ranked.push({ post, distance });
        }
        ranked.sort((a, b) => a.distance - b.distance);
        return ranked.slice(0, Math.max(1, limit)).map(entry => entry.post);
    } catch (e) { return []; }
};

const scanFBCanonicalPostsInRootV65 = (root = document, limit = 48, forceApprovedRecheck = false) => {
    try {
        const posts = new Set();
        if (root?.nodeType === 9) {
            // Prioritize the actual viewport, not the first posts left above us by Facebook.
            getFBVisibleCanonicalPostsV69(limit).forEach(post => posts.add(post));
            // v78: a home feed can retain dozens of old wrappers above the scrollbar.
            // Never use them to fill the fallback scan budget after the viewport pass.
            // Local insertion mutations and the existing scroll rescue still screen
            // incoming/approaching posts. Other surfaces retain their original fallback.
            if (posts.size < limit && !isFBHomeFeedSurface()) {
                const nodes = root.querySelectorAll?.(FB_CANONICAL_POST_SELECTOR_V65) || [];
                for (let i = 0; i < nodes.length && posts.size < limit; i++) {
                    const post = getFBCanonicalPostV65(nodes[i]) || nodes[i];
                    if (post) posts.add(post);
                }
            }
        } else {
            collectFBCanonicalPostsV65(root, posts, limit);
        }
        posts.forEach(post => screenFBCanonicalPostNowV65(post, forceApprovedRecheck));
        return posts.size;
    } catch (e) { return 0; }
};

// ===== v85: NO-GLIMPSE FIRST-VIEWPORT UNDECIDED POST RESCUE =====
// The document-start CSS must hide new real posts before the policy scanner approves
// them. Facebook sometimes constructs a complete first FeedUnit before the usual
// childList path claims it; leaving the gate active until the 7-second maintenance
// interval makes a huge apparently empty rectangle. Never relax that safety gate.
// Instead, screen only visible, stable, still-undecided canonical posts with the
// EXISTING full policy evaluator. The very small startup burst covers hydration
// that occurs between the initial pass and Facebook's later asynchronous commits.
let __fbViewportRescueGenerationV85 = -1;
let __fbViewportRescueLastAtV85 = 0;
let __fbViewportRescueQueuedV85 = false;
const __fbViewportRescueLastAttemptV85 = new WeakMap();
const __fbViewportRescueLastTraceV85 = new WeakMap();

const isFBViewportRescueSurfaceV85 = () => {
    try {
        return !__fbCleanupRan && !document.hidden && isFBHomeFeedSurface() &&
            !isFBNoPostScanUrl() && !isFBMessengerPath() &&
            !isFBTrustedProfileTimelineSurface() &&
            !document.documentElement?.classList.contains('fb-comment-overlay-active-v35') &&
            document.documentElement?.classList.contains('fb-feed-screening-gate-v46');
    } catch (e) { return false; }
};

const traceFBViewportRescueV85 = (event, post, reason, extra = null) => {
    try {
        const signature = event + ':' + reason;
        if (__fbViewportRescueLastTraceV85.get(post) === signature) return;
        __fbViewportRescueLastTraceV85.set(post, signature);
        const rect = post.getBoundingClientRect?.();
        traceFBNativeSkeletonV82(event, null, reason, {
            pos: post.getAttribute?.('aria-posinset') || '',
            pagelet: !!post.getAttribute?.('data-pagelet'),
            y: Math.round(rect?.y || 0), h: Math.round(rect?.height || 0),
            stable: !!post.querySelector?.(FB_STABLE_POST_CONTENT_SELECTOR_V52),
            approved: post.classList.contains('fb-post-approved'),
            pending: post.classList.contains('fb-post-screening-v47'),
            ...(extra || {})
        });
    } catch (e) {}
};

const rescueFBVisibleUndecidedPostsV85 = (expectedGeneration = getFBSpaGeneration()) => {
    try {
        if (!isFBSpaGenerationCurrent(expectedGeneration) || !isFBViewportRescueSurfaceV85()) return 0;
        const candidates = getFBVisibleCanonicalPostsV69(12);
        let recovered = 0;
        let examined = 0;
        const now = Date.now();
        for (const post of candidates) {
            if (examined >= 8 || !post?.isConnected || !post.classList) continue;
            if (post.classList.contains('fb-post-approved') ||
                post.classList.contains('fb-feed-unit-approved') ||
                post.classList.contains('fb-post-banned') ||
                post.classList.contains('fb-element-banned') ||
                post.getAttribute('data-fb-v25-scan-complete') === '1' ||
                post.classList.contains('fb-post-screening-v47') ||
                post.classList.contains('fb-post-resume-screening-v60') ||
                post.classList.contains('fb-native-skeleton-visible-v65')) continue;
            // Don't turn a genuine Facebook loading skeleton into an early approval.
            if (isFBNativeHydrationOnlyPost(post, false)) continue;
            // A half-built shell must remain behind the existing no-glimpse gate.
            if (!post.querySelector?.(FB_STABLE_POST_CONTENT_SELECTOR_V52)) continue;
            if (now - (__fbViewportRescueLastAttemptV85.get(post) || 0) < 280) continue;
            __fbViewportRescueLastAttemptV85.set(post, now);
            examined++;
            if (!isFBPostScannerSafeCandidateV65(post)) {
                let reason = 'scanner-safe-candidate-false';
                if (post.matches?.(FB_PROFILE_HEADER_PROTECT_SELECTOR) ||
                    post.closest?.(FB_PROFILE_HEADER_PROTECT_SELECTOR)) reason = 'protected-header';
                else if (isFBInsideEmbeddedChatSurfaceV56(post)) reason = 'embedded-chat';
                else if (isInsideComment(post) || isFBCommentSurfaceElement(post)) reason = 'comments';
                else if (isNotificationPanelElement(post)) reason = 'notifications';
                else if (post.closest?.('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')) reason = 'overlay';
                traceFBViewportRescueV85('viewport-skip-v85', post, reason);
                continue;
            }
            const result = screenFBCanonicalPostNowV65(post, false, expectedGeneration);
            const decision = post.classList.contains('fb-post-approved') ? 'approved' :
                post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned') ? 'banned' :
                post.classList.contains('fb-post-screening-v47') ? 'pending' :
                result ? 'handled-no-terminal' : 'still-undecided';
            traceFBViewportRescueV85('viewport-scan-v85', post, decision);
            if (decision === 'approved' || decision === 'banned') recovered++;
        }
        return recovered;
    } catch (e) { return 0; }
};

const queueFBViewportUndecidedRescueV85 = () => {
    try {
        if (!isFBViewportRescueSurfaceV85()) return;
        const now = Date.now();
        if (__fbViewportRescueQueuedV85 || now - __fbViewportRescueLastAtV85 < 340) return;
        __fbViewportRescueQueuedV85 = true;
        __fbViewportRescueLastAtV85 = now;
        const expectedGeneration = getFBSpaGeneration();
        addTimeout(() => {
            __fbViewportRescueQueuedV85 = false;
            rescueFBVisibleUndecidedPostsV85(expectedGeneration);
        }, 110);
    } catch (e) { __fbViewportRescueQueuedV85 = false; }
};

const startFBViewportStartupRescueV85 = () => {
    try {
        if (!isFBHomeFeedSurface() || isFBNoPostScanUrl() || document.hidden) return;
        const generation = getFBSpaGeneration();
        if (__fbViewportRescueGenerationV85 === generation) return;
        __fbViewportRescueGenerationV85 = generation;
        // A finite startup catch-up, not a second permanent feed polling loop.
        [0, 140, 400, 850, 1550, 2800, 4600, 6600].forEach(delay => {
            addTimeout(() => rescueFBVisibleUndecidedPostsV85(generation), delay);
        });
    } catch (e) {}
};

const queueFBPostForSingleScan = (seed, delay = 90, expectedGeneration = getFBSpaGeneration()) => {
    try {
        // v65 compatibility entry point: the decision is local and immediate. Keeping the
        // signature lets older callers survive without reintroducing hydration polling.
        screenFBCanonicalPostNowV65(seed, false, expectedGeneration);
    } catch (e) {}
};

const approvePostAfterScan = (post, reason = '') => {
    try {
        noteFBPassiveTimingTerminalV315(post, 'approved');
        forgetFBNativeSkeletonSnapshotV81(post);
        releaseFBFeedSlot(post);
        try { releaseFBNativeHydrationSlotV53(post); } catch (e) {}
        const wasHardHiddenByFBCleaner = hasFBCleanerHardHideClass(post);
        post.classList.remove('fb-post-banned', 'fb-element-banned', 'fb-group-suggestions-banned', 'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-post-screening-v47', 'fb-post-resume-screening-v60', 'fb-native-skeleton-visible-v65', 'fb-specific-url-loading-skeleton-v27');
        post.classList.add('fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed');
        post.setAttribute('data-fb-v25-scan-complete', '1');
        post.removeAttribute('data-fb-v47-screen-start');
        post.removeAttribute('data-fb-v67-terminal-key');
        const approvedKey = getFBStablePostIdentity(post);
        if (approvedKey) post.setAttribute('data-fb-v46-approved-key', approvedKey);
        __fbPostHydrationState.delete(post);
        post.style?.removeProperty('--fb-v47-screen-height');
        if (wasHardHiddenByFBCleaner) clearFBHideStyles(post);
        post.querySelectorAll?.('[role="article"]').forEach(article => {
            try { article.classList.add('fb-post-approved'); } catch (e) {}
        });
        markFBFeedUnitApproved(post);
        rememberApprovedPostForBrowsing(post);
        rememberFBElementDecision(post, 'post', 'approved', reason);
        rememberFBStablePostDecisionV55(post, 'approved');
    } catch (e) {}
};

const banPostAfterScan = (post, reason = 'blocked post content') => {
    try {
        noteFBPassiveTimingTerminalV315(post, 'banned');
        __fbUserExpandedPostsV312.delete(post);
        forgetFBNativeSkeletonSnapshotV81(post);
        // A trusted timeline's unconditional reveal CSS must not resurrect an
        // explicitly banned author after React has stamped trusted approval.
        post.classList.remove('fb-post-approved', 'fb-feed-unit-approved', 'fb-trusted-profile-post-v50', 'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding', 'fb-post-screening-v47', 'fb-post-resume-screening-v60', 'fb-native-skeleton-visible-v65');
        post.querySelectorAll?.('[role="article"]').forEach(article => {
            try { article.classList.remove('fb-post-approved', 'fb-trusted-profile-post-v50'); } catch (e) {}
        });
        post.setAttribute('data-fb-v25-scan-complete', '1');
        post.removeAttribute('data-fb-v47-screen-start');
        post.removeAttribute('data-fb-v46-approved-key');
        const terminalKeyV67 = getFBStablePostIdentity(post);
        if (terminalKeyV67) post.setAttribute('data-fb-v67-terminal-key', terminalKeyV67);
        else post.removeAttribute('data-fb-v67-terminal-key');
        __fbPostHydrationState.delete(post);
        post.style?.removeProperty('--fb-v47-screen-height');
        rememberFBElementDecision(post, 'post', 'banned', reason);
        rememberFBStablePostDecisionV55(post, 'banned');
        hideElementHard(post, 'fb-post-banned');
        collapseFBFeedSlot(post);
        devLog('🚫 Post hidden by v25.4.25 scanner: ' + reason);
    } catch (e) {}
};

// v326: conservative author-only lane for standalone timeline cards.
// The former :has(profile_name) selector could identify an ancestor wrapping
// several posts. Never ban anything without proving this is a SINGLE complete
// post and its OWN first heading link is an exact blocked-profile fingerprint.
const FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325 =
    'div.html-div.x8cjs6t.x3sou0m.x80vd3b.x12u81az';

const isFBSingleStandalonePostWithBlockedAuthorV326 = (card) => {
    try {
        if (!card?.matches?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325)) return false;
        if (card.closest?.('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], [role="navigation"]') ||
            isNotificationPanelElement(card) || isFBCommentSurfaceElement(card)) return false;
        // A shared timeline container or nested story wrapper must FAIL OPEN.
        if (card.querySelector?.('[role="feed"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"]') ||
            card.querySelector?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325)) return false;
        const headings = card.querySelectorAll('[data-ad-rendering-role="profile_name"] :is(h2, h3)');
        if (headings.length !== 1) return false;
        const stories = card.querySelectorAll('[data-ad-rendering-role="story_message"]');
        if (stories.length !== 1) return false;
        // A post timestamp/permalink anchors the heading to one actual story.
        const timestamp = card.querySelector('a[href*="/permalink.php?story_fbid="], a[href*="/posts/"]');
        if (!timestamp) return false;
        const authorHref = headings[0].querySelector('a[href]')?.getAttribute('href') || '';
        if (!authorHref) return false;
        const keys = getFBProfileKeysFromUrl(authorHref);
        if (!keys.size) return false;
        for (const key of keys) {
            if (FB_BLOCKED_POST_AUTHOR_FINGERPRINTS_V319.has(getFBPrimaryAuthorFingerprintV319(key))) return true;
        }
    } catch (e) {}
    return false;
};

const scrubFBBlockedStandaloneProfileAuthorsV325 = (root = document, limit = 32) => {
    try {
        if (!isFBStrictElementAccount() || isFBMessengerPath() ||
            isFBNoPostScanUrl() || isFBHomeFeedSurface() || isFBSearchPagePath()) return 0;
        const path = (location.pathname || '/').toLowerCase();
        const profileRoute = (path === '/profile.php' &&
                /^\d{5,}$/.test(new URLSearchParams(location.search).get('id') || '') &&
                ['', 'timeline', 'posts'].includes((new URLSearchParams(location.search).get('sk') || '').toLowerCase())) ||
            (/^\/[a-z0-9._-]+(?:\/(?:posts|timeline))?\/?$/i.test(path) &&
                !/^\/(?:friends|groups|pages|marketplace|messages|messenger|notifications|search|photo|photos|videos|watch|reel|reels|stories|events|gaming|settings|help|share|people)(?:\/|$)/i.test(path));
        if (!profileRoute) return 0;
        const matches = new Set();
        const add = card => {
            if (card?.isConnected && matches.size < limit) matches.add(card);
        };
        if (root?.nodeType === 1) {
            if (root.matches?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325)) add(root);
            add(root.closest?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325));
        }
        const candidates = root?.querySelectorAll?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325) || [];
        for (let i = 0; i < candidates.length && matches.size < limit; i++) add(candidates[i]);
        let banned = 0;
        for (const card of matches) {
            if (!isFBSingleStandalonePostWithBlockedAuthorV326(card)) continue;
            if (!card.classList.contains('fb-post-banned')) {
                // Only the proven one-post card is hidden. Do NOT collapse an ancestor
                // or mark a shared React FeedUnit as banned on this fallback path.
                hideElementHard(card, 'fb-post-banned');
                card.classList.remove('fb-post-approved', 'fb-feed-unit-approved', 'fb-trusted-profile-post-v50');
                card.classList.add('fb-feed-slot-banned-v49');
                card.setAttribute('data-fb-v49-collapsed-slot', '1');
                card.setAttribute('data-fb-v25-scan-complete', '1');
            }
            banned++;
        }
        return banned;
    } catch (e) { return 0; }
};

const postHasBlockedLinksOrFbids = (post) => {
    try {
        const links = post.querySelectorAll('a[href], [data-fbid], [data-profileid], [data-pageid], [data-hovercard], [data-store], [data-ft]');
        for (let i = 0; i < links.length && i < 220; i++) {
            const el = links[i];
            if (!el || isInsideComment(el) || isNotificationPanelElement(el)) continue;
            const signal = safeDecodeFBValue([
                el.href || '',
                el.getAttribute && el.getAttribute('href') || '',
                el.getAttribute && el.getAttribute('data-fbid') || '',
                el.getAttribute && el.getAttribute('data-profileid') || '',
                el.getAttribute && el.getAttribute('data-pageid') || '',
                el.getAttribute && el.getAttribute('data-hovercard') || '',
                el.getAttribute && el.getAttribute('data-store') || '',
                el.getAttribute && el.getAttribute('data-ft') || ''
            ].join(' '));
            if (matchesAnyBlockedFbid(signal) || matchesBlockedUrlCandidates(signal)) return true;
        }
    } catch (e) {}
    return false;
};

const evaluatePostForBan = (post) => {
    try {
        if (isFBInsideEmbeddedChatSurfaceV56(post)) {
            try { releaseFBEmbeddedChatPostScannerStateV56(post?.ownerDocument || document); } catch (e) {}
            return true;
        }
        if (isFBMessengerPath(window.location.href)) {
            try { releaseFBMessengerPostScannerState(post?.ownerDocument || document); } catch (e) {}
            return true;
        }
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(post?.ownerDocument || document);
            return true;
        }
        if (!post || isNotificationPanelElement(post) || isInsideComment(post)) return true;
        if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) return true;
        post.classList.remove('fb-post-pending', 'fb-post-scanning', 'fb-post-expanding');

        if (isFBBlockedPrimaryPostAuthorV319(post)) {
            banPostAfterScan(post, 'blocked primary post author v319');
            return true;
        }
        const globalAdReasonV327 = getFBGlobalAdOrShoppingReasonV327(post);
        if (globalAdReasonV327) {
            banPostAfterScan(post, globalAdReasonV327);
            return true;
        }
        if (postHasAIInfoTag(post)) {
            banPostAfterScan(post, 'Facebook AI-info disclosure tag');
            return true;
        }
        if (postCaptionMentionsStandaloneAIV96(post)) {
            banPostAfterScan(post, 'standalone AI term in post caption');
            return true;
        }
        if (hasRestrictedFeedCTAOrReels(post)) {
            banPostAfterScan(post, 'restricted CTA/recommendation or verified Reels carousel');
            return true;
        }

        const fullPostText = collectPostTextForScan(post);
        if (matchesAnyActiveRegex(fullPostText) || matchesBlockedUrlCandidates(fullPostText)) {
            banPostAfterScan(post, 'blocked words/regex or link-domain text');
            return true;
        }
        if (postHasBlockedLinksOrFbids(post)) {
            banPostAfterScan(post, 'blocked FBID/URL in post');
            return true;
        }

        // A positive allowlist hit is recorded only after every hard-block
        // check has passed. It never overrides a blocked person, URL or CTA.
        approvePostAfterScan(post, matchesAnyAllowedWordRegex(fullPostText)
            ? 'allowed word/regex (no blocked signals)' : 'no blocked signals');
        return true;
    } catch (e) {
        // v65 fail closed. Keep the no-glimpse screen and let the bounded retry lane try again.
        return false;
    }
};

// v45: Facebook often swaps an inner [role=article] after the outer FeedUnit has already
// received its final approval. Inherit that terminal approval onto replacement descendants
// instead of treating them as brand-new posts and leaving a ghost-white pseudo overlay behind.
const inheritApprovedPostState = (candidate) => {
    try {
        if (!candidate || candidate.nodeType !== 1 || !candidate.closest || isFBInsideEmbeddedChatSurfaceV56(candidate) || isFBEmbeddedChatMutationNodeV56(candidate)) return false;
        const approvedRoot = candidate.closest([
            'div[data-pagelet^="FeedUnit_"].fb-post-approved',
            'div[data-pagelet^="TimelineFeedUnit_"].fb-post-approved',
            '[role="feed"] [role="article"].fb-post-approved'
        ].join(','));
        if (!approvedRoot || approvedRoot.classList.contains('fb-post-banned') || approvedRoot.classList.contains('fb-element-banned')) return false;
        if (approvedPostIdentityChanged(approvedRoot)) {
            reopenFBRecycledPost(approvedRoot);
            return false;
        }

        const stampApproved = (node) => {
            try {
                if (!node || !node.classList) return;
                if (node.matches?.('[role="article"]')) node.classList.add('fb-post-approved');
                node.classList.remove('fb-post-screening-v47', 'fb-post-resume-screening-v60', 'fb-post-pending', 'fb-post-scanning', 'fb-post-expanding');
            } catch (e) {}
        };

        stampApproved(candidate);
        candidate.querySelectorAll?.('[role="article"], .fb-post-screening-v47').forEach(stampApproved);
        return true;
    } catch (e) {
        return false;
    }
};

const markUnapprovedPostScreens = (root = document) => {
    try {
        // v65: claiming and deciding happen together. No separate hidden queue can strand a card.
        scanFBCanonicalPostsInRootV65(root, root?.nodeType === 9 ? 48 : 24, false);
    } catch (e) {}
};

const scanAndBanEntirePosts = () => {
    try {
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        if (isFBNoPostScanUrl(window.location.href) || updateFBCommentOverlayClass()) return;
        // Compatibility/fallback audit only: unresolved canonical posts, bounded hard.
        scanFBCanonicalPostsInRootV65(document, 32, false);
    } catch (e) {
        console.log('Error scanning canonical posts v65: ' + e.message);
    }
};

// v25.4.30: visible-feed fast lane.
// Full post scanning still exists and still runs, but the first visible home-feed posts are
// evaluated immediately so the main feed does not sit blank waiting for the general cadence.
const scanVisibleHomeFeedPostsFast = () => {
    try {
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        if (!isFBHomeFeedSurface() || isFBNoPostScanUrl(window.location.href)) return;
        if (isSafeWhitelistedPath(window.location.pathname, window.location.href)) return;

        const nodes = document.querySelectorAll(FB_CANONICAL_POST_SELECTOR_V65);
        let processed = 0;
        const seen = new WeakSet();
        const viewportBottom = (window.innerHeight || 900) + 1000;
        const viewportTop = -500;
        for (let i = 0; i < nodes.length && processed < 12; i++) {
            const post = getFBCanonicalPostV65(nodes[i]) || nodes[i];
            if (!post || seen.has(post) || !isFBPostScannerSafeCandidateV65(post)) continue;
            seen.add(post);
            if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) continue;
            if (post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved')) continue;
            try {
                const rect = post.getBoundingClientRect?.();
                if (rect && (rect.top > viewportBottom || rect.bottom < viewportTop)) continue;
            } catch (e) {}
            processed++;
            screenFBCanonicalPostNowV65(post, false);
        }
    } catch (e) {}
};


// ===== v55 BACKGROUND-TAB FEED RECOVERY =====
// Background throttling lets Facebook recycle/rehydrate FeedUnits without normal paint timing.
// Terminal approvals must win over stale outer slot classes, while genuinely new units still
// remain behind the normal one-shot gate until scanned.
let __fbFeedMutatedWhileHiddenV55 = false;
const recoverFBFeedAfterVisibilityReturnV55 = () => {
    try {
        if (document.hidden || isFBMessengerPath(window.location.href) || isFBNoPostScanUrl(window.location.href)) return;

        // v65: Facebook may recycle cards while backgrounded. Re-screen a bounded set of
        // canonical posts; do not restore/guess outer virtualization-slot state.
        scanFBCanonicalPostsInRootV65(document, 36, false);
        __fbFeedMutatedWhileHiddenV55 = false;
    } catch (e) {}
};

const noteFBFeedResumeMutationV60 = () => {
    try {
        if (__fbFeedResumeRecoveryActiveV60 && !document.hidden) {
            __fbFeedResumeLastMutationAtV60 = Date.now();
        }
    } catch (e) {}
};

const finishFBFeedResumeRecoveryV60 = () => {
    try {
        if (!__fbFeedResumeRecoveryActiveV60) return;
        __fbFeedResumeRecoveryActiveV60 = false;
        __fbFeedResumeRecoveryStartedAtV60 = 0;
        __fbFeedResumeLastMutationAtV60 = 0;
        __fbFeedResumeRecoveryTimerV60 = 0;

        document.querySelectorAll('.fb-post-resume-screening-v60').forEach(post => {
            try {
                post.classList.remove('fb-post-resume-screening-v60');
                if (post.getAttribute?.('data-fb-v25-scan-complete') !== '1' &&
                    !post.classList.contains('fb-post-approved') &&
                    !post.classList.contains('fb-post-banned') &&
                    !post.classList.contains('fb-element-banned')) {
                    post.classList.add('fb-post-screening-v47');
                }
            } catch (e) {}
        });

        updateFBHomeFeedGateClass();
        scanFBCanonicalPostsInRootV65(document, 24, false);
        scheduleFBPostHydrationRetry();
    } catch (e) {}
};

const scheduleFBFeedResumeRecoveryV60 = (delay = 180) => {
    try {
        if (!__fbFeedResumeRecoveryActiveV60 || document.hidden) return;
        if (__fbFeedResumeRecoveryTimerV60) {
            clearTimeout(__fbFeedResumeRecoveryTimerV60);
            __fbTimers.timeouts.delete(__fbFeedResumeRecoveryTimerV60);
        }
        __fbFeedResumeRecoveryTimerV60 = addTimeout(() => {
            __fbFeedResumeRecoveryTimerV60 = 0;
            if (!__fbFeedResumeRecoveryActiveV60 || document.hidden) return;

            recoverFBFeedAfterVisibilityReturnV55();

            const now = Date.now();
            const elapsed = now - __fbFeedResumeRecoveryStartedAtV60;
            const quietFor = now - __fbFeedResumeLastMutationAtV60;
            if ((elapsed >= FB_FEED_RESUME_MIN_MS_V60 && quietFor >= FB_FEED_RESUME_QUIET_MS_V60) ||
                elapsed >= FB_FEED_RESUME_MAX_MS_V60) {
                finishFBFeedResumeRecoveryV60();
                return;
            }
            scheduleFBFeedResumeRecoveryV60(180);
        }, delay);
    } catch (e) {}
};

const beginFBFeedResumeRecoveryV60 = () => {
    try {
        if (document.hidden || isFBMessengerPath(window.location.href) || isFBNoPostScanUrl(window.location.href)) return false;
        const now = Date.now();
        __fbFeedResumeRecoveryActiveV60 = true;
        __fbFeedResumeRecoveryStartedAtV60 = now;
        __fbFeedResumeLastMutationAtV60 = now;
        document.documentElement?.classList.remove('fb-feed-screening-gate-v46');

        // Move any undecided screening state into the non-collapsing resume lane before
        // the first foreground paint settles.
        document.querySelectorAll('.fb-post-screening-v47').forEach(post => {
            try {
                post.classList.remove('fb-post-screening-v47');
                post.classList.add('fb-post-resume-screening-v60');
                post.style?.removeProperty('--fb-v47-screen-height');
                releaseFBFeedSlot(post);
            } catch (e) {}
        });

        recoverFBFeedAfterVisibilityReturnV55();
        scheduleFBFeedResumeRecoveryV60(140);
        return true;
    } catch (e) {
        __fbFeedResumeRecoveryActiveV60 = false;
        return false;
    }
};

// IMPORTANT: This function must stay separate for focused restricted-word cleanup
const deleteRestrictedWords = () => {
    try {
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        const selectors = [
            '[role="article"]',
            '[role="article"].x1lliihq',
            '[role="article"] .x1yztbdb',
            '[role="article"] .x1hc1fzr',
            'div.x1iyjqo2.x1vjfegm',
    		'svg[aria-label="Meta AI:n profiilikuva"]',
    		'svg[aria-label*="Meta AI profile"]',
    		'a[aria-label="Meta AI"]',
    		'div[aria-label="Meta AI"]',
    		'span[aria-label="Meta AI"]',
            'div.x78zum5.x1q0g3np.x1qughib.xz9dl7a.xn6708d.x1120s5i.x1ye3gou',
            'div.x10l6tqk.xwa60dl.x1d8287x.x19991ni.xwji4o3.x1vjfegm.xg01cxk.x47corl',
            'div.x1iyjqo2.x1vjfegm',
            'div.x6s0dn4.x78zum5.x1qughib.x1iorvi4.xjkvuk6',
            '.x1y71gwh',
            '.x1p5oq8j',
            'div.xieb3on:nth-child(1)',
            'div.xieb3on:nth-child(1) > svg:nth-child(1)',
            '.x1p5oq8j > div:nth-child(2)',
            'div.x6s0dn4.x78zum5.x1qughib.x1iorvi4.xjkvuk6',
    		'a[aria-label*="20. heinäkuu klo 14.53"]',
    		'a[href*="facebook.com/permalink"][aria-label*="20. heinäkuu klo 14.53"]'
        ];

        let removedCount = 0;
        document.querySelectorAll(selectors.join(','))
            .forEach(element => {
                if (isSafeElement(element) || isTopLeftSearchDropdownElement(element) ||
                    isNotificationPanelElement(element)) return;
                if (isFBCommentSurfaceElement(element)) return;
                if (isProfileHeaderProtectedArea(element)) return;
                if (__fbRestrictedWordsChecked.has(element)) return;
                __fbRestrictedWordsChecked.add(element);

                const elementToRemove = element.closest('[role="article"]') || element;
                // Approved/banned posts are intentionally final decisions; do not re-scan them here.
                if (elementToRemove.classList.contains('fb-post-approved') || elementToRemove.classList.contains('fb-post-banned') || elementToRemove.classList.contains('fb-element-banned')) return;

                const shouldUseCommentSafePostText = !!(
                    elementToRemove && elementToRemove.matches && elementToRemove.matches('[role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')
                );
                let elementText = shouldUseCommentSafePostText
                    ? collectPostTextForScan(elementToRemove)
                    : normalizeFBText(element.innerText || element.textContent || '');
                let isRegexBlocked = matchesAnyActiveRegex(elementText);
                if (!isRegexBlocked) {
                    const shadowText = collectOpenShadowTextScoped(element, {
                        maxHostSearchNodes: 120,
                        maxShadowHosts: 6,
                        maxTextNodes: 60,
                        maxShadowNodes: 40,
                        maxChars: 6000,
                        maxDepth: 1,
                        includeAttributes: false
                    });
                    if (shadowText) {
                        elementText = normalizeFBText(elementText + ' ' + shadowText);
                        isRegexBlocked = matchesAnyActiveRegex(elementText);
                    }
                }
                const isRestricted = false;

                if (isRestricted || isRegexBlocked) {
                    // UPDATED: Do not hide approved posts (even if comments have banned content)
                    if (!elementToRemove.classList.contains('fb-post-approved') && !elementToRemove.classList.contains('fb-post-banned') && !elementToRemove.classList.contains('fb-element-banned')) {
                        elementToRemove.classList.add('fb-element-banned');
                        elementToRemove.style.setProperty('display', 'none', 'important');
                        elementToRemove.style.setProperty('visibility', 'hidden', 'important');
                        elementToRemove.style.setProperty('opacity', '0', 'important');
                        elementToRemove.style.setProperty('pointer-events', 'none', 'important');
                        elementToRemove.style.setProperty('position', 'absolute', 'important');
                        elementToRemove.style.setProperty('left', '-9999px', 'important');
                        elementToRemove.style.setProperty('top', '-9999px', 'important');
                        elementToRemove.style.setProperty('height', '0', 'important');
                        elementToRemove.style.setProperty('width', '0', 'important');
                        elementToRemove.style.setProperty('overflow', 'hidden', 'important');
                        removedCount++;
                    }
                }
            });

        if (removedCount > 0) {
            devLog(`Removed ${removedCount} elements with restricted words`);
        }
    } catch (e) {
        console.log('Error deleting restricted words: ' + e.message);
    }
};

// ENHANCED: Instant search result filtering with comprehensive blocking
const FB_SEARCH_FILTER_VERSION = 'search-strict-v36';

const stripFBSearchResultFalseNativeImmunity = (result) => {
    try {
        if (!result || !result.classList) return;
        result.classList.remove(
            'fb-comments-protected',
            'fb-post-approved',
            'fb-feed-unit-approved',
            'fb-post-processed',
            'fb-post-pending',
            'fb-post-scanning',
            'fb-post-expanding'
        );
    } catch (e) {}
};

const processSearchResults = () => {
    try {
        updateFBSearchPageClass();

        if (!isFBSearchPagePath()) return;
        refreshAccountScopedFilters();

        const searchSelectors = [
            '[role="main"] [role="article"]',
            '[role="main"] li[role="row"]',
            '[role="main"] div[role="option"]',
            '[role="main"] div[data-testid="search-result"]',
            '[role="main"] div[role="presentation"]',
            '[role="main"] a[aria-describedby]',
            '[role="main"] a[href*="facebook.com/profile.php"]',
            '[role="main"] a[href*="facebook.com/"][aria-describedby]'
        ];

        const seenContainers = new WeakSet();
        const pushAttrs = (el, chunks) => {
            if (!el || !el.getAttribute) return;
            [
                'href', 'src', 'alt', 'aria-label', 'title', 'id', 'aria-describedby',
                'data-hovercard', 'data-profileid', 'data-profile-id', 'data-pageid',
                'data-page-id', 'data-fbid', 'data-userid', 'data-ownerid',
                'data-store', 'data-ft', 'data-fbcleaner-urlsig'
            ].forEach(attr => {
                try {
                    const value = el.getAttribute(attr);
                    if (value) chunks.push(value);
                } catch (e) {}
            });
        };

        const getSearchResultContainer = (seed) => {
            try {
                if (!seed || !seed.closest) return seed;
                return seed.closest('[role="main"] [role="article"], [role="main"] li[role="row"], [role="main"] div[data-testid="search-result"], [role="main"] div[role="option"], [role="main"] div[role="presentation"]') || seed;
            } catch (e) {
                return seed;
            }
        };

        searchSelectors.forEach(selector => {
            document.querySelectorAll(selector).forEach(seed => {
                try {
                    // 25.1.5 behavior: do not process top/header/nav search UI.
                    // This is the key part for the native recent-search dropdown.
                    if (seed.closest('[role="banner"]') || seed.closest('[role="navigation"]') || isTopLeftSearchDropdownElement(seed)) return;

                    const result = getSearchResultContainer(seed);
                    if (!result || seenContainers.has(result)) return;
                    seenContainers.add(result);
                    if (result.closest('[role="banner"]') || result.closest('[role="navigation"]') || isTopLeftSearchDropdownElement(result)) return;

                    // v36: previous comment-overlay protection may have blessed search posts as
                    // fb-comments-protected/fb-post-approved because FB reuses nested role=article.
                    // Search gets its own decision here, always.
                    stripFBSearchResultFalseNativeImmunity(result);

                    const chunks = [];
                    chunks.push(result.textContent || result.innerText || '');
                    pushAttrs(result, chunks);
                    let resultHasBlockedProfileAlias = false;
                    if (result.querySelectorAll) {
                        const signalNodes = result.querySelectorAll('a[href], img[src], img[alt], [aria-label], [title], [data-hovercard], [data-profileid], [data-profile-id], [data-pageid], [data-page-id], [data-fbid], [data-userid], [data-ownerid], [data-store], [data-ft], [data-fbcleaner-urlsig]');
                        for (let i = 0; i < signalNodes.length && i < 140; i++) {
                            const el = signalNodes[i];
                            pushAttrs(el, chunks);
                            if (!resultHasBlockedProfileAlias) {
                                try {
                                    const href = el.matches?.('a[href]') ? (el.href || el.getAttribute('href') || '') : '';
                                    if (href && isFBBlockedProfileAliasUrl(href)) resultHasBlockedProfileAlias = true;
                                } catch (e) {}
                            }
                        }
                    }

                    const signalRaw = chunks.join(' ');
                    const signal = normalizeFBText(signalRaw);
                    const anchorNodes = Array.from(result.querySelectorAll ? result.querySelectorAll('a[href]') : []);
                    const hrefParts = [];
                    for (let i = 0; i < anchorNodes.length && i < 40; i++) {
                        const href = anchorNodes[i].href || anchorNodes[i].getAttribute('href') || '';
                        if (href) hrefParts.push(href);
                        if (!resultHasBlockedProfileAlias && href && isFBBlockedProfileAliasUrl(href)) {
                            resultHasBlockedProfileAlias = true;
                        }
                    }
                    const hrefs = hrefParts.join(' ');
                    const decodedHrefs = safeDecodeFBValue(hrefs);
                    const percentSpacedSignal = `${signal} ${decodedHrefs}`.replace(/\s+/g, '%20');
                    const processedKey = `${FB_SEARCH_FILTER_VERSION}|${fbDynamicWrestlerVersion}|${__fbBlockedProfileAliases.size}|${signal.length}|${hrefs.length}|${signal.slice(0, 900)}`;

                    if (result.classList.contains('fb-search-processed') && result.getAttribute('data-processed-key-v32') === processedKey) return;

                    result.classList.add('fb-search-processed');
                    result.setAttribute('data-processed-key-v32', processedKey);
                    // v39: the full normalized search signal can be large. It is only used for
                    // processing in this function; keep a tiny marker instead of duplicating it in the DOM.
                    result.setAttribute('data-processed-text', '1');

                    let isBlocked = false;

                    // Important: active regexes, including dynamic wrestler names, must override search-result
                    // safe-word shields. Otherwise descriptions containing banned names can slip through.
                    if (matchesAnyActiveRegex(signal)) isBlocked = true;
                    if (!isBlocked && resultHasBlockedProfileAlias) isBlocked = true;
                    if (!isBlocked && matchesAnyBlockedFbid(`${signal} ${hrefs}`)) isBlocked = true;
                    if (!isBlocked && matchesBlockedUrlCandidates(`${signal} ${hrefs}`)) isBlocked = true;
                    if (!isBlocked && matchesBlockedUrlCandidates(percentSpacedSignal)) isBlocked = true;
                    if (!isBlocked && matchesBlockedUrlCandidates(`${hrefs} ${signal}`)) isBlocked = true;

                    if (isBlocked) {
                        hideElementHard(result, 'fb-search-banned');
                        result.classList.remove('fb-search-approved');
                    } else {
                        if (isSafeElement(result)) return;
                        result.classList.add('fb-search-approved');
                        result.classList.remove('fb-search-banned');
                        result.style.removeProperty('display');
                        result.style.removeProperty('visibility');
                        result.style.removeProperty('opacity');
                        result.style.removeProperty('pointer-events');
                        result.style.removeProperty('position');
                        result.style.removeProperty('left');
                        result.style.removeProperty('top');
                        result.style.removeProperty('height');
                        result.style.removeProperty('width');
                        result.style.removeProperty('overflow');
                    }
                } catch (e) {}
            });
        });
    } catch (e) {
        console.log('Error processing search results: ' + e.message);
    }
};

// IMPORTANT: This function must stay separate for focused restricted-phrase cleanup
const deleteRestrictedPhrases = () => {
    try {
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        if (!isFBCosmeticElementHidingAllowed()) return;
        // Cache processed header elements across runs to avoid re-processing
        const processedElements = __fbRestrictedPhraseHeadersChecked;

        let removedPostCount = 0;
        // Only process new feed articles
        document.querySelectorAll('[role="feed"] [role="article"]:not([data-processed])').forEach((post) => {
            if (isProfileHeaderProtectedArea(post)) return;
            if (post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved')) return;
            // Mark as processed to avoid re-processing
            post.dataset.processed = "true";

            // Check for restricted button text first (fastest check), including buttons inside open Shadow DOM.
            let shouldRemove = false;
            const buttons = querySelectorAllOpenShadowScoped(post, 'div[role="button"], button[role="button"], button', {
                maxNodes: 60,
                maxHostSearchNodes: 120,
                maxShadowHosts: 6,
                maxDepth: 1
            });

            // Use faster for loop instead of Array.from.some
            for (let i = 0; i < buttons.length && !shouldRemove; i++) {
                const btnText = collectLightAndOpenShadowTextScoped(
                    buttons[i],
                    (buttons[i].innerText || buttons[i].textContent || ''),
                    {
                        maxHostSearchNodes: 50,
                        maxShadowHosts: 4,
                        maxTextNodes: 35,
                        maxShadowNodes: 25,
                        maxChars: 2200,
                        maxDepth: 1,
                        includeAttributes: true
                    }
                );
                const normalizedBtnText = String(btnText || '').replace(/\s+/g, ' ').trim().toLowerCase();
                if (matchesFBTextRegexListV331(FB_RESTRICTED_FEED_CTA_TEXT, normalizedBtnText)) {
                    shouldRemove = true;
                }
            }

            // If no restricted buttons, check for phrases in key elements only
            if (!shouldRemove) {
                // Only check headings and key containers rather than all text, including open Shadow DOM.
                const keyElements = querySelectorAllOpenShadowScoped(post, 'h2, h3, h4, div.x1heor9g, div[role="button"], button', {
                    maxNodes: 90,
                    maxHostSearchNodes: 140,
                    maxShadowHosts: 6,
                    maxDepth: 1
                });

                for (let i = 0; i < keyElements.length && !shouldRemove; i++) {
                    const text = collectLightAndOpenShadowTextScoped(
                        keyElements[i],
                        (keyElements[i].innerText || keyElements[i].textContent || ''),
                        {
                            maxHostSearchNodes: 70,
                            maxShadowHosts: 4,
                            maxTextNodes: 45,
                            maxShadowNodes: 35,
                            maxChars: 3500,
                            maxDepth: 1,
                            includeAttributes: false
                        }
                    );

                    if (matchesAnyRestrictedPhraseRegex(text)) shouldRemove = true;
                }
            }

            if (!shouldRemove && hasRestrictedFeedCTAOrReels(post)) {
                shouldRemove = true;
            }

            if (shouldRemove) {
                // Hide/remove the whole FeedUnit wrapper when possible so blank shells do not remain.
                const targetPost = getFBFeedUnitWrapper(post) || post;
                if (!targetPost.classList.contains('fb-post-banned') && !targetPost.classList.contains('fb-element-banned')) {
                    targetPost.classList.remove('fb-feed-unit-approved', 'fb-post-approved');
                    targetPost.classList.add('fb-element-banned');
                    targetPost.style.display = 'none';
                    targetPost.style.visibility = 'hidden';

                    hideElementHard(targetPost, 'fb-element-banned');
                    removedPostCount++;
                }
            }
        });

        // Look for non-article restricted content (like Reels sections)
        // Use more specific selectors and skip already processed elements
        const headerSelectors = 'h2.html-h2, h3.html-h3, h2, h3, div.html-h2.xdj266r, [aria-label="Kelat"][role="region"], [aria-label="Reels"][role="region"]';
        let removedHeaderCount = 0;
        document.querySelectorAll(headerSelectors).forEach(header => {
            // Skip if already processed or in navigation
            if (processedElements.has(header) ||
                header.closest('header') ||
                header.closest('[role="navigation"]') ||
                header.closest('[role="banner"]') ||
                isProfileHeaderProtectedArea(header)) {
                return;
            }

            // Mark as processed
            processedElements.add(header);

            const headerText = collectLightAndOpenShadowTextScoped(
                header,
                (header.innerText || header.textContent || ''),
                {
                    maxHostSearchNodes: 80,
                    maxShadowHosts: 4,
                    maxTextNodes: 45,
                    maxShadowNodes: 35,
                    maxChars: 3500,
                    maxDepth: 1,
                    includeAttributes: false
                }
            );

            // Check if this is a restricted header
            let isRestricted = false;
            if (matchesAnyRestrictedPhraseRegex(headerText)) isRestricted = true;

            if (isRestricted) {
                // Find the parent section/container
                let container = null;

                // Try these containers in order
                if (!container) container = getFBFeedUnitWrapper(header);
                if (!container) container = header.closest('[role="article"]');
                if (!container) container = header.closest('div.x1lliihq');
                if (!container) container = header.closest('div.x1ye3gou');
                if (!container) container = header.closest('div.x78zum5:not([role="navigation"])');

                // Only remove if it's a valid container (not navigation and has size)
                if (container &&
                    !(container.getAttribute('data-fb-v25-scan-complete') === '1' && container.classList.contains('fb-post-approved')) &&
                    !container.closest('[role="navigation"]') &&
                    !container.closest('[role="banner"]') &&
                    container.offsetHeight > 40) {

                    // Hide first, then remove
                    if (!container.classList.contains('fb-post-banned') && !container.classList.contains('fb-element-banned')) {
                        container.classList.add('fb-element-banned');
                        container.style.display = 'none';

                        // React-safe: keep Facebook-owned container mounted and hard-hidden.
                        hideElementHard(container, 'fb-element-banned');
                        removedHeaderCount++;
                    }
                }
            }
        });

        if (removedPostCount > 0 || removedHeaderCount > 0) {
            devLog(`Removed ${removedPostCount} posts and ${removedHeaderCount} headers with restricted phrases`);
        }
    } catch (e) {
        console.log('Error deleting restricted phrases: ' + e.message);
    }
};

// v43: restricted-phrase work is owned by the main observer/cadence router.
// Keep this entry point for compatibility, but do not install a second body-wide observer.
let __fbPhrasesObserverInstalled = false;
const observeForRestrictedPhrases = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        if (!document.body || __fbPhrasesObserverInstalled) return;
        __fbPhrasesObserverInstalled = true;
        // v65: post filtering is owned by the canonical mutation pipeline. Keep this legacy
        // entry point installed for compatibility without starting another feed-wide audit.
    } catch (e) {}
};

// More efficient initialization
if (document.readyState === 'loading') {
    onWindowEvent(window, 'DOMContentLoaded', observeForRestrictedPhrases, false);
} else {
    // Use requestIdleCallback for non-blocking initialization if available (tracked to avoid leaks)
    addIdleCallback(observeForRestrictedPhrases);
}

// Function to delete "People You May Know" sections
const deletePeopleYouMayKnow = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        const selectors = [
            'div[aria-label="People You May Know"]',
            'div[aria-label="Ihmisiä, jotka saatat tuntea"]',
            'a[href="https://www.facebook.com/friends/suggestions/"]',
            'div[aria-label="Näytä suosituksia"]',
            'a[href="https://www.facebook.com/friends/"]',
            'a[aria-label="Kaverit"][href*="/friends"]',
            'a[aria-label="Friends"][href*="/friends"]',
            'a[href="/friends/"]',
            'div[aria-label="Kaverit"] > span.x1lliihq',
            'li.x1iyjqo2.xmlsiyf.x1hxoosp.x1l38jg0.x1awlv9s.x1i64zmx.x1gz44f',
            '.x1us19tq > div:nth-child(1) > div:nth-child(1) > ul:nth-child(1) > li:nth-child(2) > div:nth-child(1) > a:nth-child(1)',
            'div.x1i10hfl:nth-child(13)',
            'div.x1i10hfl:nth-child(13) > div:nth-child(1)',
            'div.x1i10hfl:nth-child(13) > div:nth-child(2)',
            'div.x1i10hfl:nth-child(13) > div:nth-child(3)',
            '.x6s0dn4.x1obq294.x5a5i1n:has(.x1gslohp > span:empty)',
            'svg[aria-label="Meta AI:n profiilikuva"]',
            'svg[aria-label*="Meta AI profile"]',
            'div.x1gefphp.xf7dkkf.x1l90r2v.xv54qhq.xyamay9.x1e56ztr.x78zum5.x9f619.x1olyfxc.x15x8krk.xde0f50.x5a5i1n.x1obq294.x6s0dn4:nth-of-type(6)',
            '.xjkvuk6.x1iorvi4.x1qughib.x78zum5.x6s0dn4',
            '.x1vjfegm.x1iyjqo2',
            'div.x1a02dak:nth-child(3) > div:nth-child(1)',
            'div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2) > div:nth-child(1)',
            'div.xnp8db0:nth-child(4) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(1)',
            '.x1ye3gou.x1120s5i.xn6708d.xz9dl7a.x1qughib.x1q0g3np.x78zum5',
            '.xbbxn1n.xwxc41k.xxbr6pl.x1p5oq8j.xl56j7k.xdt5ytf.x78zum5.x6s0dn4.x1mh8g0r.xat24cr.x11i5rnm.xdj266r.html-div',
            '.x1exxf4d.x1y71gwh.x1nb4dca.xu1343h.x1lq5wgf.xgqcy7u.x30kzoy.x9jhf4c.x13fuv20.xu3j5b3.x1q0q8m5.x26u7qi.x178xt8z.xm81vs4.xso031l.xy80clv.xev17xk.x1xmf6yo',
            /* ENHANCED: All PYMK selectors for instant hiding */
            '.xquyuld.x10wlt62.x6ikm8r.xh8yej3.x9f619.xt3gfkd.xu5ydu1.xdney7k.x1qpq9i9.x1jx94hy.x1ja2u2z.x1n2onr6',
            '.x1xmf6yo.xev17xk.xy80clv.xso031l.xm81vs4.x178xt8z.x26u7qi.x1q0q8m5.xu3j5b3.x13fuv20.x9jhf4c.x30kzoy.xgqcy7u.x1lq5wgf.xu1343h.x1nb4dca.x1y71gwh.x1exxf4d',
            'svg[viewBox="0 0 112 112"][width="112"][height="112"].xfx01vb.x1lliihq.x1tzjh5l.x1k90msu.x2h7rmj.x1qfuztq',
            'div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.x6s0dn4.x78zum5.xdt5ytf.xl56j7k.x1p5oq8j.x64bnmy.xwxc41k.x13jy36j',
            'div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x8cjs6t.x13fuv20.x178xt8z',
            'div.x1exxf4d.xpv9jar.x1nb4dca.x1nmn18.x1obq294.x5a5i1n.xde0f50.x15x8krk.x13fuv20.x18b5jzi.x1q0q8m5.x1t7ytsu.x178xt8z.x1lun4ml.xso031l.xpilrb4.xev17xk.x1xmf6yo'
        ];

        let deletedCount = 0;
        document.querySelectorAll(selectors.join(','))
            .forEach(element => {
                if (isTopLeftSearchDropdownElement(element) || isNotificationPanelElement(element)) return;
                if (!element.classList.contains('fb-element-banned')) {
                    element.classList.add('fb-element-banned');
                    element.style.setProperty('display', 'none', 'important');
                    element.style.setProperty('visibility', 'hidden', 'important');
                    element.style.setProperty('opacity', '0', 'important');
                    element.style.setProperty('pointer-events', 'none', 'important');
                    element.style.setProperty('position', 'absolute', 'important');
                    element.style.setProperty('left', '-9999px', 'important');
                    element.style.setProperty('top', '-9999px', 'important');
                    element.style.setProperty('height', '0', 'important');
                    element.style.setProperty('width', '0', 'important');
                    element.style.setProperty('overflow', 'hidden', 'important');
                    deletedCount++;
                }
            });

        if (deletedCount > 0) {
            devLog(`Deleted ${deletedCount} "People You May Know" elements`);
        }
    } catch (e) {
        console.log('Error deleting People You May Know: ' + e.message);
    }
};

// Delete specific elements
const deleteElement = () => {
    try {
        if (!isFBCosmeticElementHidingAllowed()) return;
        const selectors = [
            'div[aria-label="Näytä suosituksia"].x1i10hfl.xjbqb8w.x1ejq31n.xd10rxx.x1sy0etr.x17r0tee.x972fbf.xcfux6l.x1qhh985.xm0m39n.x1ypdohk.xe8uvvx.xdj266r.x11i5rnm.xat24cr.x1mh8g0r.xexx8yu.x4uap5',
            'div.xsgj6o6.xw3qccf.x1xmf6yo.x1w6jkce.xusnbm3 div[aria-label="Näytä suosituksia"]',
            'div[aria-label="Näytä suosituksia"] .x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.xl56j7k.x6s0dn4.xozqiw3.x1q0g3np.xi112ho.x17zwfj4.x585lrc.x1403ito.x',
            'div[aria-label="Näytä suosituksia"] .x1ey2m1c.xds687c.x17qophe.xg01cxk.x47corl.x10l6tqk.x13vifvy.x1ebt8du.x19991ni.x1dhq9h.x1o1ewxj.x3x9cwd.x1e5q0jg.x3x9cwd',
            'div.xsgj6o6.xw3qccf.x1xmf6yo.x1w6jkce.xusnbm3 div[aria-label="Näytä suosituksia"] .x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.xl56j7k.x6s0dn4.xozqiw3.x1q0g3np.xi112ho.x17zwfj4.x585lrc.x1403ito.x',
            'div.xsgj6o6.xw3qccf.x1xmf6yo.x1w6jkce.xusnbm3 div[aria-label="Näytä suosituksia"] .x1ey2m1c.xds687c.x17qophe.xg01cxk.x47corl.x10l6tqk.x13vifvy.x1ebt8du.x19991ni.x1dhq9h.x1o1ewxj.x3x9cwd',
            'div.x1exxf4d.x1y71gwh.x1nb4dca.xu1343h.x1lq5wgf.xgqcy7u.x30kzoy.x9jhf4c.x13fuv20.xu3j5b3.x1q0q8m5.x26u7qi.x178xt8z.xm81vs4.xso031l.xy80clv.xev17xk.x1xmf6yo',
    		'[aria-label="Näytä suositukset"]',
            '[role="button"][aria-label="Näytä suositukset"]'
        ];

        let deletedCount = 0;
        document.querySelectorAll(selectors.join(','))
            .forEach(element => {
                if (!element.classList.contains('fb-element-banned')) {
                    element.classList.add('fb-element-banned');
                    element.style.setProperty('display', 'none', 'important');
                    element.style.setProperty('visibility', 'hidden', 'important');
                    element.style.setProperty('opacity', '0', 'important');
                    element.style.setProperty('pointer-events', 'none', 'important');
                    element.style.setProperty('position', 'absolute', 'important');
                    element.style.setProperty('left', '-9999px', 'important');
                    element.style.setProperty('top', '-9999px', 'important');
                    element.style.setProperty('height', '0', 'important');
                    element.style.setProperty('width', '0', 'important');
                    element.style.setProperty('overflow', 'hidden', 'important');
                    deletedCount++;
                }
            });

        if (deletedCount > 0) {
            devLog(`Deleted ${deletedCount} specific elements`);
        }
    } catch (e) {
        console.log('Error deleting specific elements: ' + e.message);
    }
};

const updateSpecificUrlNoGlimpseClass = () => {
    try {
        if (!document.documentElement) return false;
        syncFBEarlyFeedGateV311();
        const active = isCurrentSpecificUrlSurface();
        document.documentElement.classList.toggle('fb-specific-url-noglimpse-v26', active);
        return active;
    } catch (e) {
        return false;
    }
};

const isSpecificUrlNonFeedModule = (element) => {
    try {
        if (!element || !element.closest) return false;
        if (!isCurrentSpecificUrlSurface()) return false;
        if (isSpecificUrlDangerousGlobal(element)) return false;

        const main = element.closest('[role="main"], main');
        if (!main) return false;

        // Never classify the actual feed / feed cards as profile chrome.
        if (element.closest('[role="feed"], [data-pagelet="ProfileTimeline"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="article"]')) return false;

        const aria = fbNotifNorm(element.getAttribute?.('aria-label') || '');
        const pagelet = String(element.getAttribute?.('data-pagelet') || '').toLowerCase();
        const text = fbNotifNorm((element.innerText || element.textContent || '').slice(0, 900));
        const href = fbNotifNorm(element.getAttribute?.('href') || '');

        if (pagelet.includes('profiletiles') || pagelet.includes('profileintro') || pagelet.includes('profileabout') || pagelet.includes('profilefeatured')) return true;
        if (/^(photos|kuvat|recommended|suositeltua|suositellut|suositukset)$/.test(aria)) return true;
        if (href.includes('/photos') || href.includes('/media_set') || href.includes('/videos')) return true;

        // Profile-page side modules often expose these headings but do not have stable aria labels.
        if (text) {
            const looksLikePhotos = /^(photos|kuvat)(\s|$)/i.test(text) || text.includes('photo album') || text.includes('kuva-album');
            const looksRecommended = text.includes('recommended') || text.includes('recommendations') || text.includes('suositeltu') || text.includes('suositeltua') || text.includes('suositellut') || text.includes('sinulle suositeltua');
            if ((looksLikePhotos || looksRecommended) && !element.closest('[role="feed"], [role="article"]')) return true;
        }
    } catch (e) {}
    return false;
};

const hideSpecificUrlNonFeedModule = (element) => {
    try {
        if (!element || !element.style || !isSpecificUrlNonFeedModule(element)) return false;
        element.classList.add('fb-specific-url-nonfeed-hidden-v26');
        element.style.setProperty('display', 'none', 'important');
        element.style.setProperty('visibility', 'hidden', 'important');
        element.style.setProperty('opacity', '0', 'important');
        element.style.setProperty('pointer-events', 'none', 'important');
        element.style.setProperty('position', 'absolute', 'important');
        element.style.setProperty('left', '-9999px', 'important');
        element.style.setProperty('top', '-9999px', 'important');
        element.style.setProperty('width', '0', 'important');
        element.style.setProperty('height', '0', 'important');
        element.style.setProperty('overflow', 'hidden', 'important');
        element.style.setProperty('content-visibility', 'hidden', 'important');
        return true;
    } catch (e) {}
    return false;
};


// ===== v67 SPECIFIC PAGE SEMANTIC CHROME COLLAPSE =====
const FB_SPECIFIC_PAGE_RECOMMENDATION_HEADINGS_V67 = [
    /^suositeltu$/i, /^suositellut$/i, /^suositeltua$/i, /^suositukset$/i,
    /^recommended$/i, /^recommendations$/i, /^suggested$/i
];
const FB_SPECIFIC_PAGE_POST_HEADINGS_V67 = [/^julkaisut$/i, /^posts$/i];

const getFBExactHeadingTextV67 = (element) => {
    try { return fbNotifNorm(element?.innerText || element?.textContent || ''); }
    catch (e) { return ''; }
};

const getFBSpecificPageRecommendationShellV67 = (heading) => {
    try {
        if (!heading?.isConnected || !isCurrentSpecificUrlSurface()) return null;
        if (heading.closest?.('[role="feed"], [role="article"]')) return null;
        const main = heading.closest?.('[role="main"], main');
        if (!main) return null;

        // The 434's actual recommended box is an x1yztbdb card, TEN ancestors above
        // its heading. The previous seven-level climb stopped inside the card and
        // frequently missed the whole shell. Require an exact heading on a supported URL.
        const capturedCard = heading.closest?.('div.x1yztbdb');
        if (capturedCard && main.contains(capturedCard) &&
            !capturedCard.querySelector?.('[role="feed"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) {
            const headings = capturedCard.querySelectorAll?.('h1,h2,h3,h4,[role="heading"]') || [];
            let containsPostsHeading = false;
            for (let i = 0; i < headings.length && i < 40; i++) {
                if (matchesFBTextRegexListV331(FB_SPECIFIC_PAGE_POST_HEADINGS_V67, getFBExactHeadingTextV67(headings[i]))) {
                    containsPostsHeading = true;
                    break;
                }
            }
            if (!containsPostsHeading) return capturedCard;
        }

        // Semantic fallback for layouts where Facebook changes the card class.
        // Stop BEFORE a shared wrapper also containing the actual Julkaisut/Posts feed.
        let best = heading.parentElement || heading;
        let current = best;
        for (let depth = 0; current && current !== main && depth < 15; depth++, current = current.parentElement) {
            if (current.matches?.('[role="feed"], [role="article"], [role="navigation"], [role="banner"], header, nav, footer')) break;
            if (current.querySelector?.('[role="feed"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) break;

            const headings = current.querySelectorAll?.('h1,h2,h3,h4,[role="heading"]') || [];
            let containsPostsHeading = false;
            for (let i = 0; i < headings.length && i < 40; i++) {
                if (matchesFBTextRegexListV331(FB_SPECIFIC_PAGE_POST_HEADINGS_V67, getFBExactHeadingTextV67(headings[i]))) {
                    containsPostsHeading = true;
                    break;
                }
            }
            if (containsPostsHeading) break;
            best = current;
        }
        return best;
    } catch (e) { return null; }
};

const hideFBSpecificPageShellV67 = (element, className) => {
    try {
        if (!element?.style || !isCurrentSpecificUrlSurface()) return false;
        if (element.matches?.('html, body, main, [role="main"], [role="feed"], [role="article"], header, nav, [role="navigation"], [role="banner"]')) return false;
        if (element.querySelector?.('[role="feed"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) return false;
        element.classList.add(className);
        element.style.setProperty('display', 'none', 'important');
        element.style.setProperty('visibility', 'hidden', 'important');
        element.style.setProperty('opacity', '0', 'important');
        element.style.setProperty('pointer-events', 'none', 'important');
        element.style.setProperty('position', 'absolute', 'important');
        element.style.setProperty('left', '-9999px', 'important');
        element.style.setProperty('top', '-9999px', 'important');
        element.style.setProperty('width', '0', 'important');
        element.style.setProperty('height', '0', 'important');
        element.style.setProperty('min-width', '0', 'important');
        element.style.setProperty('min-height', '0', 'important');
        element.style.setProperty('max-width', '0', 'important');
        element.style.setProperty('max-height', '0', 'important');
        element.style.setProperty('margin', '0', 'important');
        element.style.setProperty('padding', '0', 'important');
        element.style.setProperty('border', '0', 'important');
        element.style.setProperty('overflow', 'hidden', 'important');
        element.style.setProperty('content-visibility', 'hidden', 'important');
        return true;
    } catch (e) { return false; }
};

const scrubFBSpecificPageRecommendationModulesV67 = (root = document) => {
    try {
        if (!isCurrentSpecificUrlSurface()) return;
        const scanRoot = root?.querySelectorAll ? root : document;
        const headings = [];
        const selector = 'h1,h2,h3,h4,[role="heading"]';
        if (scanRoot.nodeType === 1) {
            if (scanRoot.matches?.(selector)) headings.push(scanRoot);
            else {
                const ancestorHeading = scanRoot.closest?.(selector);
                if (ancestorHeading) headings.push(ancestorHeading);
            }
        }
        scanRoot.querySelectorAll?.(selector).forEach(el => { if (headings.length < 80) headings.push(el); });

        headings.forEach(heading => {
            const text = getFBExactHeadingTextV67(heading);
            if (!matchesFBTextRegexListV331(FB_SPECIFIC_PAGE_RECOMMENDATION_HEADINGS_V67, text)) return;
            const shell = getFBSpecificPageRecommendationShellV67(heading);
            if (shell) hideFBSpecificPageShellV67(shell, 'fb-specific-url-recommended-shell-hidden-v67');
        });
    } catch (e) {}
};

const scrubFBSpecificPageDeadLeftRailV67 = (root = document) => {
    try {
        if (!isCurrentSpecificUrlSurface()) return;
        const main = document.querySelector('[role="main"], main');
        if (!main) return;

        // A real Page left rail in the supplied HTML has BOTH ProfileTilesFeed_* modules
        // and a contentinfo footer. The old code required an already-mounted feed and its
        // live geometry, so it simply returned while the timeline was still loading.
        const feedAnchor = main.querySelector?.('[role="feed"]') ||
            main.querySelector?.('div[aria-posinset], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]');
        let feedRect = null;
        try { feedRect = feedAnchor?.getBoundingClientRect?.() || null; } catch (e) {}

        const scanRoot = root?.querySelectorAll ? root : document;
        const footers = [];
        const selector = 'footer,[role="contentinfo"]';
        if (scanRoot.nodeType === 1 && scanRoot.matches?.(selector)) footers.push(scanRoot);
        scanRoot.querySelectorAll?.(selector).forEach(el => { if (footers.length < 16) footers.push(el); });

        footers.forEach(footer => {
            try {
                if (!footer?.isConnected || !main.contains(footer)) return;
                if (footer.closest?.('[role="feed"], [role="article"]')) return;
                const t = fbNotifNorm((footer.innerText || footer.textContent || '').slice(0, 1200));
                const footerSignal =
                    (t.includes('yksityisyys') && t.includes('käyttöehdot')) ||
                    (t.includes('privacy') && t.includes('terms')) ||
                    t.includes('tietoja sivun kävijätiedoista') ||
                    t.includes('page transparency');
                if (!footerSignal) return;

                const tileSelector = '[data-pagelet^="ProfileTilesFeed_"]';
                let best = null;
                let current = footer.parentElement;
                for (let depth = 0; current && current !== main && depth < 10; depth++, current = current.parentElement) {
                    if (current.matches?.('main, [role="main"], [role="feed"], [role="article"], [role="navigation"], [role="banner"], header, nav')) break;
                    if (current.querySelector?.('[role="feed"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) break;
                    if (!current.querySelector?.(tileSelector)) continue;
                    if (feedRect?.width > 0) {
                        const rect = current.getBoundingClientRect?.();
                        if (rect && rect.width > 0 && (rect.right > feedRect.left + 90 ||
                            rect.width > Math.max(560, feedRect.width * 0.95))) break;
                    }
                    best = current;
                    // The captured x7wzq59 wrapper and its parent own the entire left
                    // profile column, not merely the photos tile. Stop before any shared row.
                    if (current.classList?.contains('x7wzq59')) {
                        const parent = current.parentElement;
                        if (parent && parent !== main &&
                            !parent.querySelector?.('[role="feed"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) {
                            best = parent;
                        }
                        break;
                    }
                }
                if (best && hideFBSpecificPageShellV67(best, 'fb-specific-url-dead-left-rail-hidden-v67')) {
                    // A one-child flex/grid rail may still reserve its full column width
                    // after the ProfileTiles wrapper itself is hidden. Collapse that sole
                    // orphan wrapper too, but NEVER a shared parent or one containing posts.
                    const parent = best.parentElement;
                    if (parent && parent !== main && parent.children?.length === 1 &&
                        parent.firstElementChild === best &&
                        !parent.matches?.('main, [role="main"], [role="feed"], [role="article"], header, nav, footer') &&
                        !parent.querySelector?.('[role="feed"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"]')) {
                        hideFBSpecificPageShellV67(parent, 'fb-specific-url-dead-left-rail-hidden-v67');
                    }
                }
            } catch (e) {}
        });
    } catch (e) {}
};

const markSpecificUrlLoadingSkeletons = (root = document) => {
    try {
        if (!isCurrentSpecificUrlSurface()) return;
        const posts = new Set();
        if (root?.nodeType === 9) {
            const markers = root.querySelectorAll?.(FB_NATIVE_POST_LOADING_MARKER_QUERY_V53) || [];
            for (let i = 0; i < markers.length && posts.size < 32; i++) {
                const post = getFBCanonicalPostV65(markers[i]);
                if (post) posts.add(post);
            }
        } else {
            collectFBCanonicalPostsV65(root, posts, 24);
        }
        posts.forEach(post => {
            if (isFBNativeHydrationOnlyPost(post, false)) retainFBNativeHydrationSlotV53(post);
            else releaseFBNativeHydrationSlotV53(post);
        });
    } catch (e) {}
};

const scrubSpecificUrlNonFeedModules = (root = document) => {
    try {
        if (!updateSpecificUrlNoGlimpseClass()) return;
        const scanRoot = (root && root.querySelectorAll) ? root : document;
        const selectors = [
            '[role="main"] [data-pagelet*="ProfileTiles" i]',
            '[role="main"] [data-pagelet*="ProfileIntro" i]',
            '[role="main"] [data-pagelet*="ProfileAbout" i]',
            '[role="main"] [data-pagelet*="ProfileFeatured" i]',
            '[role="main"] [aria-label="Photos" i]',
            '[role="main"] [aria-label="Kuvat" i]',
            '[role="main"] [aria-label="Recommended" i]',
            '[role="main"] [aria-label="Suositeltua" i]',
            '[role="main"] [aria-label="Suositukset" i]'
        ];

        const candidates = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.(selectors.join(','))) candidates.push(scanRoot);
        scanRoot.querySelectorAll?.(selectors.join(',')).forEach(el => { if (candidates.length < 80) candidates.push(el); });
        candidates.forEach(el => {
            try {
                // v66/v67: hide only semantically identified modules. No obfuscated class surgery.
                hideSpecificUrlNonFeedModule(el);
            } catch (e) {}
        });

        // Current Page layouts often expose "Suositeltu / Recommended" only as heading text,
        // and leave an otherwise-empty left profile rail after the child modules are hidden.
        scrubFBSpecificPageRecommendationModulesV67(scanRoot);
        scrubFBSpecificPageDeadLeftRailV67(scanRoot);
    } catch (e) {}
};

const isSpecificUrlDangerousGlobal = (el) => {
    try {
        if (!el || el === document.body || el === document.documentElement) return true;
        if (el.matches?.('html, body, head, script, style, link, meta, header, nav, [role="banner"], [role="navigation"], [role="feed"], [role="article"]')) return true;
        if (el.closest?.('header, nav, [role="banner"], [role="navigation"], [role="feed"], [role="article"]')) return true;
    } catch (e) {}
    return false;
};

// ENHANCED: Inject CSS for specific URL prehide to prevent flashes on supported pages
const injectSpecificUrlPrehideCSS = () => {
    try {
        const currentUrl = window.location.href;

        // Keep the scoped prehide stylesheet installed on all Facebook routes. Removing it
        // outside a supported Page introduces a race on SPA navigation: Facebook can paint
        // the target Page before its recommended/left-column rules get re-injected.
        // On other routes these rules remain entirely dormant behind the html class.
        if (!isCurrentSpecificUrlSurface(currentUrl)) {
            try {
                document.documentElement?.classList.remove('fb-specific-url-noglimpse-v26');
            } catch (e) {}
        } else {
            updateSpecificUrlNoGlimpseClass();
        }

        devLog('Injecting specific URL prehide CSS for supported pages');
        let style = document.getElementById('fb-specific-url-prehide-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-specific-url-prehide-style';
        }
        style.textContent = `
        /* v71: EARLY NO-GLIMPSE for explicitly supported Facebook Page URLs.
           The captured Recommended shell is div.x1yztbdb, and the dead left column is
           a wrapper whose *direct* child is div.x7wzq59. The old JS semantic scan still
           validates/removes the same shells when Facebook changes their markup.
           Scope to main, require the captured structure, and never touch feed/articles. */
        /* v72: match the captured Recommended card's direct wrapper chain, not every
           x1yztbdb card. The old broad selector swallowed unmounted post skeletons. */
        html.fb-specific-url-noglimpse-v26 [role="main"] div.x1yztbdb:has(> div.html-div > div.x1n2onr6.x1ja2u2z.x1jx94hy > div.x1n2onr6.x1ja2u2z.x9f619.x78zum5.xdt5ytf.x2lah0s.x193iq5w):not(:has([role="feed"], [role="article"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"])),
        html.fb-specific-url-noglimpse-v26 main div.x1yztbdb:has(> div.html-div > div.x1n2onr6.x1ja2u2z.x1jx94hy > div.x1n2onr6.x1ja2u2z.x9f619.x78zum5.xdt5ytf.x2lah0s.x193iq5w):not(:has([role="feed"], [role="article"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"])),
        /* Only the captured Page left-rail wrapper: x7wzq59 itself is a generic
           sticky-layout class and may also appear around native feed placeholders. */
        html.fb-specific-url-noglimpse-v26 [role="main"] div.x1xmf6yo.xjl7jj:has(> div.x7wzq59):not(:has([role="feed"], [role="article"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"])),
        html.fb-specific-url-noglimpse-v26 main div.x1xmf6yo.xjl7jj:has(> div.x7wzq59):not(:has([role="feed"], [role="article"], [data-pagelet^="FeedUnit_"], [data-pagelet^="TimelineFeedUnit_"])) {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            width: 0 !important;
            height: 0 !important;
            min-width: 0 !important;
            min-height: 0 !important;
            max-width: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            overflow: hidden !important;
            content-visibility: hidden !important;
            transition: none !important;
            animation: none !important;
        }

        /* v66: legacy obfuscated-class prehide selectors retired. Facebook recycles those
           classes aggressively; a stale match can hide a large React wrapper and provoke a
           timeline remount. Semantic Page-module rules below are the only static prehide lane. */

        /* v25.4.26 supported-page no-glimpse: hide profile chrome/modules immediately,
           but leave the actual timeline/feed cards for the normal approved-feed scanner. */
        html.fb-specific-url-noglimpse-v26 [role="main"] [data-pagelet*="ProfileTiles" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [data-pagelet*="ProfileIntro" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [data-pagelet*="ProfileAbout" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [data-pagelet*="ProfileFeatured" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [aria-label*="Photos" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [aria-label*="Kuvat" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [aria-label*="Recommended" i],
        html.fb-specific-url-noglimpse-v26 [role="main"] [aria-label*="Suosit" i] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            width: 0 !important;
            min-width: 0 !important;
            max-width: 0 !important;
            height: 0 !important;
            min-height: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            content-visibility: hidden !important;
            transition: none !important;
            animation: none !important;
        }

        .fb-specific-url-recommended-shell-hidden-v67,
        .fb-specific-url-dead-left-rail-hidden-v67 {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            position: absolute !important;
            left: -9999px !important;
            top: -9999px !important;
            width: 0 !important;
            min-width: 0 !important;
            max-width: 0 !important;
            height: 0 !important;
            min-height: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            overflow: hidden !important;
            content-visibility: hidden !important;
            transition: none !important;
            animation: none !important;
        }

        /* v72: only prehide hydrated Page posts with real content. Empty/unmounted
           Facebook loading shells must retain their normal paint and native height.
           The synchronous post scanner still claims added, hydrated FeedUnits. */
        html.fb-specific-url-noglimpse-v26 [role="feed"] div[aria-posinset]:not(.fb-native-skeleton-visible-v65):not(.fb-feed-unit-approved):not(.fb-post-approved):not(.fb-post-banned):not(.fb-element-banned):has([data-ad-rendering-role="profile_name"], [data-ad-rendering-role="story_message"], [data-ad-preview="message"]),
        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="FeedUnit_"]:not(.fb-native-skeleton-visible-v65):not(.fb-feed-unit-approved):not(.fb-post-approved):not(.fb-post-banned):not(.fb-element-banned):has([data-ad-rendering-role="profile_name"], [data-ad-rendering-role="story_message"], [data-ad-preview="message"]),
        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="TimelineFeedUnit_"]:not(.fb-native-skeleton-visible-v65):not(.fb-feed-unit-approved):not(.fb-post-approved):not(.fb-post-banned):not(.fb-element-banned):has([data-ad-rendering-role="profile_name"], [data-ad-rendering-role="story_message"], [data-ad-preview="message"]) {
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
            animation: none !important;
        }

        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="FeedUnit_"].fb-feed-unit-approved,
        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="FeedUnit_"].fb-post-approved,
        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="TimelineFeedUnit_"].fb-feed-unit-approved,
        html.fb-specific-url-noglimpse-v26 div[data-pagelet^="TimelineFeedUnit_"].fb-post-approved {
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            content-visibility: visible !important;
        }

        /* v65: native loading skeletons are intentionally visible; real content is still gated. */
        `;
        // Safe append (no document.write)
        if (!style.isConnected) {
            if (document.head) {
                document.head.appendChild(style);
                devLog('Specific URL prehide CSS injected to head');
            } else if (document.documentElement) {
                document.documentElement.appendChild(style);
                devLog('Specific URL prehide CSS injected to documentElement');
            }
        } else {
            devLog('Specific URL prehide CSS updated (reuse existing style node)');
        }
    } catch (err) {
        console.log('Error while injecting specific URL prehide CSS: ' + err.message);
    }
};

// Run specific URL prehide CSS injection immediately
injectSpecificUrlPrehideCSS();

// FIXED: Function to delete elements for specific URLs - now with proper URL restriction
const deleteSelectorsForSpecificUrl = () => {
    try {
        if (!isCurrentSpecificUrlSurface()) return;
        updateSpecificUrlNoGlimpseClass();
        // v66: no Facebook obfuscated-class surgery. Semantic module cleanup and the
        // mutation-local canonical post scanner are sufficient and React-safe.
        scrubSpecificUrlNonFeedModules(document);
    } catch (e) {}
};

// FIXED: Function to delete elements for specific profiles - now with proper URL restriction
const deleteSelectorsForSpecificProfile = () => {
    try {
        const currentUrl = window.location.href;
        const url = new URL(currentUrl);
        const profileIds = [
            '100000639309471',
            '1150630468'
            // Add more profile IDs or vanity usernames here
        ];

        // FIXED: Strictly match only these profile pages
        const matchesProfile = profileIds.some(profileId => {
            return (
                (url.pathname === '/profile.php' && url.searchParams.get('id') === profileId) ||
                (url.pathname === `/${profileId}` || url.pathname === `/${profileId}/`)
            );
        });

        // FIXED: Only run if we're actually on one of the specified profiles
        if (!matchesProfile) {
            return; // Exit early if not on specified profile
        }

        devLog('Applying selectors for specific profiles');
        const selectorsToDelete = [
            '.x1a2a7pz.x1ja2u2z.xh8yej3.x1n2onr6.x10wlt62.x6ikm8r.x1itg65n',
            '.xs83m0k.x1iyjqo2.x1r8uery.xeuugli.x193iq5w.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619 > div > .x1jfb8zj.x1qrby5j.x1n2onr6.x7ja8zs.x1t2pt76.x1lytzrv.xedcshv.xarpa2k.x3igimt.x12ejxvf.x1qhmfi1.x1pdmqnj.x9f619.x178xt8z.xm81vs4.xso031l.xy80clv.x1xmf6yo',
            '.xu06nn8.x1jl3cmp.x2r5gy4.xnpuxes.x1hc1fzr.x879a55.x1q0g3np.xozqiw3.x1qjc9v5.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619 > .xs83m0k.x1iyjqo2.x1r8uery.xeuugli.x193iq5w.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619',
            '.xu06nn8.x1jl3cmp.x2r5gy4.xnpuxes.x1hc1fzr.x879a55.x1q0g3np.xozqiw3.x1qjc9v5.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619 > .xs83m0k.x1iyjqo2.x1r8uery.xeuugli.x193iq5w.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619 > .x1y5dvz6.x16i7wwg.xqdwrps.x1pi30zi.x1swvt13.xs83m0k.x1iyjqo2.x1r8uery.xeuugli.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619',
            '.x78zum5 > .xh8yej3.x1n2onr6.xl56j7k.xdt5ytf.x3nfvp2.x9f619.x1a2a7pz.x1lku1pv.x87ps6o.x13rtm0m.x1e5q0jg.x3x9cwd.x1o1ewxj.xggy1nq.x1hl2dhg.x16tdsg8.xkhd6sd.x18d9i69.x4uap5.xexx8yu.x1mh8g0r.xat24cr.x11i5rnm.xdj266r.html-div',
            '.x78zum5 > .xh8yej3.x1n2onr6.xl56j7k.xdt5ytf.x3nfvp2.x9f619.x1a2a7pz.x1lku1pv.x87ps6o.x13rtm0m.x1e5q0jg.x3x9cwd.x1o1ewxj.xggy1nq.x1hl2dhg.x16tdsg8.xkhd6sd.x18d9i69.x4uap5.xexx8yu.x1mh8g0r.xat24cr.x11i5rnm.xdj266r.html-div > .xquyuld.x10wlt62.x6ikm8r.xh8yej3.x9f619.xt3gfkd.xu5ydu1.xdney7k.x1qpq9i9.x1jx94hy.x1ja2u2z.x1n2onr6.x26u7qi.x178xt8z.xm81vs4.xso031l.xy80clv.xev17xk.x1xmf6yo',
            '.x1q0g3np.xozqiw3.x6s0dn4.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619 > .xamitd3.xeuugli.x193iq5w.x2lah0s.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619 > .x78zum5',
            '.x1q0g3np.xozqiw3.x6s0dn4.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619 > .xamitd3.xeuugli.x193iq5w.x2lah0s.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619',
            '.x1y5dvz6.x16i7wwg.xqdwrps.x1pi30zi.x1swvt13.xs83m0k.x1iyjqo2.x1r8uery.xeuugli.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619 > .x1q0g3np.xozqiw3.x6s0dn4.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619',
            '.x2lah0s.xvo6coq.x1ve1bff.x1q0g3np.xozqiw3.x1qjc9v5.xl56j7k.x1n2onr6.x78zum5.x1ja2u2z.x9f619 > .x1y5dvz6.x16i7wwg.xqdwrps.x1pi30zi.x1swvt13.xs83m0k.x1iyjqo2.x1r8uery.xeuugli.xdt5ytf.x78zum5.x1ja2u2z.x1n2onr6.x9f619',
            '.x2lah0s.xvo6coq.x1ve1bff.x1q0g3np.xozqiw3.x1qjc9v5.xl56j7k.x1n2onr6.x78zum5.x1ja2u2z.x9f619',
            '.x7wzq59.x1xzczws.x1ja2u2z.x9f619',
            'div.xnjli0.x1q8cg2c.xwib8y2.x1y1aw1k.x6s0dn4.x1ja2u2z.x16tdsg8.x1n2onr6.x1gh759c.xnqzcj9.xfvfia3.x1i6fsjq.x2lah0s.x1q0g3np.x78zum5.x1ypdohk.x9f619.xjyslct.x1a2a7pz.x1lku1pv.x87ps6o.x13rtm0m.x1e5q0jg.x3x9cwd.x1o1ewxj.xggy1nq.x1hl2dhg.x13vifvy.x16tdsg8.x1xmf6yo',
            'div.x78zum5.x12nagc.x1n2onr6.x1s6qhgt:empty',
            '.x7wzq59 > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2)',
            '.x7wzq59 > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2) > div:nth-child(1) > div:nth-child(1)',
            'div.x1nhvcw1:nth-child(1)',
            'div.x1nhvcw1:nth-child(1) > div:nth-child(1)',
            'div.x1nhvcw1:nth-child(1) > div:nth-child(2)',
            'div.x1nhvcw1:nth-child(1) > div:nth-child(2) > div:nth-child(1)',
            'div.x1nhvcw1:nth-child(1) > div:nth-child(2) > div:nth-child(1) > div:nth-child(1)',
            'div.x1nhvcw1:nth-child(1) > div:nth-child(2) > div:nth-child(1) > div:nth-child(1) > span:nth-child(1)',
            'div.xifccgj.x4cne27.xbmpl8g.xykv574.xyamay9.x1swvt13.x1pi30zi.x1q0g3np.xozqiw3.x1qjc9v5.x1qughib.x1n2onr6.x2lah0s.x78zum5.x1ja2u2z.x9f619:nth-of-type(2)',
            'div.x1yztbdb:nth-child(2)',
            'div.x1yztbdb:nth-child(2) > div:nth-child(1)',
            'div.x1yztbdb:nth-child(2) > div:nth-child(1) > div:nth-child(1)',
            'div.x1yztbdb:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(1)',
            'div.xamitd3:nth-child(2)',
            'div.xamitd3:nth-child(2) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > span:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2) > span:nth-child(1) > span:nth-child(1) > span:nth-child(1)',
            'div.xamitd3:nth-child(2) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(2)',
            '.x6d00yu',
            'mount_0_0_9k > div > div > div > div.x9f619.x1n2onr6.x1ja2u2z > div > div > div.x78zum5.xdt5ytf.x1t2pt76.x1n2onr6.x1ja2u2z.x10cihs4 > div.x78zum5.xdt5ytf.x1t2pt76 > div > div > div.x6s0dn4.x78zum5.xdt5ytf.x193iq5w > div.x9f619.x193iq5w.x1talbiv.x1sltb1f.x3fxtfs.xf7dkkf.xv54qhq.xw7yly9 > div > div.x9f619.x1n2onr6.x1ja2u2z.xeuugli.xs83m0k.xjl7jj.x1xmf6yo.x1xegmmw.x1e56ztr.x13fj5qh.xnp8db0.x1d1medc.x7ep2pv.x1xzczws > div.x7wzq59 > div > div:nth-child(2) > div > div',
            'div[aria-label="Suodattimet"]',
            'div[aria-label="Filters"]',
            'div[aria-label="Suodattimet"][role="button"]',
            'div[aria-label="Filters"][role="button"]',
            '.x1i10hfl.xjbqb8w.x1ejq31n.x18oe1m7.x1sy0etr.xstzfhl.x972fbf.x10w94by.x1qhh985.x14e42zd.x1ypdohk.xe8uvvx.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x16tdsg8.xat24cr.x1mh8g0r.x6s0dn4.x78zum5.xdt5ytf.xjy6m2a.xl56j7k',
            '.x1ja2u2z.x78zum5.x2lah0s.x1n2onr6.xl56j7k.x6s0dn4.xozqiw3.x1q0g3np.x14ldlfn.x1b1wa69.xws8118.x5fzff1.x972fbf.x10w94by.x1qhh985.x14e42zd.x9f619.xpdmqnj.x1g0dm76.x1qhmfi1.x1r1pt67',
            'h2:contains("Julkaisut")',
            'span:contains("Julkaisut")',
            'div:contains("Suodattimet")',
            'span:contains("Suodattimet")'
        ];

        let deletedCount = 0;
        const hideProfileSpecificElement = (element) => {
            if (!element || element.classList.contains('fb-element-banned')) return;
            if (isSafeElement(element) || isTopLeftSearchDropdownElement(element)) return;
            if (isProfileHeaderProtectedArea(element)) return;
            if (typeof isDangerousToHide === 'function' && isDangerousToHide(element)) return;
            collapseElementHard(element);
            deletedCount++;
        };

        selectorsToDelete.forEach(selector => {
            try {
                const containsMatch = selector.match(/^(.*?):contains\("(.*?)"\)$/);
                if (containsMatch) {
                    const tag = containsMatch[1].trim().toLowerCase();
                    const needle = containsMatch[2];
                    const candidates = Array.from(document.querySelectorAll(tag)).slice(0, 120);
                    candidates.forEach(element => {
                        if ((element.textContent || '').includes(needle)) hideProfileSpecificElement(element);
                    });
                    return;
                }

                document.querySelectorAll(selector).forEach(hideProfileSpecificElement);
            } catch (e) {
                // Selector drift is normal on Facebook. Skip broken selectors instead of aborting the whole pass.
            }
        });

        if (deletedCount > 0) {
            devLog(`Deleted ${deletedCount} elements for specific profiles`);
        }
    } catch (e) {
        console.log('Error deleting selectors for specific profiles: ' + e.message);
    }
};

// Function to delete elements for a personal profile - now with support for multiple URLs
const deleteSelectorsForPersonalProfile = () => {
try {
        if (!isFBCosmeticElementHidingAllowed()) return;
    const currentUrl = window.location.href;

    // Allowed URLs: add strings (exact match, trailing slash ignored) or RegExp patterns.
    const allowedUrls = [
		'https://www.facebook.com/Haukkis/friends',
		'https://www.facebook.com/Haukkis/friends_all',
		'https://www.facebook.com/Haukkis/friends_with_upcoming_birthdays'
    ];

    // Normalize URL (ignore hash, handle trailing slash) and test against allowlist
    const normalizeForCompare = (u) => {
        try {
            const url = new URL(u);
            url.hash = '';
            return url.toString().replace(/\/+$/, '');
        } catch {
            return String(u).replace(/#.*$/, '').replace(/\/+$/, '');
        }
    };

    const isAllowed = allowedUrls.some((matcher) => {
        if (typeof matcher === 'string') {
            return normalizeForCompare(currentUrl) === normalizeForCompare(matcher);
        } else if (matcher instanceof RegExp) {
            return matcher.test(currentUrl.replace(/\/+$/, ''));
        }
        return false;
    });

    if (!isAllowed) {
        return;
    }

    devLog('Applying selectors for personal profile');

    const personalProfileSelectors = [
        'div.xnjli0.x1q8cg2c.xwib8y2.x1y1aw1k.x6s0dn4.x1ja2u2z.x16tdsg8.x1n2onr6.x1gh759c.xnqzcj9.xfvfia3.x1i6fsjq.x2lah0s.x1q0g3np.x78zum5.x1ypdohk.x9f619.xjyslct.x1a2a7pz.x1lku1pv.x87ps6o.x13rtm0m.x1e5q0jg.x3x9cwd.x1o1ewxj.xggy1nq.x1hl2dhg.x13vifvy.x16tdsg8.x1xmf6yo',
        'div.xnjli0.x1q8cg2c.xwib8y2.x1y1aw1k.x6s0dn4.x1ja2u2z.x16tdsg8.x1n2onr6.x1gh759c.xnqzcj9.xfvfia3.x1i6fsjq.x2lah0s.x1q0g3np.x78zum5.x1ypdohk.x9f619.xjyslct.x1a2a7pz.x1lku1pv.x87ps6o.x13rtm0m.x1e5q0jg.x3x9cwd.x1o1ewxj.xggy1nq.x1hl2dhg.x13vifvy.x16tdsg8.x1xmf6yo',
        'span:contains("Poista kavereista")',
        'div[role="menuitem"] span:contains("Poista kavereista")',
        'i[style*="BXcBrMYpzXO.png"][style*="background-position: 0px -84px"]',
    ];

    let deletedCount = 0;
    personalProfileSelectors.forEach(selector => {
        if (selector.includes(':contains(')) {
            const text = selector.match(/\:contains\("([^"]+)"\)/)?.[1];
            if (text) {
                const walker = document.createTreeWalker(
                    document.body,
                    NodeFilter.SHOW_TEXT,
                    null,
                    false
                );
                let node;
                while ((node = walker.nextNode())) {
                    if (node.nodeValue.includes(text)) {
                        let parent = node.parentElement;
                        while (parent && parent !== document.body) {
                            if (parent.getAttribute('role') === 'menuitem' &&
                                parent.textContent.includes('Poista kavereista')) {
                                if (!parent.classList.contains('fb-element-banned')) {
                                    parent.classList.add('fb-element-banned');
                                    parent.style.setProperty('display', 'none', 'important');
                                    parent.style.setProperty('visibility', 'hidden', 'important');
                                    parent.style.setProperty('opacity', '0', 'important');
                                    parent.style.setProperty('pointer-events', 'none', 'important');
                                    parent.style.setProperty('position', 'absolute', 'important');
                                    parent.style.setProperty('left', '-9999px', 'important');
                                    parent.style.setProperty('top', '-9999px', 'important');
                                    parent.style.setProperty('height', '0', 'important');
                                    parent.style.setProperty('width', '0', 'important');
                                    parent.style.setProperty('overflow', 'hidden', 'important');
                                    deletedCount++;
                                }
                                break;
                            }
                            parent = parent.parentElement;
                        }
                    }
                }
            }
        } else {
            document.querySelectorAll(selector).forEach(el => {
                if (!el.classList.contains('fb-element-banned')) {
                    el.classList.add('fb-element-banned');
                    el.style.setProperty('display', 'none', 'important');
                    el.style.setProperty('visibility', 'hidden', 'important');
                    el.style.setProperty('opacity', '0', 'important');
                    el.style.setProperty('pointer-events', 'none', 'important');
                    el.style.setProperty('position', 'absolute', 'important');
                    el.style.setProperty('left', '-9999px', 'important');
                    el.style.setProperty('top', '-9999px', 'important');
                    el.style.setProperty('height', '0', 'important');
                    el.style.setProperty('width', '0', 'important');
                    el.style.setProperty('overflow', 'hidden', 'important');
                    deletedCount++;
                }
            });
        }
    });

    if (deletedCount > 0) {
        devLog(`Deleted ${deletedCount} elements for personal profile`);
    }
} catch (e) {
    console.log('Error deleting selectors for personal profile: ' + e.message);
}
};

// v25.4.26: Facebook emits /reel/?s=tab for Reels/Kelat nav buttons, which can bounce home.
// Canonicalize those anchors and clicks to /reel instead.
const FB_REELS_CANONICAL_URL = 'https://www.facebook.com/reel';
let __fbReelsLinkPatchInstalled = false;

const isFBReelTabUrl = (value = '') => {
    try {
        const url = new URL(String(value || ''), window.location.origin);
        const host = (url.hostname || '').toLowerCase();
        const path = (url.pathname || '').replace(/\/+$/, '').toLowerCase();
        if (!host.endsWith('facebook.com')) return false;
        if (path !== '/reel') return false;
        return url.searchParams.get('s') === 'tab' || url.search === '?s=tab' || String(value || '').includes('/reel/?s=tab');
    } catch (e) {
        return String(value || '').toLowerCase().includes('/reel/?s=tab');
    }
};

const isFBReelsCanonicalUrl = (value = '') => {
    try {
        const url = new URL(String(value || ''), window.location.origin);
        const host = (url.hostname || '').toLowerCase();
        const path = (url.pathname || '').replace(/\/+$/, '').toLowerCase();
        return host.endsWith('facebook.com') && path === '/reel';
    } catch (e) {
        return /^\/?reel\/?(?:[?#].*)?$/i.test(String(value || '').trim());
    }
};

const isFBReelsNavAnchor = (anchor) => {
    try {
        if (!anchor) return false;
        const href = anchor.getAttribute?.('href') || anchor.href || '';
        const sig = anchor.getAttribute?.('data-fbcleaner-urlsig') || '';
        const aria = fbNotifNorm(anchor.getAttribute?.('aria-label') || '');
        const text = fbNotifNorm((anchor.innerText || anchor.textContent || '').slice(0, 80));
        if (isFBReelTabUrl(href) || isFBReelTabUrl(sig)) return true;
        if (anchor.getAttribute?.('data-fbcleaner-reels-canonical-v27') === '1') return true;
        if ((aria === 'kelat' || aria === 'reels') && isFBReelsCanonicalUrl(href || sig || '/reel')) return true;
        if ((text === 'kelat' || text === 'reels') && isFBReelsCanonicalUrl(href || sig || '/reel')) return true;
        return false;
    } catch (e) {
        return false;
    }
};

const normalizeFBReelsLinks = (root = document) => {
    try {
        const scanRoot = (root && root.querySelectorAll) ? root : document;
        const selector = [
            'a[href="/reel/?s=tab"]',
            'a[href="https://www.facebook.com/reel/?s=tab"]',
            'a[href*="/reel/?s=tab"]',
            'a[data-fbcleaner-urlsig*="/reel/?s=tab"]',
            'a[aria-label="Kelat"]',
            'a[aria-label="Reels"]'
        ].join(',');

        scanRoot.querySelectorAll(selector).forEach(anchor => {
            try {
                const rawHref = anchor.getAttribute('href') || anchor.href || '';
                const urlSig = anchor.getAttribute('data-fbcleaner-urlsig') || '';
                if (!isFBReelTabUrl(rawHref) && !isFBReelTabUrl(urlSig)) return;
                anchor.setAttribute('href', FB_REELS_CANONICAL_URL);
                anchor.href = FB_REELS_CANONICAL_URL;
                anchor.setAttribute('data-fbcleaner-reels-canonical-v27', '1');
                if (urlSig) {
                    anchor.setAttribute('data-fbcleaner-urlsig', urlSig.replaceAll('https://www.facebook.com/reel/?s=tab', FB_REELS_CANONICAL_URL).replaceAll('/reel/?s=tab', '/reel'));
                }
            } catch (e) {}
        });
    } catch (e) {}
};

const installFBReelsLinkPatch = () => {
    try {
        if (!isFBMessengerPath(window.location.href)) {
            normalizeFBReelsLinks(document);
            protectFBReelsCurrentLocation();
        }
        if (__fbReelsLinkPatchInstalled) return;
        __fbReelsLinkPatchInstalled = true;
        const hardCanonicalizeReelsClick = (event) => {
            try {
                if (isFBMessengerPath(window.location.href)) return;
                const anchor = getBestNavigationAnchor(event.target);
                if (!anchor) return;
                if (!isFBReelsNavAnchor(anchor)) return;
                anchor.setAttribute('href', FB_REELS_CANONICAL_URL);
                anchor.href = FB_REELS_CANONICAL_URL;
                anchor.setAttribute('data-fbcleaner-reels-canonical-v27', '1');
                if (event.type !== 'click') return;
                if (!isPlainLeftClick(event)) return;
                event.preventDefault();
                event.stopPropagation();
                if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                // Force a real browser navigation. Facebook's left-click SPA handler can ignore the cleaned href
                // and use its stale internal /reel/?s=tab route metadata, which is why middle-click worked but
                // left-click bounced home.
                window.location.href = FB_REELS_CANONICAL_URL;
            } catch (e) {}
        };

        onWindowEvent(document, 'pointerdown', hardCanonicalizeReelsClick, true);
        onWindowEvent(document, 'mousedown', hardCanonicalizeReelsClick, true);
        onWindowEvent(document, 'click', hardCanonicalizeReelsClick, true);
    } catch (e) {}
};

const protectFBReelsCurrentLocation = () => {
    try {
        if (!isFBReelTabUrl(window.location.href)) return false;
        try {
            window.history.replaceState(window.history.state || {}, document.title, '/reel');
            return true;
        } catch (e) {
            try { window.location.replace(FB_REELS_CANONICAL_URL); } catch (ignored) {}
            return true;
        }
    } catch (e) {
        return false;
    }
};

// Intercept navigation to blocked URLs / FBIDs / profile-page terms
const isPlainLeftClick = (event) => {
    try {
        return event && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
    } catch (e) {
        return false;
    }
};

const getBestNavigationAnchor = (target) => {
    try {
        if (!target || !target.closest) return null;
        const directAnchor = target.closest('a[href]');
        if (directAnchor) return directAnchor;

        const clickableWrapper = target.closest('[role="link"], [role="option"], li[role="row"], div[role="presentation"], [data-testid*="search" i]');
        if (clickableWrapper) {
            if (clickableWrapper.matches && clickableWrapper.matches('a[href]')) return clickableWrapper;
            const nestedAnchor = clickableWrapper.querySelector && clickableWrapper.querySelector('a[href]');
            if (nestedAnchor) return nestedAnchor;
        }

        return target.closest('a, [role="link"]');
    } catch (e) {
        return null;
    }
};

const isCommentNavigationUrl = (inputUrl = window.location.href) => {
    try {
        const raw = String(inputUrl || '').toLowerCase();
        const url = new URL(inputUrl, window.location.origin);
        const combined = (url.search + ' ' + url.hash + ' ' + raw).toLowerCase();
        return url.searchParams.has('comment_id') ||
               url.searchParams.has('reply_comment_id') ||
               url.searchParams.has('focused_comment_id') ||
               url.searchParams.has('comment_tracking') ||
               combined.includes('comment_id=') ||
               combined.includes('reply_comment_id=') ||
               combined.includes('focused_comment_id=') ||
               combined.includes('comment_tracking') ||
               combined.includes('comments');
    } catch (e) {
        const raw = String(inputUrl || '').toLowerCase();
        return raw.includes('comment_id') || raw.includes('reply_comment_id') || raw.includes('focused_comment_id') || raw.includes('comment_tracking') || raw.includes('comments');
    }
};

const clickedProfileOrPageHasBlockedTerm = (anchor) => {
    try {
        const href = anchor.href || anchor.getAttribute('href') || '';
        if (!isLikelyProfileOrPageRoute(href)) return false;
        try {
            const hrefUrl = new URL(href, window.location.origin);
            if (isSafeWhitelistedPath(hrefUrl.pathname, hrefUrl.href)) return false;
        } catch (e) {
            if (isSafeWhitelistedPath('', href)) return false;
        }

        const signal = [
            href,
            anchor.textContent || '',
            anchor.getAttribute('aria-label') || '',
            anchor.getAttribute('title') || '',
            anchor.getAttribute('data-hovercard') || '',
            anchor.getAttribute('data-profileid') || '',
            anchor.getAttribute('data-pageid') || '',
            anchor.getAttribute('data-fbid') || ''
        ].join(' ');

        return matchesAnyActiveRegex(signal) || matchesAnyBlockedFbid(signal) || fbClickedTargetHasBlockedIdentity(anchor);
    } catch (e) {
        return false;
    }
};

let __fbNavInterceptInstalled = false;
const interceptNavigation = () => {
    try {
        if (__fbNavInterceptInstalled) return;
        __fbNavInterceptInstalled = true;

        const clickHandler = (event) => {
            if (isFBMessengerPath(window.location.href)) return;
            const approvedPost = event.target && event.target.closest ? event.target.closest('.fb-post-approved:not(.fb-post-banned):not(.fb-element-banned)') : null;
            if (approvedPost) {
                rememberApprovedPostForBrowsing(approvedPost);
                markApprovedBrowsePendingNavigation();
            }

            const anchor = getBestNavigationAnchor(event.target);
            if (!anchor) return;

            const href = anchor.href || (anchor.getAttribute && anchor.getAttribute('href')) || '';
            if (approvedPost && href) rememberApprovedSignalForBrowsing(href);
            if (!href || isNotificationNavigationUrl(href) || isCommentNavigationUrl(href)) return;

            // Let explicitly whitelisted/self/family-safe routes navigate normally.
            // Without this, broad profile/header regex checks can redirect before the
            // destination page gets a chance to be recognized as safe.
            try {
                const hrefUrl = new URL(href, window.location.origin);
                if (isSafeWhitelistedPath(hrefUrl.pathname, hrefUrl.href)) return;
            } catch (e) {
                if (isSafeWhitelistedPath('', href)) return;
            }

            if (!isPlainLeftClick(event)) return;

            if (fbClickedTargetHasBlockedIdentity(anchor) || matchesDirectFacebookBlockedUrlForRedirect(href) || clickedProfileOrPageHasBlockedTerm(anchor)) {
                try {
                    if (isLikelyProfileOrPageRoute(href)) rememberFBCurrentVanityProfileAsBlocked(href);
                } catch (e) {}
                event.preventDefault();
                event.stopPropagation();
                triggerRedirect('blocked clicked navigation');
                return;
            }

            // Bare profile/page routes can be vanity URLs. Facebook's SPA router may keep the
            // destination's numeric FBID entirely inside internal hydration state, which means the
            // existing document-scoped FBID scanner cannot reliably resolve a newly clicked vanity
            // profile. For an unknown Facebook profile/page, prefer a real document navigation so
            // document-start/server bootstrap identity data gets a chance to expose the numeric FBID.
            if (isLikelyProfileOrPageRoute(href)) {
                const textSignal = normalizeFBText([href, anchor.textContent || '', anchor.getAttribute('aria-label') || '', anchor.getAttribute('title') || ''].join(' '));
                if (matchesAnyActiveRegex(textSignal)) {
                    event.preventDefault();
                    event.stopPropagation();
                    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                    triggerRedirect('blocked clicked profile/page term');
                    return;
                }

                try {
                    const hrefUrl = new URL(href, window.location.origin);
                    const isFacebookTarget = /(^|\.)facebook\.com$/i.test(hrefUrl.hostname);
                    const isSafeDestination = isExplicitlyAllowedProfileRoute(hrefUrl.href);

                    // Known-safe/trusted profiles remain fully SPA-native. Unknown vanity profile/page
                    // routes take the hard-navigation fallback so numeric FBID screening can inspect
                    // Facebook's fresh destination bootstrap just like a refresh or middle-click.
                    if (isFacebookTarget && !isSafeDestination) {
                        event.preventDefault();
                        event.stopPropagation();
                        if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                        devLog('Hard-navigating unknown Facebook profile/page for numeric identity screening: ' + hrefUrl.href);
                        window.location.assign(hrefUrl.href);
                        return;
                    }
                } catch (e) {}
            }
        };

        const submitHandler = (event) => {
            if (isFBMessengerPath(window.location.href)) return;
            const form = event.target;
            const action = form.action || '';
            if (isNotificationNavigationUrl(action)) return;
            try {
                const actionUrl = new URL(action, window.location.origin);
                if (isSafeWhitelistedPath(actionUrl.pathname, actionUrl.href)) return;
            } catch (e) {
                if (isSafeWhitelistedPath('', action)) return;
            }
            if (matchesDirectFacebookBlockedUrlForRedirect(action) || fbExplicitIdentityValueHasBlockedFbid(action)) {
                event.preventDefault();
                event.stopPropagation();
                triggerRedirect('blocked form action');
            }
        };

        onWindowEvent(document, 'click', clickHandler, true);
        onWindowEvent(document, 'submit', submitHandler, true);
    } catch (e) {
        console.log('Error setting up navigation interception: ' + e.message);
    }
};

// v53: interaction quiet lane.
// Facebook virtualizes/recycles feed cards while wheel, touch, keyboard and scrollbar input is
// still active. Running document-wide policy passes inside that burst can block the browser from
// painting the scroll for seconds. Keep the CSS/local mutation guards active, then perform one
// consolidated safety pass after the input stream has been quiet for a short window.
const FB_USER_INTERACTION_QUIET_MS_V53 = 900;
let __fbLastUserInteractionAtV53 = 0;
let __fbInteractionSettlePendingV53 = false;
let __fbInteractionSettleGenerationV53 = 0;
let __fbInteractionQuietLaneInstalledV53 = false;

const isFBUserInteractionHotV53 = () => {
    try {
        return (Date.now() - __fbLastUserInteractionAtV53) < FB_USER_INTERACTION_QUIET_MS_V53;
    } catch (e) {
        return false;
    }
};

const scheduleFBInteractionSettledPassV53 = () => {
    try {
        const expectedGeneration = getFBSpaGeneration();
        if (__fbInteractionSettlePendingV53 && __fbInteractionSettleGenerationV53 === expectedGeneration) return;
        __fbInteractionSettlePendingV53 = true;
        __fbInteractionSettleGenerationV53 = expectedGeneration;

        const finishWhenQuiet = () => {
            if (__fbInteractionSettleGenerationV53 === expectedGeneration) __fbInteractionSettlePendingV53 = false;
            if (!isFBSpaGenerationCurrent(expectedGeneration)) return;
            const remaining = FB_USER_INTERACTION_QUIET_MS_V53 - (Date.now() - __fbLastUserInteractionAtV53);
            if (remaining > 0) {
                addTimeout(finishWhenQuiet, remaining + 24);
                return;
            }

            __fbInteractionSettlePendingV53 = false;
            if (document.hidden || __fbCleanupRan) return;
            if (runFBMessengerNativeMaintenance()) return;

            // v65: post decisions are mutation-local. Scroll settling should not awaken the
            // general whole-document maintenance stack. Do only a tiny safety pass for any
            // canonical card that Facebook inserted without a normal child-list signal.
            __fbSpecificSurfaceDirtyDuringInteractionV63 = false;
            try { scanFBCanonicalPostsInRootV65(document, 12, false); } catch (e) {}
        };

        addTimeout(finishWhenQuiet, FB_USER_INTERACTION_QUIET_MS_V53 + 24);
    } catch (e) {
        __fbInteractionSettlePendingV53 = false;
        __fbInteractionSettleGenerationV53 = 0;
    }
};

// v69: keep a bounded rescue lane alive DURING continuous scrolling, because the 900ms
// interaction-quiet fallback may never run while the wheel is moving. The existing
// no-glimpse CSS continues to protect posts until the normal scanner decides them.
let __fbViewportRescueLastAtV69 = 0;
let __fbViewportRescuePendingV69 = false;
const scheduleFBViewportRescueV69 = () => {
    try {
        if (!isFBHomeFeedSurface() || document.hidden || __fbCleanupRan) return;
        const now = Date.now();
        if (__fbViewportRescuePendingV69 || now - __fbViewportRescueLastAtV69 < 380) return;
        __fbViewportRescueLastAtV69 = now;
        __fbViewportRescuePendingV69 = true;
        const generation = getFBSpaGeneration();
        addTimeout(() => {
            __fbViewportRescuePendingV69 = false;
            if (document.hidden || __fbCleanupRan || !isFBSpaGenerationCurrent(generation)) return;
            getFBVisibleCanonicalPostsV69(10).forEach(post => {
                try {
                    if (post.classList.contains('fb-post-approved') &&
                        post.getAttribute('data-fb-v25-scan-complete') === '1') {
                        auditFBApprovedVisibleCaptionV331(post);
                        return;
                    }
                    screenFBCanonicalPostNowV65(post, false, generation);
                } catch (e) {}
            });
        }, 90);
    } catch (e) { __fbViewportRescuePendingV69 = false; }
};

const noteFBUserInteractionV53 = (event) => {
    // Messenger scrolling/typing must not schedule the feed quiet-lane at all.
    if (isFBMessengerPath(window.location.href) || isFBInsideEmbeddedChatSurfaceV56(event?.target)) return;
    __fbLastUserInteractionAtV53 = Date.now();
    // v73: opening the top navigation/account controls is not a feed mutation.
    // Preserve the interaction-quiet guard, but don't queue a redundant 900ms
    // whole-feed recovery on avatar/Messenger/notification/menu clicks.
    // Actual SPA navigation has its own route-entry scan, and feed input is unchanged.
    if (event?.type === 'pointerdown' && event.target?.closest?.('[role="banner"]')) return;
    scheduleFBInteractionSettledPassV53();
    scheduleFBViewportRescueV69();
};

// ===== v312/v331: native See more with fallback blocked-caption recheck =====
// Main prevention happens BEFORE approval through exact-ID network captions.
// If Facebook later inserts blocked text anyway, veto only that proven caption.
const __fbUserExpandedPostsV312 = new WeakSet();
let __fbShowMoreStableHandlerInstalledV312 = false;
let __fbShowMoreNativeClicksV312 = 0;
let __fbShowMoreCaptionChecksRunV331 = 0;
const installFBStableShowMoreClickV312 = () => {
    try {
        if (__fbShowMoreStableHandlerInstalledV312) return;
        __fbShowMoreStableHandlerInstalledV312 = true;
        onWindowEvent(document, 'click', event => {
            try {
                if (isFBMessengerPath(window.location.href)) return;
                const target = event?.target?.closest?.('[role="button"], button, div[role="button"], span[role="button"]');
                if (!target || !isExactPostShowMoreControl(target)) return;
                const post = getFBCanonicalPostV65(target);
                if (!isFBPostScannerSafeCandidateV65(post) ||
                    !post.classList.contains('fb-post-approved') ||
                    post.getAttribute('data-fb-v25-scan-complete') !== '1') return;
                __fbUserExpandedPostsV312.add(post);
                __fbShowMoreNativeClicksV312++;
                // The mutation watcher checks before paint when Facebook inserts
                // caption text; this bounded fallback covers asynchronous commits.
                const generation = getFBSpaGeneration();
                addTimeout(() => {
                    if (!isFBSpaGenerationCurrent(generation) || !post.isConnected) return;
                    __fbShowMoreCaptionChecksRunV331++;
                    auditFBApprovedVisibleCaptionV331(post);
                }, 130);
            } catch (e) {}
        }, true);
        window.__FBCleanerExpansionBaselineV312 = () => ({
            mode: 'native-click-conditional-caption-recheck',
            markedClicks: __fbShowMoreNativeClicksV312,
            captionMutationChecksSkipped: 0,
            captionRechecksRun: __fbShowMoreCaptionChecksRunV331
        });
    } catch (e) {}
};

const installFBUserInteractionQuietLaneV53 = () => {
    try {
        if (__fbInteractionQuietLaneInstalledV53) return;
        __fbInteractionQuietLaneInstalledV53 = true;
        const passiveCapture = { passive: true, capture: true };
        onWindowEvent(window, 'wheel', noteFBUserInteractionV53, passiveCapture);
        onWindowEvent(window, 'touchstart', noteFBUserInteractionV53, passiveCapture);
        onWindowEvent(window, 'pointerdown', noteFBUserInteractionV53, passiveCapture);
        onWindowEvent(window, 'scroll', noteFBUserInteractionV53, passiveCapture);
        onWindowEvent(window, 'keydown', event => {
            const key = String(event?.key || '');
            if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'PageDown' || key === 'PageUp' ||
                key === 'Home' || key === 'End' || key === ' ' || event?.code === 'Space') {
                noteFBUserInteractionV53();
            }
        }, true);
    } catch (e) {}
};

// v39/v53/v59: coalesced generation-aware full-filter scheduler.
// Several FB lifecycle events can fire back-to-back for the same visual update. Queueing one
// run on the next timer tick keeps behavior identical while avoiding duplicate full-page sweeps.
let __fbRunAllFiltersQueued = false;
let __fbRunAllFiltersQueuedGeneration = 0;
const scheduleRunAllFilters = (expectedGeneration = getFBSpaGeneration()) => {
    try {
        if (__fbRunAllFiltersQueued && __fbRunAllFiltersQueuedGeneration === expectedGeneration) return;
        __fbRunAllFiltersQueued = true;
        __fbRunAllFiltersQueuedGeneration = expectedGeneration;
        addTimeout(() => {
            if (__fbRunAllFiltersQueuedGeneration === expectedGeneration) {
                __fbRunAllFiltersQueued = false;
                __fbRunAllFiltersQueuedGeneration = 0;
            }
            if (!isFBSpaGenerationCurrent(expectedGeneration)) return;
            try {
                if (runFBMessengerNativeMaintenance()) return;
                if (isFBUserInteractionHotV53()) {
                    scheduleFBInteractionSettledPassV53();
                    return;
                }
                if (runFBNativeInteractiveLightLane()) return;
                runAllFilters();
            } catch (e) {}
        }, 0);
    } catch (e) {
        try {
            if (isFBSpaGenerationCurrent(expectedGeneration)) runAllFilters();
        } catch (ignored) {}
    }
};

const handleFBSPARouteTransition = (reason = '') => {
    try {
        const currentUrl = window.location.href;
        const nextRouteKey = getFBRouteKey(currentUrl);
        const routeChanged = !FB_SPA_RUNTIME.initialized ||
            nextRouteKey !== FB_SPA_RUNTIME.routeKey;

        // Facebook may rewrite harmless URL state on the same logical surface. Keep the
        // diagnostic URL fresh, but do not reset every route-bound scanner for query churn.
        if (!routeChanged) {
            FB_SPA_RUNTIME.currentUrl = currentUrl;
            return false;
        }

        const previousRouteKey = FB_SPA_RUNTIME.routeKey;
        FB_SPA_RUNTIME.currentUrl = currentUrl;
        FB_SPA_RUNTIME.routeKey = nextRouteKey;
        FB_SPA_RUNTIME.generation++;
        FB_SPA_RUNTIME.transitionPending = true;
        FB_SPA_RUNTIME.initialized = true;

        // Reset route-bound state first. Delayed callbacks from the previous route are invalidated
        // by the generation bump, while the current surface gets a clean lifecycle below.
        try {
            FB_PROFILE_SCREENING.routeKey = '';
            FB_PROFILE_SCREENING.completedRouteKey = '';
            FB_PROFILE_SCREENING.startedAt = 0;
            FB_PROFILE_SCREENING.cleanPasses = 0;
            FB_PROFILE_SCREENING.timerPending = false;
            FB_PROFILE_SCREENING.deepScanDone = false;
            releaseFBProfileScreeningOverlay();
        } catch (e) {}
        try {
            // Pending async jobs are intentionally not force-cleared here. Their generation stamp
            // makes them harmless on wake-up, while the current generation can queue fresh work.
        } catch (e) {}
        try {
            __fbPerf.routeKey = nextRouteKey;
            __fbPerf.lastPrehideRouteKey = '';
        } catch (e) {}
        try {
            updateFBSearchPageClass();
            updateFBCommentImmunityClasses();
            updateFBCommentOverlayClass();
            updateFBHomeFeedGateClass();
            scrubFBDadProfilePYMKV327(document);
            refreshFBElementHidingAccountScope();
            updateFBFriendsSoftGate();
            refreshFBFriendsIdentityAttributeObserverV61();
        } catch (e) {}

        // Route-specific native/prehide setup happens before React/FB hydration gets another chance
        // to paint the destination. The authoritative scheduler below still owns the normal pass.
        if (isFBMessengerPath(currentUrl)) {
            try { runFBMessengerNativeMaintenance(true); } catch (e) {}
        } else {
            try { protectFBReelsCurrentLocation(); } catch (e) {}
            try { injectSpecificUrlPrehideCSS(); } catch (e) {}
            try { scrubSpecificUrlNonFeedModules(document); } catch (e) {}
        }

        try { refreshFBSpecificSurfaceHydrationObserverV58(); } catch (e) {}
        try { updateFBProfileScreening(true); } catch (e) {}
        try { scheduleRunAllFilters(FB_SPA_RUNTIME.generation); } catch (e) {}
        try { startFBViewportStartupRescueV85(); } catch (e) {}
        try { syncFBContactRailNoGlimpseV87(); } catch (e) {}
        FB_SPA_RUNTIME.transitionPending = false;
        devLog(`SPA route transition: ${previousRouteKey || '(initial)'} -> ${nextRouteKey}${reason ? ' [' + reason + ']' : ''}`);
        return true;
    } catch (e) {
        FB_SPA_RUNTIME.transitionPending = false;
        return false;
    }
};

let __fbHistoryHooked = false;
const hookHistoryAPI = () => {
    try {
        if (__fbHistoryHooked) return;
        __fbHistoryHooked = true;

        const originalPushState = history.pushState;
        history.pushState = function() {
            const rv = originalPushState.apply(this, arguments);
            if (!__fbInternalHistoryWriteV63) {
                try { handleFBSPARouteTransition('pushState'); } catch (e) {}
            }
            return rv;
        };

        const originalReplaceState = history.replaceState;
        history.replaceState = function() {
            const rv = originalReplaceState.apply(this, arguments);
            if (!__fbInternalHistoryWriteV63) {
                try { handleFBSPARouteTransition('replaceState'); } catch (e) {}
            }
            return rv;
        };

        onWindowEvent(window, 'popstate', () => {
            try { handleFBSPARouteTransition('popstate'); } catch (e) {}
        }, false);
        onWindowEvent(window, 'hashchange', () => {
            try { handleFBSPARouteTransition('hashchange'); } catch (e) {}
        }, false);
    } catch (e) {}
};

// v38: lightweight handoff for Facebook's native transient menus/dropdowns.
// Menus should open and scroll without waking the whole feed/search scanner stack.
const isFBNativeTransientMenuElement = (element) => {
    try {
        if (!element || !element.closest) return false;
        // v73: nearly every mutation is outside a menu. Reject those before invoking
        // notification/comment classifiers, which can walk several ancestor text trees.
        const menu = element.closest('[role="menu"], [role="listbox"], [role="tooltip"]');
        if (!menu) return false;
        if (isNotificationPanelElement(element)) return false;
        if (isFBCommentSurfaceElement(element) || isInsideFBActiveCommentOverlay(element)) return false;
        if (menu.closest('[role="feed"], [role="main"] [role="article"]')) return false;
        return true;
    } catch (e) {
        return false;
    }
};

const isFBNativeTransientMenuOpen = () => {
    try {
        // v39: callers already refresh the comment-overlay class before this check.
        // Re-scanning every dialog here made menu/open ticks do duplicate DOM work.
        if (document.documentElement && document.documentElement.classList.contains('fb-comment-overlay-active-v35')) return false;
        return !!document.querySelector('[role="menu"], [role="listbox"], [role="tooltip"]');
    } catch (e) {
        return false;
    }
};

const runFBNativeTransientMenuMaintenance = () => {
    try {
        if (typeof refreshFBNativeTopSearchHandoff === 'function') refreshFBNativeTopSearchHandoff();
        protectNotificationSurfaces(document);
        hideCriticalNavOnly();
    } catch (e) {}
};

// v65: DOM observer with mutation-local canonical post decisions
let __fbDomObserverInstalled = false;

// v25.4.29 smoothness pass:
// Keep all existing scanners, but coalesce duplicate observer wakeups. Facebook can fire dozens
// of tiny mutations for one visual update; running the same maintenance stack for every micro-mutation
// is wasted work and causes stutter.
let __fbHydrationRetryPending = false;
let __fbHydrationRetryGeneration = 0;
const scheduleFBPostHydrationRetry = () => {
    try {
        const expectedGeneration = getFBSpaGeneration();
        if (__fbHydrationRetryPending && __fbHydrationRetryGeneration === expectedGeneration) return;
        __fbHydrationRetryPending = true;
        __fbHydrationRetryGeneration = expectedGeneration;
        addTimeout(() => {
            if (__fbHydrationRetryGeneration === expectedGeneration) {
                __fbHydrationRetryPending = false;
                __fbHydrationRetryGeneration = 0;
            }
            if (!isFBSpaGenerationCurrent(expectedGeneration) || document.hidden) return;
            try {
                if (runFBMessengerNativeMaintenance()) return;
                // v65: one bounded canonical retry. No document-wide hydration/specific-page
                // scrub stack and no second legacy feed scanner.
                scanFBCanonicalPostsInRootV65(document, 24, false);
            } catch (e) {}
        }, 120);
    } catch (e) {}
};

const runFBObserverMaintenance = createThrottle(() => {
    try {
        if (runFBMessengerNativeMaintenance()) return;
        releaseFBEmbeddedChatPostScannerStateV56(document);
        if (typeof refreshFBNativeTopSearchHandoff === 'function') refreshFBNativeTopSearchHandoff();
        normalizeFBReelsLinks(document);
        protectFBReelsCurrentLocation();
        if (isFBNotificationsPath(window.location.href)) protectNotificationSurfaces(document);
        protectFBCommentSurfaces(document);
    } catch (e) {}
}, 1100);

// ===== v58: SPECIFIC-SURFACE LIVE HYDRATION WATCH =====
// Facebook can finish a TimelineFeedUnit after the initial child insertion by changing an
// existing link's href/labels or a text node. The main observer intentionally ignores attribute
// and characterData churn for performance, so explicit high-risk pages get a narrow observer of
// their own. It is attached ONLY while one of those configured surfaces is active.
let __fbSpecificSurfaceHydrationObserverV58 = null;
let __fbSpecificSurfaceHydrationObserverActiveV58 = false;
const __fbSpecificApprovedRecheckPendingV58 = new WeakSet();
// v63: do not run the attribute/text hydration auditor inside an active scroll burst.
// Main child-list gating still catches new cards immediately; one full safety audit runs
// after the user has actually stopped interacting.
let __fbSpecificSurfaceDirtyDuringInteractionV63 = false;

const isFBSpecificSafetySurfaceV58 = () => {
    try {
        return isCurrentSpecificUrlSurface(window.location.href) ||
               isCurrentSpecificProfileSurface(window.location.href);
    } catch (e) {
        return false;
    }
};

const getFBPostFromHydrationMutationV58 = (seed) => {
    try {
        const element = seed?.nodeType === 1 ? seed : seed?.parentElement;
        if (!element?.closest) return null;
        if (isFBInsideEmbeddedChatSurfaceV56(element) || isFBEmbeddedChatMutationNodeV56(element)) return null;
        if (isNotificationPanelElement(element) || isInsideComment(element) || isFBCommentSurfaceElement(element)) return null;
        const post = getFBFeedUnitWrapper(element) ||
            element.closest('div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="feed"] [role="article"], [role="article"]');
        if (!post?.isConnected || isFBInsideEmbeddedChatSurfaceV56(post)) return null;
        if (isNotificationPanelElement(post) || isInsideComment(post) || isFBCommentSurfaceElement(post)) return null;
        if (post.closest?.('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')) return null;
        if (isProfileHeaderProtectedArea(post) || isTopLeftSearchDropdownElement(post)) return null;
        return post;
    } catch (e) {
        return null;
    }
};

const scheduleFBSpecificApprovedPostRecheckV58 = (post) => {
    try {
        if (!post?.isConnected || __fbSpecificApprovedRecheckPendingV58.has(post)) return;
        __fbSpecificApprovedRecheckPendingV58.add(post);
        const expectedGeneration = getFBSpaGeneration();
        addTimeout(() => {
            __fbSpecificApprovedRecheckPendingV58.delete(post);
            if (!isFBSpaGenerationCurrent(expectedGeneration)) return;
            try {
                if (!isFBSpecificSafetySurfaceV58() || document.hidden || !post.isConnected) return;
                if (isFBMessengerPath(window.location.href) || isFBTrustedProfileTimelineSurface()) return;
                if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) return;

                // Only late-hydrated posts that were already terminally approved need this audit.
                // Unapproved/recycled units stay in the ordinary one-shot hydration scanner below.
                if (!(post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved'))) {
                    markUnapprovedPostScreens(post);
                    queueFBPostForSingleScan(post, 20);
                    return;
                }

                if (postHasAIInfoTag(post)) {
                    banPostAfterScan(post, 'late-hydrated Facebook AI-info disclosure tag');
                    return;
                }
                if (hasRestrictedFeedCTAOrReels(post)) {
                    banPostAfterScan(post, 'late-hydrated restricted CTA or verified Reels carousel');
                    return;
                }

                const fullPostText = collectPostTextForScan(post);
                if (matchesAnyActiveRegex(fullPostText)) {
                    banPostAfterScan(post, 'late-hydrated blocked words/regex');
                    return;
                }
                if (postHasBlockedLinksOrFbids(post)) {
                    banPostAfterScan(post, 'late-hydrated blocked FBID/URL');
                }
            } catch (e) {}
        }, 45);
    } catch (e) {}
};

const handleFBSpecificSurfaceHydrationMutationsV58 = (mutations) => {
    try {
        if (!isFBSpecificSafetySurfaceV58() || document.hidden || isFBMessengerPath(window.location.href)) return;

        if (isFBUserInteractionHotV53()) {
            __fbSpecificSurfaceDirtyDuringInteractionV63 = true;
            scheduleFBInteractionSettledPassV53();
            return;
        }

        const posts = new Set();
        const collect = (seed) => {
            if (posts.size >= 24) return;
            const post = getFBPostFromHydrationMutationV58(seed);
            if (post) posts.add(post);
        };

        for (let i = 0; i < mutations.length && posts.size < 24; i++) {
            const mutation = mutations[i];
            collect(mutation.target);
            if (mutation.type === 'childList') {
                const added = mutation.addedNodes || [];
                for (let n = 0; n < added.length && posts.size < 24; n++) collect(added[n]);
            }
        }

        posts.forEach(post => {
            try {
                if (post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) return;
                if (post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved')) {
                    scheduleFBSpecificApprovedPostRecheckV58(post);
                } else {
                    // High-risk timeline posts should never wait for the home-feed-only fast lane.
                    markUnapprovedPostScreens(post);
                    queueFBPostForSingleScan(post, 20);
                }
            } catch (e) {}
        });
    } catch (e) {}
};

const refreshFBSpecificSurfaceHydrationObserverV58 = () => {
    try {
        // v65: retired. Watching href/alt/aria/title/characterData across the entire Facebook
        // document was a main-thread churn amplifier on the 434 page. The canonical child-list
        // observer plus explicit Show More re-screening owns post safety now.
        if (__fbSpecificSurfaceHydrationObserverV58 && __fbSpecificSurfaceHydrationObserverActiveV58) {
            try { __fbSpecificSurfaceHydrationObserverV58.disconnect(); } catch (e) {}
        }
        __fbSpecificSurfaceHydrationObserverActiveV58 = false;
        return false;
    } catch (e) { return false; }
};

const observeDOMChanges = () => {
    try {
        if (__fbDomObserverInstalled) return;
        __fbDomObserverInstalled = true;

        devLog('Setting up DOM observer with coalesced search/feed processing');

        const throttledRunAllFilters = createThrottle(() => runAllFilters(), 1800);
        const feedNodeSelector = 'div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="feed"] [role="article"], [role="article"]';
        const feedDeepSelector = 'div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [role="feed"] [role="article"], [role="article"], [aria-label="Kelat"][role="region"], [aria-label="Reels"][role="region"]';

        const isIgnoredMutationNode = (node) => {
            try {
                return !node ||
                    node === document.documentElement ||
                    node === document.body ||
                    node.id === 'fb-profile-screening-overlay-v44' ||
                    (node.closest && !!node.closest('#fb-profile-screening-overlay-v44')) ||
                    (node.matches && node.matches('script, style, link, meta'));
            } catch (e) {
                return false;
            }
        };

        // The profile veil is our own DOM. Its insertion/removal must not wake the filter
        // stack and recreate itself in an observer feedback loop.
        const mutationBatchOnlyIgnoredNodes = (mutations) => {
            try {
                let sawElement = false;
                const checkNode = (node) => {
                    if (!node || node.nodeType !== 1) return true;
                    sawElement = true;
                    return isIgnoredMutationNode(node);
                };

                for (let mi = 0; mi < mutations.length; mi++) {
                    const mutation = mutations[mi];
                    if (!checkNode(mutation.target)) return false;
                    const added = mutation.addedNodes || [];
                    for (let ni = 0; ni < added.length; ni++) {
                        if (!checkNode(added[ni])) return false;
                    }
                    const removed = mutation.removedNodes || [];
                    for (let ni = 0; ni < removed.length; ni++) {
                        if (!checkNode(removed[ni])) return false;
                    }
                }
                return sawElement;
            } catch (e) {
                return false;
            }
        };

        const mutationBatchOnlyMatches = (mutations, matcher) => {
            try {
                let sawMatch = false;
                let sawOther = false;
                const checkNode = (node) => {
                    if (!node || node.nodeType !== 1) return;
                    if (matcher(node)) {
                        sawMatch = true;
                    } else if (!isIgnoredMutationNode(node)) {
                        sawOther = true;
                    }
                };
                for (let mi = 0; mi < mutations.length && !(sawMatch && sawOther); mi++) {
                    const m = mutations[mi];
                    checkNode(m.target);
                    const added = m.addedNodes;
                    for (let ni = 0; added && ni < added.length && !(sawMatch && sawOther); ni++) {
                        checkNode(added[ni]);
                    }
                }
                return sawMatch && !sawOther;
            } catch (e) {
                return false;
            }
        };

        const observer = trackObserver(new MutationObserver((mutations) => {
            // v83: claim actual Facebook loading cards in this mutation turn, before the
            // ordinary post classifier or transient-interface early returns.
            syncFBNativeSkeletonMutationBatchV83(mutations);
            // v82: reconcile the detached native skeleton against real feed replacements.
            if (__fbNativeSkeletonSnapshotsV82.size) queueFBNativeSkeletonReconcileV82();
            // v59: route transitions are first-class. A missed History API call is still recoverable
            // when Facebook swaps the document shell and starts emitting the next mutation batch.
            if (handleFBSPARouteTransition('mutation')) {
                syncFBModalBackgroundLaneV332();
                return;
            }
            syncFBModalBackgroundLaneV332(mutations);
            // v87: make newly inserted right-rail contacts safe before any transient UI early exit.
            processFBContactRailMutationBatchV87(mutations);
            // v325: profile author bans must not depend on general post-scanner eligibility.
            // Only touch mutations containing a standalone post card; this avoids a
            // profile-account lookup for every unrelated Facebook DOM insertion.
            if (!isFBHomeFeedSurface() && !isFBMessengerPath()) {
                for (const mutation of mutations) {
                    if (mutation.type !== 'childList') continue;
                    for (const node of mutation.addedNodes) {
                        if (node?.nodeType !== 1) continue;
                        if (node.matches?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325) ||
                            node.closest?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325) ||
                            node.querySelector?.(FB_STANDALONE_AUTHOR_CARD_SELECTOR_V325)) {
                            scrubFBBlockedStandaloneProfileAuthorsV325(node, 12);
                        }
                    }
                }
            }

            // v57: the document-start micro-observer owns exact identity/chat-shell work.
            // Do not duplicate those scans in the already-busy main Facebook observer.
            if (mutationBatchOnlyIgnoredNodes(mutations)) return;

            // v54: the full Messenger app is native territory. Do not even classify its
            // role=article message mutations as feed changes.
            if (runFBMessengerNativeMaintenance()) return;

            // v55: while backgrounded, Facebook may dehydrate/recycle visible FeedUnits.
            // Do not revoke terminal decisions or attach one-pixel gates to that transient DOM.
            if (document.hidden) {
                __fbFeedMutatedWhileHiddenV55 = true;
                return;
            }

            // v40: Stories are Facebook-native/animated. Keep the overlay smooth by not
            // waking full feed/search crawlers for every progress/DOM tick.
            if (runFBStoriesNativeMaintenance()) return;
            const interactionHot = isFBUserInteractionHotV53();
            if (!interactionHot && runFBNativeInteractiveLightLane()) return;

            // v39: same notification/menu fast paths as before, but without building throwaway
            // arrays for every mutation batch. Less garbage collection, same decisions.
            if (mutationBatchOnlyMatches(mutations, isNotificationPanelElement)) {
                protectNotificationSurfaces(document);
                return;
            }

            if (mutationBatchOnlyMatches(mutations, isFBNativeTransientMenuElement)) {
                runFBNativeTransientMenuMaintenance();
                return;
            }

            if (!interactionHot) {
                runFBObserverMaintenance();
                if (isFBTrustedProfileTimelineSurface()) releaseFBTrustedTimelinePosts(document);
                if (updateFBCommentOverlayClass()) {
                    hideCriticalNavOnly();
                    return;
                }
                if (isFBNoPostScanUrl(window.location.href)) {
                    hideCriticalNavOnly();
                    return;
                }
            }

            // v327: the captured PYMK shell is already CSS-prehidden; sweep newly
            // hydrated semantic headings only on Dad's profile-like routes.
            if (document.documentElement?.classList.contains('fb-early-dad-profile-pymk-v327') &&
                shouldRunCadenced('dadProfilePYMKV327', 300, false)) {
                scrubFBDadProfilePYMKV327(document);
            }

            // Check for search/feed-related changes first for instant processing.
            // Classic loops let us stop scanning the mutation batch once both flags are known.
            let hasSearchChanges = false;
            let hasHomeFeedUnitChanges = false;
            const canonicalPostsV65 = new Set();
            const friendMutationRoots = (__fbStrictAccountEnabled &&
                (isFBFriendsSurfacePath() || isFBOwnProfileOverviewV72())) ? new Set() : null;

            for (let m = 0; m < mutations.length; m++) {
                const mutation = mutations[m];


                const addedNodes = mutation.addedNodes;
                if (addedNodes && addedNodes.length) {
                    for (let n = 0; n < addedNodes.length; n++) {
                        const node = addedNodes[n];
                        if (!node || node.nodeType !== 1) continue;

                        if (friendMutationRoots && friendMutationRoots.size < 24) {
                            const friendRoot = getFBFriendCardMutationRootV61(node);
                            if (friendRoot) friendMutationRoots.add(friendRoot);
                        }

                        if (isFBInsideEmbeddedChatSurfaceV56(node) || isFBEmbeddedChatMutationNodeV56(node)) {
                            // Native chat mutations are simply ignored here. The small observer
                            // performs a one-time cleanup only when a chat shell itself opens.
                            continue;
                        }

                        if (!hasSearchChanges && node.matches && (
                            node.matches('li[role="row"]') ||
                            node.matches('a[aria-describedby]') ||
                            node.matches('div[role="option"]') ||
                            node.matches('div[role="presentation"]')
                        )) {
                            hasSearchChanges = true;
                        }

                        const looksLikePostMutation = !isNotificationPanelElement(node) && !isFBCommentSurfaceElement(node) &&
                            (node.matches?.(FB_CANONICAL_POST_SELECTOR_V65) ||
                             node.closest?.(FB_CANONICAL_POST_SELECTOR_V65) ||
                             node.querySelector?.(FB_CANONICAL_POST_SELECTOR_V65));
                        if (looksLikePostMutation) {
                            collectFBCanonicalPostsV65(node, canonicalPostsV65, 36);
                            hasHomeFeedUnitChanges = canonicalPostsV65.size > 0;
                        }

                        // v66 semantic Page chrome cleanup stays local to the inserted subtree.
                        // No obfuscated-class ancestor surgery and no full-document 434 sweep.
                        if (isCurrentSpecificUrlSurface() && !looksLikePostMutation) {
                            try { scrubSpecificUrlNonFeedModules(node); } catch (e) {}
                        }

                        if (hasSearchChanges && hasHomeFeedUnitChanges) break;
                    }
                }

                if (hasSearchChanges && hasHomeFeedUnitChanges) break;
            }

            if (friendMutationRoots?.size) {
                updateFBFriendsSoftGate();
                friendMutationRoots.forEach(root => {
                    try { scrubBlockedFriendAndContactCards(root); } catch (e) {}
                });
            }

            // Process search results immediately if detected.
            if (hasSearchChanges) {
                processSearchResults();
            }

            // v65: MutationObserver runs before paint. Claim, screen and decide only the posts
            // touched by this mutation batch, even while scrolling; no document-wide feed pass follows.
            if (canonicalPostsV65.size) {
                noteFBFeedResumeMutationV60();
                updateFBHomeFeedGateClass();
                canonicalPostsV65.forEach(post => {
                    try {
                        // v78: ordinary React child insertions are NOT explicit policy changes.
                        // A stable approved post should not disappear/reappear on every
                        // comment, image or attachment hydration mutation.
                        screenFBCanonicalPostNowV65(post, false);
                    } catch (e) {}
                });
            }

            // v85: a real-content FeedUnit can be hidden by the document-start CSS
            // even when the local mutation classifier skipped its canonical wrapper.
            // One coalesced viewport-only catch-up; never unhide without a policy decision.
            if (hasHomeFeedUnitChanges) queueFBViewportUndecidedRescueV85();

            if (interactionHot && !hasSearchChanges) return;

            // Feed mutations are already finished locally. Only non-feed/search/reel work needs
            // the slower general maintenance scheduler.
            if (hasSearchChanges || (!hasHomeFeedUnitChanges && isFBReelTabUrl(window.location.href))) {
                throttledRunAllFilters();
            }
        }));

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: false,
            characterData: false
        });
        installFBLateHeaderCTATextWatchV295();
    } catch (e) {
        console.log('Error setting up DOM observer: ' + e.message);
    }
};
// Targeted friends/contact card cleanup. This does NOT approve/hide feed posts.
const scrubBlockedFriendAndContactCards = (root = document) => {
    try {
        refreshAccountScopedFilters();
        const scanRoot = root?.querySelectorAll ? root : document;
        learnFBTrustedProfilesFromFriendsSurface(scanRoot);
        if (!__fbStrictAccountEnabled) return;

        const queryIncludingRoot = (selector) => {
            const matches = [];
            try {
                if (scanRoot.nodeType === 1 && scanRoot.matches?.(selector)) matches.push(scanRoot);
                scanRoot.querySelectorAll?.(selector).forEach(node => matches.push(node));
            } catch (e) {}
            return matches;
        };

        const optionSelector = '[aria-label*="Lisää vaihtoehtoja kaverille"], [aria-label*="More options for friend"], [aria-label*="More options for"]';
        // v60: Current friends-list cards may expose only relative profile URLs or data-* identity
        // carriers during their first React paint. Match the same early carriers as the CSS softgate;
        // safety checks below still prevent profile-header/main wrappers from being used as cards.
        const modernProfileCardSelector = [
            'div.x78zum5.xdt5ytf.x12upk82',
            'div.x12upk82.xod5an3',
            ...(isFBFriendsSurfacePath() ? ['[role="main"] [role="listitem"]', '[role="main"] [role="row"]'] : [])
        ].map(shell => `${shell}:has(a[role="link"][href], [data-fbid], [data-profileid], [data-profile-id], [data-userid], [data-ownerid], [aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i], a[data-fbcleaner-urlsig*="facebook.com"])`).join(',');

        const collectSignals = (element) => {
            const chunks = [];
            const push = (value) => {
                if (value !== null && value !== undefined && value !== '') chunks.push(String(value));
            };

            if (!element) return '';
            if (isFBCommentSurfaceElement(element)) return '';

            push(element.textContent || element.innerText || '');
            if (element.getAttribute) {
                [
                    'aria-label', 'title', 'alt', 'href', 'src',
                    'data-hovercard', 'data-hovercard-prefer-more-content-show',
                    'data-profileid', 'data-profile-id',
                    'data-pageid', 'data-page-id',
                    'data-fbid', 'data-userid', 'data-ownerid',
                    'data-store', 'data-ft',
                    'data-fbcleaner-urlsig'
                ].forEach(attr => push(element.getAttribute(attr)));
            }
            if (element.href) push(element.href);
            if (element.src) push(element.src);

            if (element.querySelectorAll) {
                element.querySelectorAll([
                    'a[href]',
                    'img[src]',
                    'img[alt]',
                    '[aria-label]',
                    '[title]',
                    '[data-hovercard]',
                    '[data-profileid]',
                    '[data-profile-id]',
                    '[data-pageid]',
                    '[data-page-id]',
                    '[data-fbid]',
                    '[data-userid]',
                    '[data-ownerid]',
                    '[data-store]',
                    '[data-ft]',
                    '[data-fbcleaner-urlsig]'
                ].join(',')).forEach((child) => {
                    push(child.textContent || '');
                    push(child.href);
                    push(child.src);
                    [
                        'href', 'src', 'alt', 'aria-label', 'title',
                        'data-hovercard', 'data-hovercard-prefer-more-content-show',
                        'data-profileid', 'data-profile-id',
                        'data-pageid', 'data-page-id',
                        'data-fbid', 'data-userid', 'data-ownerid',
                        'data-store', 'data-ft',
                        'data-fbcleaner-urlsig'
                    ].forEach(attr => push(child.getAttribute && child.getAttribute(attr)));
                });
            }

            return chunks.join(' ');
        };

        const isBlockedSignal = (signal) => {
            return matchesAnyActiveRegex(signal) || matchesAnyBlockedFbid(signal) || matchesBlockedUrlCandidates(signal);
        };

        // v50: use the single canonical friends-surface classifier.

        const isUnsafeToUseAsFriendCard = (element) => {
            try {
                if (!element || element === document.body || element === document.documentElement) return true;
                if (typeof isTopLeftSearchDropdownElement === 'function' && isTopLeftSearchDropdownElement(element)) return true;
                if (typeof isFBCommentSurfaceElement === 'function' && isFBCommentSurfaceElement(element)) return true;
                if (typeof isProbablyProfileHeaderSafeElement === 'function' && isProbablyProfileHeaderSafeElement(element)) return true;
                if (element.matches && element.matches('main, [role="main"], [role="feed"], header, [role="banner"], nav, [role="navigation"], [data-pagelet="ProfileHeader"], [data-pagelet="ProfileActions"]')) return true;
                if (element.querySelector && element.querySelector('[data-pagelet="ProfileActions"], h1, [role="feed"], [role="main"]')) return true;
            } catch (e) {}
            return false;
        };

        const profileHrefLooksLikeFriendListPerson = (href = '') => {
            try {
                const raw = String(href || '');
                if (!raw) return false;
                const url = new URL(raw, location.origin);
                if (!/facebook\.com$/i.test(url.hostname) && !/\.facebook\.com$/i.test(url.hostname)) return false;
                const p = (url.pathname || '').toLowerCase();
                if (!p || p === '/' || p === '/home.php') return false;
                if (/\/(friends|friends_all|friends_mutual|friends_with_upcoming_birthdays|groups|pages|marketplace|messages|messenger|notifications|search|photo|photos|videos|watch|reel|stories|events|gaming|settings|help)(?:\/|$)/i.test(p)) return false;
                return true;
            } catch (e) { return false; }
        };

        const findFriendListCardShell = (element) => {
            try {
                if (!element) return null;

                const modernCard = element.closest && element.closest(modernProfileCardSelector);
                if (modernCard && !isUnsafeToUseAsFriendCard(modernCard)) {
                    // v73: a modern shell can be only the photo half of a person row.
                    // If its options button belongs to a larger single-person card,
                    // hide that entire card so the name isn't left behind.
                    const complete = findSingleFriendCardShell(modernCard);
                    if (complete && !isUnsafeToUseAsFriendCard(complete)) return complete;
                    return modernCard;
                }

                const explicitCard = element.closest && element.closest('[role="listitem"], li, [role="row"]');
                if (explicitCard && !isUnsafeToUseAsFriendCard(explicitCard)) return explicitCard;

                let current = element;
                let best = null;
                for (let depth = 0; depth < 12 && current && current !== document.body && current !== document.documentElement; depth++) {
                    if (isUnsafeToUseAsFriendCard(current)) break;
                    if (current.matches && current.matches('div, li, [role="listitem"], [role="row"]')) {
                        const profileLinks = current.querySelectorAll ? Array.from(current.querySelectorAll('a[href]')).filter(a => profileHrefLooksLikeFriendListPerson(a.getAttribute('href') || a.href || '')).length : 0;
                        const optionCount = current.querySelectorAll ? current.querySelectorAll(optionSelector).length : 0;
                        const pictures = current.querySelectorAll?.('img, svg[role="img"]')?.length || 0;
                        if (profileLinks > 3 || optionCount > 1 || pictures > 3) break;
                        if (profileLinks >= 1 && profileLinks <= 2 && pictures >= 1) {
                            // v73: the first wrapper can surround ONLY an avatar/profile link.
                            // Prefer its complete one-person card (name + photo + options)
                            // without climbing into a multi-person grid.
                            const text = String(current.textContent || '').trim();
                            if (!best || (text.length > 1 && text.length < 600)) best = current;
                            if (optionCount === 1 && text.length > 1) return current;
                        }
                    }
                    current = current.parentElement;
                }
                return best || null;
            } catch (e) { return null; }
        };

        const findSingleFriendCardShell = (element) => {
            if (!element) return null;

            const modernCard = element.closest && element.closest(modernProfileCardSelector);
            if (modernCard) return modernCard;

            let current = element;
            let best = null;
            for (let depth = 0; depth < 12 && current && current !== document.body && current !== document.documentElement; depth++) {
                if (current.matches && current.matches('div, li, [role="listitem"], [role="row"]')) {
                    const count = current.querySelectorAll ? current.querySelectorAll(optionSelector).length : 0;
                    const pictures = current.querySelectorAll?.('img, svg[role="img"]')?.length || 0;
                    const links = current.querySelectorAll?.('a[href]')?.length || 0;
                    const textLength = String(current.textContent || '').length;
                    if (count > 1 || pictures > 3 || links > 8 || textLength > 650) break;
                    if (count === 1 && !isUnsafeToUseAsFriendCard(current)) best = current;
                }
                current = current.parentElement;
            }
            return best || element.closest('[role="listitem"], li, [role="row"]') || element.closest('div') || element;
        };

        let hiddenCount = 0;
        let approvedCount = 0;

        const refreshRecycledProfileCard = (card) => {
            try {
                if (!card?.isConnected) return;
                const signature = buildFBElementDecisionSignature(card, 'profile-card');
                const previous = card.getAttribute('data-fb-profile-card-signature-v50') || '';
                if (previous && signature && previous !== signature) {
                    const wasHardHidden = hasFBCleanerHardHideClass(card);
                    if (wasHardHidden) clearFBCleanerHideStylesOnly(card);
                    card.classList.remove('fb-profile-card-processed', 'fb-profile-card-approved', 'fb-profile-card-banned', 'fb-element-banned');
                    card.removeAttribute('data-fb-v31-cache-type');
                    card.removeAttribute('data-fb-v31-cache-decision');
                    __fbElementDecisionCache.delete(card);
                }
                if (signature) card.setAttribute('data-fb-profile-card-signature-v50', signature);
            } catch (e) {}
        };

        queryIncludingRoot('.fb-profile-card-processed, .fb-profile-card-approved, .fb-profile-card-banned').forEach(refreshRecycledProfileCard);

        // Modern friends/profile cards, including x78zum5/xdt5ytf/x12upk82 and x12upk82/xod5an3 structures.
        queryIncludingRoot(modernProfileCardSelector).filter(card => !card.classList.contains('fb-profile-card-processed')).forEach((card) => {
            if (isFBCommentSurfaceElement(card)) return;
            card.classList.add('fb-profile-card-processed');

            // Do not let the broader v22 selector grab profile headers, main wrappers, or large friend grids.
            if (isUnsafeToUseAsFriendCard(card)) {
                card.classList.add('fb-profile-card-approved');
                approvedCount++;
                return;
            }

            const profileLinkCount = card.querySelectorAll
                ? Array.from(card.querySelectorAll('a[href]')).filter(a => profileHrefLooksLikeFriendListPerson(a.getAttribute('href') || a.href || '')).length
                : 0;
            if (profileLinkCount > 4) {
                card.classList.add('fb-profile-card-approved');
                approvedCount++;
                return;
            }

            if (applyCachedFBProfileCardDecision(card)) {
                if (card.classList.contains('fb-profile-card-banned')) hiddenCount++;
                else approvedCount++;
                return;
            }

            const signal = collectSignals(card);
            if (isBlockedSignal(signal)) {
                rememberFBElementDecision(card, 'profile-card', 'banned', 'blocked profile card signal');
                hideElementHard(card, 'fb-profile-card-banned');
                hiddenCount++;
            } else {
                rememberFBElementDecision(card, 'profile-card', 'approved');
                card.classList.add('fb-profile-card-approved');
                approvedCount++;
            }
        });

        // Friends-page cards and their leftover empty shells expose the target name in the options button aria-label.
        queryIncludingRoot(optionSelector + ':not(.fb-profile-card-processed)').forEach((button) => {
            if (isFBCommentSurfaceElement(button)) return;
            button.classList.add('fb-profile-card-processed');
            const card = findSingleFriendCardShell(button);
            if (!card || card.classList.contains('fb-profile-card-banned')) return;
            if (applyCachedFBProfileCardDecision(card)) {
                if (card.classList.contains('fb-profile-card-banned')) hiddenCount++;
                else approvedCount++;
                return;
            }

            const signal = collectSignals(card) + ' ' + collectSignals(button);
            if (isBlockedSignal(signal)) {
                rememberFBElementDecision(card, 'profile-card', 'banned', 'blocked friend/options signal');
                hideElementHard(card, 'fb-profile-card-banned');
                hiddenCount++;
            } else {
                rememberFBElementDecision(card, 'profile-card', 'approved');
                card.classList.add('fb-profile-card-approved');
                approvedCount++;
            }
        });

        // v21: Any Facebook friend-list page, not just the logged-in user's own friends page.
        // This catches blocked people by FBID, vanity URL, aria-label/name, profile-picture alt/aria, and URL signals.
        if (isFBFriendsSurfacePath()) {
            queryIncludingRoot('a[href]').forEach((link) => {
                try {
                    if (!link || link.classList.contains('fb-profile-card-processed')) return;
                    if (isFBCommentSurfaceElement(link)) return;
                    if (!profileHrefLooksLikeFriendListPerson(link.getAttribute('href') || link.href || '')) return;

                    const card = findFriendListCardShell(link);
                    if (!card || card.classList.contains('fb-profile-card-banned')) return;
                    if (card.classList.contains('fb-profile-card-processed')) return;
                    card.classList.add('fb-profile-card-processed');
                    if (applyCachedFBProfileCardDecision(card)) {
                        if (card.classList.contains('fb-profile-card-banned')) hiddenCount++;
                        else approvedCount++;
                        return;
                    }

                    const signal = collectSignals(card) + ' ' + collectSignals(link);
                    if (isBlockedSignal(signal)) {
                        rememberFBElementDecision(card, 'profile-card', 'banned', 'blocked friend-list signal');
                        hideElementHard(card, 'fb-profile-card-banned');
                        hiddenCount++;
                    } else {
                        rememberFBElementDecision(card, 'profile-card', 'approved');
                        card.classList.add('fb-profile-card-approved');
                        approvedCount++;
                    }
                } catch (e) {}
            });
        }

        // v72: own-profile Friends preview cards are not on a /friends route.
        // Find the Kaverit/Friends mini-grid by its heading and classify one tile at a
        // time. Never classify the shared grid, page header, or feed as a person.
        if (isFBOwnProfileOverviewV72()) {
            const headings = queryIncludingRoot('[role="main"] h2, [role="main"] h3, [role="main"] [role="heading"]');
            headings.slice(0, 30).forEach(heading => {
                try {
                    if (!/^(?:kaverit|friends)$/i.test(String(heading.textContent || '').trim())) return;
                    if (heading.closest('[role="feed"], [role="article"], [role="dialog"]')) return;
                    let section = heading.parentElement;
                    for (let depth = 0; section && depth < 10; depth++, section = section.parentElement) {
                        if (section.matches?.('[role="main"], main') || section.querySelector?.('h1, [role="feed"]')) break;
                        const images = section.querySelectorAll?.('img')?.length || 0;
                        if (images < 3 || images > 30) continue;
                        const profileLinks = Array.from(section.querySelectorAll?.('a[href]') || []).filter(a => profileHrefLooksLikeFriendListPerson(a.getAttribute('href') || a.href || ''));
                        if (profileLinks.length < 3 || profileLinks.length > 45) continue;
                        const tiles = new Set();
                        profileLinks.forEach(link => {
                            let node = link;
                            for (let step = 0; node && node !== section && step < 8; step++, node = node.parentElement) {
                                if (!node.matches?.('div, li, [role="listitem"]')) continue;
                                const count = Array.from(node.querySelectorAll?.('a[href]') || []).filter(a => profileHrefLooksLikeFriendListPerson(a.getAttribute('href') || a.href || '')).length;
                                const picCount = node.querySelectorAll?.('img')?.length || 0;
                                if (count >= 1 && count <= 2 && picCount === 1 &&
                                    String(node.textContent || '').length < 300 &&
                                    !isUnsafeToUseAsFriendCard(node)) {
                                    tiles.add(node);
                                    break;
                                }
                            }
                        });
                        tiles.forEach(card => {
                            card.classList.add('fb-own-friends-preview-card-v72');
                            refreshRecycledProfileCard(card);
                            if (card.classList.contains('fb-profile-card-banned')) return;
                            if (card.classList.contains('fb-profile-card-processed')) return;
                            card.classList.add('fb-profile-card-processed');
                            if (applyCachedFBProfileCardDecision(card)) return;
                            if (isBlockedSignal(collectSignals(card))) {
                                rememberFBElementDecision(card, 'profile-card', 'banned', 'blocked friends preview identity v72');
                                hideElementHard(card, 'fb-profile-card-banned');
                                hiddenCount++;
                            } else {
                                rememberFBElementDecision(card, 'profile-card', 'approved');
                                card.classList.add('fb-profile-card-approved');
                                approvedCount++;
                            }
                        });
                        break;
                    }
                } catch (e) {}
            });
        }

        // Right-rail chat/contact rows usually expose FBIDs through /messages/t/<id> links.
        queryIncludingRoot('a[href*="/messages/t/"], a[href*="messenger.com/t/"]').forEach((link) => {
            if (isFBCommentSurfaceElement(link)) return;
            const row = link.closest('[role="listitem"], li, [role="row"], [role="button"]') || link.closest('div') || link;
            if (!row || row.classList.contains('fb-profile-card-banned')) return;
            if (applyCachedFBProfileCardDecision(row)) return;
            const signal = collectSignals(row) + ' ' + collectSignals(link);
            if (isBlockedSignal(signal)) {
                rememberFBElementDecision(row, 'profile-card', 'banned', 'blocked messenger/contact signal');
                hideElementHard(row, 'fb-profile-card-banned');
                hiddenCount++;
            } else {
                rememberFBElementDecision(row, 'profile-card', 'approved');
            }
        });

        // v25.4.23: Facebook's right-side contacts can render as plain text/button rows before
        // useful /messages/t/ hrefs appear. Scan individual rows only, scoped to Haukkis strict account.
        const rightRailRoots = Array.from(queryIncludingRoot('[data-pagelet="RightRail"], [role="complementary"]'))
            .filter(isFBContactRailRootV88);
        rightRailRoots.forEach((rail) => {
            try {
                rail.querySelectorAll('[role="button"], [role="listitem"], [role="row"], a[href*="/messages/t/"], a[href*="profile.php?id="], a[href*="facebook.com/"]').forEach((seed) => {
                    try {
                        if (!seed || seed.classList.contains('fb-profile-card-banned')) return;
                        if (isFBCommentSurfaceElement(seed)) return;
                        const row = seed.closest('[role="listitem"], [role="row"], [role="button"]') || seed;
                        if (!row || row === rail || row.classList.contains('fb-profile-card-banned')) return;
                        if (row.closest('[aria-label*="Syntymäpäiv" i], [aria-label*="Birthday" i]')) return;

                        const visibleText = normalizeFBText(row.textContent || row.innerText || '');
                        if (!visibleText || visibleText.length > 180) return;
                        if (/^(yhteystiedot|contacts|ryhmäkeskustelut|group chats|luo ryhmäkeskustelu|create group chat|syntymäpäivät|birthdays)$/.test(visibleText)) return;

                        if (applyCachedFBProfileCardDecision(row)) return;
                        const signal = collectSignals(row) + ' ' + collectSignals(seed);
                        if (isBlockedSignal(signal)) {
                            rememberFBElementDecision(row, 'profile-card', 'banned', 'blocked right-rail contact signal');
                            hideElementHard(row, 'fb-profile-card-banned');
                            hiddenCount++;
                        } else {
                            rememberFBElementDecision(row, 'profile-card', 'approved');
                        }
                    } catch (e) {}
                });
            } catch (e) {}
        });

        if (hiddenCount > 0) devLog(`Hidden ${hiddenCount} blocked friend/contact/profile cards`);
        if (approvedCount > 0) devLog(`Approved ${approvedCount} friend/contact/profile cards`);
    } catch (e) {
        console.log('Error scrubbing friend/contact cards: ' + e.message);
    }
};


// ===== v87: home-feed right-rail contact no-glimpse handoff =====
// The v25 contact scrubber runs on an 8-second general-maintenance cadence. React can paint
// contacts well before that. Keep the INITIAL rail veiled and classify one-person rows in the
// same mutation turn; a separate rail-only observer catches identity changes without waking
// the whole Facebook/page post scanner. Never use this lane inside Messenger/chat/dialog UI.
const __fbContactRailObserversV87 = new Map();
const FB_CONTACT_RAIL_ROW_SELECTOR_V87 = '[role="button"]:has(img, svg image, i[data-visualcompletion="css-img"]), [role="listitem"]:has(img, svg image, i[data-visualcompletion="css-img"]), [role="row"]:has(img, svg image, i[data-visualcompletion="css-img"]), a[href*="/messages/t/"], a[href*="messenger.com/t/"]';

const isFBContactRailScopeV87 = () => {
    try {
        return isFBHomeFeedSurface() && isFBStrictElementAccount() &&
            !isFBMessengerPath(window.location.href) && !document.hidden;
    } catch (e) { return false; }
};

// v88: complementary is a generic accessible role, not proof of a contact rail.
// Require a real RightRail pagelet or contact-specific structure before scanning.
const isFBContactRailRootV88 = (rail) => {
    try {
        if (!rail?.matches || isNotificationPanelElement(rail)) return false;
        if (rail.matches('[data-pagelet="RightRail"]')) return true;
        if (!rail.matches('[role="complementary"]') ||
            rail.closest('[role="dialog"], [role="menu"], [role="feed"], [role="main"]')) return false;
        if (rail.matches('[aria-label*="Yhteystiedot" i], [aria-label*="Contacts" i]')) return true;
        return !!rail.querySelector([
            'a[href*="/messages/t/"]', 'a[href*="messenger.com/t/"]',
            '[aria-label*="Yhteystiedot" i]', '[aria-label*="Contacts" i]'
        ].join(',')) || /^(?:yhteystiedot|contacts)$/i.test(
            String(rail.querySelector('h2, h3, [role="heading"]')?.textContent || '').trim());
    } catch (e) { return false; }
};

const getFBContactRailRootsV87 = () => {
    try {
        const pageletRails = Array.from(document.querySelectorAll('[data-pagelet="RightRail"]'));
        if (pageletRails.length) return pageletRails.filter(isFBContactRailRootV88).slice(0, 3);
        return Array.from(document.querySelectorAll('[role="complementary"]'))
            .filter(isFBContactRailRootV88).slice(0, 3);
    } catch (e) { return []; }
};

const findFBContactRailRowV87 = (seed, rail) => {
    try {
        const node = seed?.nodeType === 1 ? seed : seed?.parentElement;
        if (!node || !rail.contains(node)) return null;
        const row = node.closest('[role="button"], [role="listitem"], [role="row"]') ||
            node.closest('a[href*="/messages/t/"], a[href*="messenger.com/t/"]');
        if (!row || !rail.contains(row) || row === rail) return null;
        if (row.closest('[role="dialog"], [role="menu"], [role="feed"], [role="main"]')) return null;
        return row;
    } catch (e) { return null; }
};

const collectFBContactRailSignalsV87 = (row) => {
    const parts = [];
    try {
        if (!row) return '';
        parts.push(row.textContent || '');
        const attrs = ['aria-label','title','alt','href','src','data-fbid','data-profileid',
            'data-profile-id','data-userid','data-ownerid','data-hovercard','data-store','data-ft'];
        const visit = (element) => {
            for (let a = 0; a < attrs.length; a++) {
                const value = element.getAttribute?.(attrs[a]);
                if (value) parts.push(value);
            }
            if (element.href) parts.push(element.href);
            if (element.src) parts.push(element.src);
        };
        visit(row);
        const carriers = row.querySelectorAll?.('a[href], img, [aria-label], [data-fbid], [data-profileid], [data-userid], [data-hovercard]') || [];
        for (let i = 0; i < carriers.length && i < 16; i++) visit(carriers[i]);
    } catch (e) {}
    return parts.join(' ');
};

const screenFBContactRailRowV87 = (row) => {
    try {
        if (!row || !row.isConnected) return;
        if (row.matches('[role="complementary"], [data-pagelet="RightRail"]')) return;
        if (row.closest('[role="dialog"], [role="menu"], [role="feed"], [role="main"]')) return;
        // Never turn a whole multi-person contact list into a banned card.
        if ((row.querySelectorAll?.('img')?.length || 0) > 3 ||
            (row.querySelectorAll?.('[role="button"]')?.length || 0) > 3) return;

        const text = String(row.textContent || '').trim();
        const isBirthday = !!row.closest('[aria-label*="Syntymäpäiv" i], [aria-label*="Birthday" i]');
        const signal = collectFBContactRailSignalsV87(row);
        const signature = hashFBString(signal) + ':' + signal.length;
        const oldSignature = row.getAttribute('data-fb-contact-rail-signature-v87');
        if (oldSignature && oldSignature !== signature && hasFBCleanerHardHideClass(row)) {
            clearFBCleanerHideStylesOnly(row);
            row.classList.remove('fb-profile-card-banned', 'fb-element-banned');
            __fbElementDecisionCache.delete(row);
            row.removeAttribute('data-fb-v31-cache-type');
            row.removeAttribute('data-fb-v31-cache-decision');
        }
        row.setAttribute('data-fb-contact-rail-signature-v87', signature);

        // Leave incomplete identity rows behind the CSS gate, never fail-open on empty text.
        if (!isBirthday && !text && !row.querySelector('a[href*="/messages/t/"], a[href*="messenger.com/t/"]')) {
            row.classList.remove('fb-contact-rail-approved-v87');
            return;
        }
        if (!isBirthday && (matchesAnyActiveRegex(signal) || matchesAnyBlockedFbid(signal) ||
            matchesBlockedUrlCandidates(signal))) {
            row.classList.remove('fb-contact-rail-approved-v87', 'fb-profile-card-approved');
            rememberFBElementDecision(row, 'profile-card', 'banned', 'blocked right-rail contact v87');
            hideElementHard(row, 'fb-profile-card-banned');
            return;
        }
        if (row.classList.contains('fb-profile-card-banned')) {
            // Another blocker owns a terminal decision unless React actually recycled this row.
            return;
        }
        rememberFBElementDecision(row, 'profile-card', 'approved');
        row.classList.add('fb-contact-rail-approved-v87');
    } catch (e) {}
};

const screenFBContactRailV87 = (rail) => {
    try {
        if (!rail?.isConnected || !isFBContactRailScopeV87()) return;
        refreshAccountScopedFilters();
        if (!__fbStrictAccountEnabled) return;
        const rows = rail.querySelectorAll(FB_CONTACT_RAIL_ROW_SELECTOR_V87);
        const decided = new Set();
        for (let i = 0; i < rows.length && i < 140; i++) {
            const row = findFBContactRailRowV87(rows[i], rail) || rows[i];
            if (decided.has(row)) continue;
            // A parent list-item with a nested person button should not be screened as a second person.
            if (row.matches('[role="listitem"], [role="row"]') && row.querySelector('[role="button"]:has(img, svg image, i[data-visualcompletion="css-img"])')) continue;
            decided.add(row);
            screenFBContactRailRowV87(row);
        }
        // Reveal the *rail* only after every eligible row above has received an individual decision.
        rail.classList.add('fb-contact-rail-ready-v87');
    } catch (e) {}
};

const syncFBContactRailNoGlimpseV87 = () => {
    try {
        if (!isFBContactRailScopeV87()) {
            for (const observer of __fbContactRailObserversV87.values()) observer.disconnect();
            __fbContactRailObserversV87.clear();
            return;
        }
        const roots = getFBContactRailRootsV87();
        for (const [root, observer] of __fbContactRailObserversV87) {
            if (!root.isConnected || !roots.includes(root)) {
                observer.disconnect();
                __fbContactRailObserversV87.delete(root);
            }
        }
        roots.forEach(rail => {
            screenFBContactRailV87(rail);
            if (__fbContactRailObserversV87.has(rail)) return;
            const observer = trackObserver(new MutationObserver(mutations => {
                if (!isFBContactRailScopeV87()) return;
                // Only this one right-rail subtree; never watch attributes across the main page.
                // Class/style/decision-attribute writes are excluded to avoid feedback loops.
                if (mutations.some(m => m.type === 'childList' || m.type === 'characterData' || m.type === 'attributes')) {
                    screenFBContactRailV87(rail);
                }
            }));
            observer.observe(rail, {
                childList: true,
                characterData: true,
                attributes: true,
                subtree: true,
                attributeFilter: ['href', 'aria-label', 'title', 'alt', 'src', 'data-fbid',
                    'data-profileid', 'data-profile-id', 'data-userid', 'data-ownerid',
                    'data-hovercard', 'data-store', 'data-ft']
            });
            __fbContactRailObserversV87.set(rail, observer);
        });
    } catch (e) {}
};

const processFBContactRailMutationBatchV87 = (mutations) => {
    try {
        if (!isFBContactRailScopeV87()) return;
        // Most page mutations are feed/chat hydration; look for a rail before any work.
        for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            const target = m.target?.nodeType === 1 ? m.target : m.target?.parentElement;
            const currentRail = target?.closest?.('[data-pagelet="RightRail"], [role="complementary"]');
            // Already-observed rails have their own focused observer. Avoid duplicate scans.
            if (currentRail && isFBContactRailRootV88(currentRail) && !__fbContactRailObserversV87.has(currentRail)) {
                syncFBContactRailNoGlimpseV87();
                return;
            }
            for (const node of m.addedNodes || []) {
                if (node?.nodeType !== 1) continue;
                if (isFBContactRailRootV88(node) ||
                    (!__fbContactRailObserversV87.size &&
                     !node.matches?.('[role="feed"], [role="article"], [data-pagelet^="FeedUnit_"]') &&
                     Array.from(node.querySelectorAll?.('[data-pagelet="RightRail"], [role="complementary"]') || [])
                         .some(isFBContactRailRootV88))) {
                    syncFBContactRailNoGlimpseV87();
                    return;
                }
            }
        }
    } catch (e) {}
};

// ===== v61: friends-list live FBID lane =====
// Friends cards hydrate in pieces. Keep the broad whole-page scanners out of the hot path:
// child insertions are handled locally by the existing main observer, while this tiny
// attribute-only observer catches late href/FBID identity hydration before the next paint.
const getFBFriendCardMutationRootV61 = (node) => {
    try {
        const element = node?.nodeType === 1 ? node : node?.parentElement;
        if (!element || !(isFBFriendsSurfacePath() || isFBOwnProfileOverviewV72())) return null;
        if (element.closest?.('[role="feed"], [role="article"], [role="dialog"]')) return null;
        const main = element.closest?.('[role="main"], main');
        if (!main) return null;

        if (isFBOwnProfileOverviewV72()) {
            const preview = element.closest?.('[data-pagelet*="ProfileAppSection" i], .fb-own-friends-preview-card-v72');
            if (preview && preview !== main) return preview;
            // Facebook's overview often omits a ProfileAppSection pagelet entirely.
            // Find the closest small wrapper around its Friends heading instead.
            let current = element;
            for (let depth = 0; current && current !== main && depth < 17; depth++, current = current.parentElement) {
                if (!current.querySelectorAll) continue;
                const titles = current.querySelectorAll('h2, h3, [role="heading"]');
                if (titles.length > 5) break;
                for (let i = 0; i < titles.length; i++) {
                    if (/^(?:kaverit|friends)$/i.test(String(titles[i].textContent || '').trim())) return current;
                }
            }
            return null;
        }
        const modern = element.closest?.('div.x78zum5.xdt5ytf.x12upk82, div.x12upk82.xod5an3');
        if (modern && modern !== main) return modern;

        const explicit = element.closest?.('[role="listitem"], li, [role="row"]');
        if (explicit && explicit !== main) {
            const profileLinks = explicit.querySelectorAll?.('a[href]')?.length || 0;
            if (profileLinks <= 10) return explicit;
        }

        let current = element;
        let candidate = null;
        for (let depth = 0; current && current !== main && depth < 10; depth++, current = current.parentElement) {
            if (!current.matches?.('div, li, [role="listitem"], [role="row"]')) continue;
            const optionCount = current.querySelectorAll?.('[aria-label*="Lisää vaihtoehtoja kaverille" i], [aria-label*="More options for friend" i]')?.length || 0;
            const identityCount = current.querySelectorAll?.('a[href], [data-fbid], [data-profileid], [data-profile-id], [data-userid], [data-ownerid]')?.length || 0;
            const pictures = current.querySelectorAll?.('img, svg[role="img"]')?.length || 0;
            if (optionCount > 1 || identityCount > 10 || pictures > 3 || String(current.textContent || '').length > 650) break;
            if (identityCount >= 1) candidate = current;
            if (optionCount === 1 && identityCount >= 1 && current.querySelector?.('img, svg[role="img"]')) return current;
        }
        return candidate;
    } catch (e) {}
    return null;
};

let __fbFriendsIdentityAttributeObserverV61 = null;
let __fbFriendsIdentityAttributeObserverActiveV61 = false;
const refreshFBFriendsIdentityAttributeObserverV61 = () => {
    try {
        const shouldObserve = !!(
            document.documentElement &&
            __fbStrictAccountEnabled &&
            (isFBFriendsSurfacePath() || isFBOwnProfileOverviewV72())
        );

        if (!shouldObserve) {
            if (__fbFriendsIdentityAttributeObserverV61 && __fbFriendsIdentityAttributeObserverActiveV61) {
                try { __fbFriendsIdentityAttributeObserverV61.disconnect(); } catch (e) {}
            }
            __fbFriendsIdentityAttributeObserverActiveV61 = false;
            return false;
        }

        if (!__fbFriendsIdentityAttributeObserverV61) {
            __fbFriendsIdentityAttributeObserverV61 = trackObserver(new MutationObserver(mutations => {
                if (document.hidden || !(isFBFriendsSurfacePath() || isFBOwnProfileOverviewV72()) || !__fbStrictAccountEnabled) return;
                const roots = new Set();
                for (let i = 0; i < mutations.length && roots.size < 24; i++) {
                    const root = getFBFriendCardMutationRootV61(mutations[i].target);
                    if (root) roots.add(root);
                }
                roots.forEach(root => {
                    try { scrubBlockedFriendAndContactCards(root); } catch (e) {}
                });
            }));
        }

        if (!__fbFriendsIdentityAttributeObserverActiveV61) {
            __fbFriendsIdentityAttributeObserverV61.observe(document.documentElement, {
                attributes: true,
                characterData: true, // v73: names can hydrate as text without any attribute change.
                subtree: true,
                attributeFilter: [
                    'href', 'data-fbid', 'data-profileid', 'data-profile-id',
                    'data-userid', 'data-ownerid', 'data-hovercard', 'data-store', 'data-ft',
                    'aria-label', 'title', 'alt', 'src'
                ]
            });
            __fbFriendsIdentityAttributeObserverActiveV61 = true;
        }
        return true;
    } catch (e) {
        return false;
    }
};


// ===== v56: embedded chat-tab native lane + exact identity micro-pass =====
const FB_EMBEDDED_CHAT_SCANNER_STATE_SELECTOR_V56 = [
    '.fb-post-screening-v47', '.fb-post-pending', '.fb-post-scanning',
    '.fb-post-expanding', '.fb-post-banned', '.fb-element-banned',
    '.fb-post-approved', '.fb-feed-unit-approved', '.fb-post-processed',
    '.fb-feed-slot-screening-v51', '.fb-feed-slot-hydrating-v52',
    '.fb-native-post-hydrating-v52', '.fb-feed-slot-banned-v49',
    '[data-fb-v25-scan-complete]', '[data-fb-v46-approved-key]', '[data-fb-v67-terminal-key]',
    '[data-fb-v47-screen-start]', '[data-fb-v49-collapsed-slot]',
    '[data-fb-v52-hydrating-slot]'
].join(',');

const releaseFBEmbeddedChatPostScannerStateV56 = (root = document) => {
    try {
        const scanRoot = root?.querySelectorAll ? root : document;
        const surfaces = [];
        const addSurface = marker => {
            try {
                const surface = getFBEmbeddedChatRootV56(marker);
                if (surface && !surfaces.includes(surface) && surfaces.length < 12) surfaces.push(surface);
            } catch (e) {}
        };

        if (scanRoot.nodeType === 1) {
            if (isFBInsideEmbeddedChatSurfaceV56(scanRoot) || scanRoot.matches?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56)) addSurface(scanRoot);
            if (scanRoot.querySelector?.(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56)) {
                const markers = scanRoot.querySelectorAll(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56);
                for (let i = 0; i < markers.length && i < 24; i++) addSurface(markers[i]);
            }
        } else {
            const markers = document.querySelectorAll(FB_EMBEDDED_CHAT_MARKER_SELECTOR_V56);
            for (let i = 0; i < markers.length && i < 24; i++) addSurface(markers[i]);
        }

        let released = 0;
        const seen = new WeakSet();
        surfaces.forEach(surface => {
            try {
                surface.classList?.add('fb-embedded-chat-native-v56');
                const nodes = [];
                if (surface.matches?.(FB_EMBEDDED_CHAT_SCANNER_STATE_SELECTOR_V56)) nodes.push(surface);
                surface.querySelectorAll?.(FB_EMBEDDED_CHAT_SCANNER_STATE_SELECTOR_V56).forEach(node => {
                    if (nodes.length < 1200) nodes.push(node);
                });

                nodes.forEach(node => {
                    try {
                        if (!node?.classList || seen.has(node)) return;
                        seen.add(node);

                        // A whole chat tab hidden for an isolated FBID is intentional identity policy.
                        if (node.getAttribute?.('data-fb-isolated-identity-hide-v56') === '1') return;

                        const hadHardHide = hasFBCleanerHardHideClass(node);
                        if (hadHardHide) clearFBCleanerHideStylesOnly(node);
                        try { releaseFBNativeHydrationSlotV53(node); } catch (e) {}

                        node.classList.remove(
                            'fb-post-screening-v47', 'fb-post-pending', 'fb-post-scanning',
                            'fb-post-expanding', 'fb-post-banned', 'fb-element-banned',
                            'fb-post-approved', 'fb-feed-unit-approved', 'fb-post-processed',
                            'fb-feed-slot-screening-v51', 'fb-feed-slot-hydrating-v52',
                            'fb-native-post-hydrating-v52', 'fb-feed-slot-banned-v49'
                        );
                        [
                            'data-fb-v25-scan-complete', 'data-fb-v46-approved-key', 'data-fb-v67-terminal-key',
                            'data-fb-v47-screen-start', 'data-fb-v49-collapsed-slot',
                            'data-fb-v52-hydrating-slot', 'data-fb-v31-cache-type',
                            'data-fb-v31-cache-decision'
                        ].forEach(attr => node.removeAttribute?.(attr));
                        node.style?.removeProperty('--fb-v47-screen-height');
                        node.style?.removeProperty('--fb-v51-screen-height');
                        try { __fbPostHydrationState.delete(node); } catch (e) {}
                        released++;
                    } catch (e) {}
                });
            } catch (e) {}
        });
        return released;
    } catch (e) {
        return 0;
    }
};

const collectFBExactIdentityCarrierSignalV56 = (carrier) => {
    try {
        const chunks = [];
        const push = value => {
            const text = String(value || '').trim();
            if (text) chunks.push(text.slice(0, 1000));
        };
        const inspect = node => {
            if (!node) return;
            push(node.href || node.getAttribute?.('href'));
            [
                'data-fbid', 'data-profileid', 'data-profile-id', 'data-userid',
                'data-ownerid', 'data-hovercard', 'data-store', 'data-ft'
            ].forEach(attr => push(node.getAttribute?.(attr)));
        };
        inspect(carrier);
        const parentLink = carrier?.closest?.('a[href]');
        if (parentLink && parentLink !== carrier) inspect(parentLink);
        return chunks.join(' ');
    } catch (e) {
        return '';
    }
};

const isFBNotificationIdentityImmuneV57 = (element) => {
    try {
        const node = element?.nodeType === 1 ? element : element?.parentElement;
        if (!node?.closest) return false;
        if (node.closest('.fb-notifications-protected, [data-pagelet*="Notification" i], [aria-label*="Notifications" i], [aria-label*="Ilmoitukset" i]') ||
            isFBNotificationToastV88(node)) return true;
        const popup = node.closest('[role="dialog"], [role="menu"], [role="list"], [role="region"]');
        return !!(popup && isNotificationPanelElement(node));
    } catch (e) {
        return false;
    }
};

const findFBIsolatedIdentityShellV56 = (carrier) => {
    try {
        if (!carrier?.closest || isFBNotificationIdentityImmuneV57(carrier)) return null;

        const chatHeader = carrier.closest('[data-pagelet="MWChatTabHeader"]');
        if (chatHeader) return getFBEmbeddedChatRootV56(chatHeader);

        const href = String(carrier.href || carrier.getAttribute?.('href') || '');
        const isThreadCarrier = /\/(?:messages(?:\/e2ee)?|messenger)\/t\//i.test(href);
        const strictSurfaceSelector = [
            '[data-pagelet="RightRail"]', '[role="complementary"]',
            '[data-pagelet*="Messenger" i]', '[data-pagelet*="MWChat" i]',
            '[aria-label*="Yhteystiedot" i]', '[aria-label*="Contacts" i]',
            '[aria-label*="Keskustelut" i]', '[aria-label*="Chats" i]'
        ].join(',');

        let surface = carrier.closest(strictSurfaceSelector);
        if (!surface && isFBMessengerPath(window.location.href)) {
            surface = carrier.closest('[role="main"], main');
        }
        // Some Messenger dropdown builds expose only a thread href under a generic dialog.
        // This fallback is thread-link-only, so ordinary notification profile links cannot enter it.
        if (!surface && isThreadCarrier) {
            surface = carrier.closest('[role="dialog"], [role="menu"], [role="listbox"]');
        }
        if (!surface || isFBNotificationIdentityImmuneV57(surface)) return null;

        const explicit = carrier.closest('[role="listitem"], [role="row"], li');
        if (explicit && explicit !== surface && !explicit.querySelector?.('[role="textbox"], textarea, form')) return explicit;

        let node = carrier;
        let best = carrier.closest('a[href*="/messages/"], a[href*="/messenger/"]') || carrier;
        for (let depth = 0; node && node !== surface && depth < 8; depth++, node = node.parentElement) {
            if (!node.matches?.('div, li, a, [role="button"], [role="listitem"], [role="row"]')) continue;
            if (node.querySelector?.('[role="textbox"], textarea, form, h1')) break;
            const links = node.querySelectorAll?.('a[href*="/messages/t/"], a[href*="/messages/e2ee/t/"], a[href*="/messenger/t/"]') || [];
            if (links.length === 1) best = node;
            if (links.length > 2) break;
        }
        return best && best !== surface && !isFBNotificationIdentityImmuneV57(best) ? best : null;
    } catch (e) {
        return null;
    }
};

// One shared carrier selector for both the document-start precheck and the focused scrub.
// Generic profile anchors are only queried after the node is proven to be inside Contacts/Messenger.
const FB_EXACT_IDENTITY_CARRIER_SELECTOR_V56 = [
    'a[href*="/messages/t/"]', 'a[href*="/messages/e2ee/t/"]',
    'a[href*="/messenger/t/"]', '[data-pagelet="MWChatTabHeader"] a[href]',
    'a[href^="/"]', 'a[href*="facebook.com/"]',
    '[data-fbid]', '[data-profileid]', '[data-profile-id]',
    '[data-userid]', '[data-ownerid]'
].join(',');

const scrubFBIsolatedIdentityCarriersNowV56 = (root = document) => {
    try {
        // Account scope is already cached by refreshAccountScopedFilters(). Calling it for
        // every mutation was needlessly waking the whole regex/filter setup.
        if (!__fbStrictAccountEnabled && !isFBStrictElementAccount()) return 0;
        if (root?.nodeType === 1 && isFBNotificationIdentityImmuneV57(root)) return 0;

        const scanRoot = root?.querySelectorAll ? root : document;
        const carriers = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.(FB_EXACT_IDENTITY_CARRIER_SELECTOR_V56)) carriers.push(scanRoot);
        scanRoot.querySelectorAll?.(FB_EXACT_IDENTITY_CARRIER_SELECTOR_V56).forEach(node => {
            if (carriers.length < 420) carriers.push(node);
        });

        let hidden = 0;
        const seenShells = new WeakSet();
        carriers.forEach(carrier => {
            try {
                if (isFBNotificationIdentityImmuneV57(carrier)) return;
                const signal = collectFBExactIdentityCarrierSignalV56(carrier);
                const shell = findFBIsolatedIdentityShellV56(carrier);
                if (!shell || seenShells.has(shell)) return;
                seenShells.add(shell);

                if (!matchesAnyBlockedFbid(signal)) {
                    if (shell.getAttribute?.('data-fb-isolated-identity-hide-v56') === '1') {
                        clearFBCleanerHideStylesOnly(shell);
                        shell.classList.remove('fb-profile-card-banned', 'fb-element-banned');
                        shell.removeAttribute('data-fb-isolated-identity-hide-v56');
                    }
                    return;
                }

                shell.setAttribute?.('data-fb-isolated-identity-hide-v56', '1');
                try { rememberFBElementDecision(shell, 'profile-card', 'banned', 'exact isolated FBID no-glimpse v56'); } catch (e) {}
                hideElementHard(shell, 'fb-profile-card-banned');
                hidden++;
            } catch (e) {}
        });
        return hidden;
    } catch (e) {
        return 0;
    }
};

// Paint-time precheck for the small identity/chat observer. The main Facebook observer is
// installed at DOMContentLoaded; this one attaches immediately at document-start so initial
// contact rows cannot paint first and get removed a moment later.
const FB_IDENTITY_NATIVE_SCOPE_SELECTOR_V57 = [
    '[data-pagelet="RightRail"]', '[role="complementary"]',
    '[data-pagelet*="Messenger" i]', '[data-pagelet*="MWChat" i]',
    '[aria-label*="Yhteystiedot" i]', '[aria-label*="Contacts" i]',
    '[aria-label*="Keskustelut" i]', '[aria-label*="Chats" i]'
].join(',');

const FB_EMBEDDED_CHAT_ROOT_INSERT_SELECTOR_V57 = [
    '[data-pagelet="MWChatTabHeader"]',
    '[data-pagelet="MAWSecureThreadDetailWrapper"]'
].join(',');

const fbNodeMayContainIsolatedIdentityV56 = (node) => {
    try {
        if (!node || node.nodeType !== 1 || isFBNotificationIdentityImmuneV57(node)) return false;

        // Check the narrow surface first. Feed posts commonly carry data-fbid attributes;
        // searching those before knowing we are inside Contacts/Messenger was the hot path.
        const nativeScope = isFBMessengerPath(window.location.href) ||
            !!node.closest?.(FB_IDENTITY_NATIVE_SCOPE_SELECTOR_V57) ||
            !!node.matches?.(FB_IDENTITY_NATIVE_SCOPE_SELECTOR_V57) ||
            !!node.querySelector?.(FB_IDENTITY_NATIVE_SCOPE_SELECTOR_V57);
        if (nativeScope) {
            return !!(
                node.matches?.(FB_EXACT_IDENTITY_CARRIER_SELECTOR_V56) ||
                node.querySelector?.(FB_EXACT_IDENTITY_CARRIER_SELECTOR_V56)
            );
        }

        // Allow generic popup handling only when the inserted subtree contains an actual
        // Messenger thread URL. Profile/data IDs alone are not enough—notifications have those.
        const thread = node.matches?.('a[href*="/messages/t/"], a[href*="/messages/e2ee/t/"], a[href*="/messenger/t/"]')
            ? node
            : node.querySelector?.('a[href*="/messages/t/"], a[href*="/messages/e2ee/t/"], a[href*="/messenger/t/"]');
        return !!(thread && thread.closest?.('[role="dialog"], [role="menu"], [role="listbox"]') && !isFBNotificationIdentityImmuneV57(thread));
    } catch (e) {
        return false;
    }
};

let __fbIdentityChatMicroObserverInstalledV56 = false;
const installFBIdentityChatMicroObserverV56 = () => {
    try {
        if (__fbIdentityChatMicroObserverInstalledV56 || !document.documentElement) return;
        __fbIdentityChatMicroObserverInstalledV56 = true;

        const observer = trackObserver(new MutationObserver(mutations => {
            if (document.hidden) return;
            const identityRoots = new Set();
            const chatRoots = new Set();

            for (let mi = 0; mi < mutations.length; mi++) {
                const added = mutations[mi].addedNodes || [];
                for (let ni = 0; ni < added.length; ni++) {
                    const node = added[ni];
                    if (!node || node.nodeType !== 1 || isFBNotificationIdentityImmuneV57(node)) continue;

                    // Only a newly opened chat shell needs cleanup. Individual MWMessageRow
                    // insertions are already excluded by the main feed observer and must not
                    // trigger a 1,200-node chat-tree sweep for every incoming message.
                    const chatMarker = node.matches?.(FB_EMBEDDED_CHAT_ROOT_INSERT_SELECTOR_V57)
                        ? node
                        : node.querySelector?.(FB_EMBEDDED_CHAT_ROOT_INSERT_SELECTOR_V57);
                    if (chatMarker && chatRoots.size < 8) chatRoots.add(chatMarker);

                    if (__fbStrictAccountEnabled && identityRoots.size < 24 && fbNodeMayContainIsolatedIdentityV56(node)) {
                        identityRoots.add(node);
                    }
                }
            }

            chatRoots.forEach(root => {
                try { releaseFBEmbeddedChatPostScannerStateV56(root); } catch (e) {}
            });
            identityRoots.forEach(root => {
                try { scrubFBIsolatedIdentityCarriersNowV56(root); } catch (e) {}
            });
        }));
        observer.observe(document.documentElement, { childList: true, subtree: true });

        // Catch only existing native identity/chat roots. A document-wide data-* scan here was
        // expensive and unnecessary; the document-start observer covers new rows before paint.
        try {
            const roots = document.querySelectorAll(FB_IDENTITY_NATIVE_SCOPE_SELECTOR_V57);
            for (let i = 0; i < roots.length && i < 16; i++) scrubFBIsolatedIdentityCarriersNowV56(roots[i]);
        } catch (e) {}
        try {
            const chats = document.querySelectorAll(FB_EMBEDDED_CHAT_ROOT_INSERT_SELECTOR_V57);
            for (let i = 0; i < chats.length && i < 8; i++) releaseFBEmbeddedChatPostScannerStateV56(chats[i]);
        } catch (e) {}
    } catch (e) {
        __fbIdentityChatMicroObserverInstalledV56 = false;
    }
};


installFBIdentityChatMicroObserverV56();


// ===== v54: MESSENGER FULL-PAGE NATIVE LANE =====
// No feed/post/search/profile/content filtering on /messages* or /messenger*.
// The only allowed identity action is hiding a blocked person's inbox/contact row,
// based on identity-facing attributes/name fields rather than the message preview text.
const collectFBMessengerRowIdentitySignal = (row, link) => {
    try {
        const chunks = [];
        const push = value => {
            const text = String(value || '').trim();
            if (text) chunks.push(text.slice(0, 500));
        };
        const inspect = node => {
            if (!node) return;
            push(node.href || node.getAttribute?.('href'));
            push(node.src || node.getAttribute?.('src'));
            [
                'aria-label', 'title', 'alt', 'data-fbid', 'data-profileid', 'data-profile-id',
                'data-userid', 'data-ownerid', 'data-hovercard', 'data-store', 'data-ft'
            ].forEach(attr => push(node.getAttribute?.(attr)));
        };

        inspect(link);
        inspect(row);
        const identityNodes = row?.querySelectorAll?.([
            'img[alt]', 'img[aria-label]', '[role="img"][aria-label]',
            'a[aria-label]', 'a[title]', '[data-fbid]', '[data-profileid]',
            '[data-profile-id]', '[data-userid]', '[data-ownerid]', '[data-hovercard]'
        ].join(',')) || [];
        for (let i = 0; i < identityNodes.length && i < 24; i++) inspect(identityNodes[i]);

        // Messenger's first short dir=auto label is normally the conversation/person name.
        // Do not feed the whole row text to regexes: it contains the latest message preview.
        const labels = row?.querySelectorAll?.('span[dir="auto"], strong, h3, h4') || [];
        for (let i = 0, kept = 0; i < labels.length && kept < 1; i++) {
            const value = String(labels[i].textContent || '').replace(/\s+/g, ' ').trim();
            if (!value || value.length > 120) continue;
            push(value);
            kept++;
        }
        return chunks.join(' ');
    } catch (e) {
        return '';
    }
};

const findFBMessengerInboxRow = (link) => {
    try {
        if (!link?.closest) return null;
        const direct = link.closest('[role="listitem"], [role="row"], li, [role="button"]');
        if (direct && !direct.matches?.('main, [role="main"]')) return direct;

        let node = link;
        let best = null;
        for (let depth = 0; node && node !== document.body && depth < 7; depth++, node = node.parentElement) {
            if (!node.matches?.('div, li, [role="listitem"], [role="row"], [role="button"]')) continue;
            if (node.matches?.('main, [role="main"], [role="navigation"], [role="banner"]')) break;
            if (node.querySelector?.('[role="textbox"], textarea, form')) break;
            const threadLinks = node.querySelectorAll?.('a[href*="/messages/"]') || [];
            if (threadLinks.length === 1) best = node;
            if (threadLinks.length > 2) break;
        }
        return best;
    } catch (e) {
        return null;
    }
};

const scrubBlockedMessengerInboxRows = (root = document) => {
    try {
        if (!isFBMessengerPath(window.location.href)) return 0;
        refreshAccountScopedFilters();
        if (!__fbStrictAccountEnabled) return 0;

        const scanRoot = root?.querySelectorAll ? root : document;
        const links = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.('a[href*="/messages/t/"], a[href*="/messages/e2ee/t/"], a[href*="/messenger/t/"]')) links.push(scanRoot);
        scanRoot.querySelectorAll?.('a[href*="/messages/t/"], a[href*="/messages/e2ee/t/"], a[href*="/messenger/t/"]').forEach(link => {
            if (links.length < 300) links.push(link);
        });

        let hidden = 0;
        const seen = new WeakSet();
        links.forEach(link => {
            try {
                const row = findFBMessengerInboxRow(link);
                if (!row || seen.has(row)) return;
                seen.add(row);
                if (row.closest?.('[role="banner"], [role="navigation"]')) return;
                if (row.querySelector?.('[role="textbox"], textarea, form')) return;

                const signal = collectFBMessengerRowIdentitySignal(row, link);
                const href = String(link.href || link.getAttribute?.('href') || '');
                const explicitlyHiddenMessengerThread = /\/messages\/(?:e2ee\/)?t\/36327(?:,2227039302)?(?:\/|$|[?#])/i.test(href);
                // Messenger is not a content-filtering surface. Match only Haukkis' explicit
                // isolated identities/names here; global feed keywords and post URL bans are irrelevant.
                const isolatedNameMatch = isolatedRegex.some(pattern => testRegexPattern(pattern, signal));
                const blocked = explicitlyHiddenMessengerThread || matchesAnyBlockedFbid(signal) || isolatedNameMatch;
                if (!blocked) {
                    // Virtualized inbox rows are recycled. Release only prior profile-card state.
                    if (row.classList.contains('fb-profile-card-banned')) {
                        clearFBCleanerHideStylesOnly(row);
                        row.classList.remove('fb-profile-card-banned', 'fb-element-banned');
                    }
                    row.classList.add('fb-profile-card-approved');
                    return;
                }

                rememberFBElementDecision(row, 'profile-card', 'banned', 'blocked Messenger inbox identity');
                hideElementHard(row, 'fb-profile-card-banned');
                hidden++;
            } catch (e) {}
        });
        return hidden;
    } catch (e) {
        return 0;
    }
};

const releaseFBMessengerPostScannerState = (root = document) => {
    try {
        if (!isFBMessengerPath(window.location.href)) return 0;
        const scanRoot = root?.querySelectorAll ? root : document;
        const selector = [
            '.fb-post-screening-v47', '.fb-post-pending', '.fb-post-scanning',
            '.fb-post-expanding', '.fb-post-banned', '[role="article"].fb-element-banned',
            '.fb-post-approved', '.fb-feed-unit-approved', '.fb-post-processed',
            '.fb-feed-slot-screening-v51', '.fb-feed-slot-hydrating-v52',
            '.fb-native-post-hydrating-v52', '.fb-feed-slot-banned-v49',
            '[data-fb-v25-scan-complete]', '[data-fb-v46-approved-key]'
        ].join(',');
        const nodes = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.(selector)) nodes.push(scanRoot);
        scanRoot.querySelectorAll?.(selector).forEach(node => { if (nodes.length < 800) nodes.push(node); });

        let released = 0;
        nodes.forEach(node => {
            try {
                if (!node?.classList) return;
                const wasHardHidden = hasFBCleanerHardHideClass(node);
                if (wasHardHidden) clearFBCleanerHideStylesOnly(node);
                const releaseArticleElementBan = node.matches?.('[role="article"].fb-element-banned');
                node.classList.remove(
                    'fb-post-screening-v47', 'fb-post-pending', 'fb-post-scanning',
                    'fb-post-expanding', 'fb-post-banned', 'fb-post-approved',
                    'fb-feed-unit-approved', 'fb-post-processed', 'fb-feed-slot-screening-v51',
                    'fb-feed-slot-hydrating-v52', 'fb-native-post-hydrating-v52',
                    'fb-feed-slot-banned-v49'
                );
                if (releaseArticleElementBan) node.classList.remove('fb-element-banned');
                node.removeAttribute?.('data-fb-v49-collapsed-slot');
                node.removeAttribute?.('data-fb-v47-screen-start');
                node.removeAttribute?.('data-fb-v25-scan-complete');
                node.removeAttribute?.('data-fb-v46-approved-key');
                node.style?.removeProperty('--fb-v47-screen-height');
                node.style?.removeProperty('--fb-v51-screen-height');
                try { __fbPostHydrationState.delete(node); } catch (e) {}
                released++;
            } catch (e) {}
        });
        return released;
    } catch (e) {
        return 0;
    }
};

let __fbMessengerNativeLastMaintenanceV54 = 0;
let __fbMessengerNativeWasActiveV54 = false;
const runFBMessengerNativeMaintenance = (force = false) => {
    try {
        const active = isFBMessengerPath(window.location.href);
        const entered = active && !__fbMessengerNativeWasActiveV54;
        __fbMessengerNativeWasActiveV54 = active;
        document.documentElement?.classList.toggle('fb-messenger-native-v54', active);
        document.documentElement?.classList.toggle('fb-isolated-identity-prehide-v56', isFBStrictElementAccount());
        if (!active) return false;

        // Broad account CSS must stay off here. Hidden inbox people are handled narrowly below.
        document.documentElement?.classList.remove(
            'fb-strict-element-hiding-v37', 'fb-home-feed-unit-softgate-v23',
            'fb-feed-screening-gate-v46', 'fb-specific-url-noglimpse-v26',
            'fb-friends-card-softgate-v2', 'is-search-page',
            'fb-comment-overlay-active-v35', 'fb-native-top-search-handoff-v15'
        );
        document.body?.classList.remove('is-search-page');

        const now = Date.now();
        // One full cleanup on entry is enough. Every feed/post writer is route-guarded below,
        // so doing a document-wide marker query for every Messenger DOM mutation would merely
        // replace the old stutter with a new one.
        if (force || entered) releaseFBMessengerPostScannerState(document);
        if (force || now - __fbMessengerNativeLastMaintenanceV54 >= 500) {
            __fbMessengerNativeLastMaintenanceV54 = now;
            scrubFBIsolatedIdentityCarriersNowV56(document);
            scrubBlockedMessengerInboxRows(document);
        }
        return true;
    } catch (e) {
        return isFBMessengerPath(window.location.href);
    }
};

// ===== LIKES / REACTIONS OVERLAY IDENTITY SCRUBBER v1 =====
// Handles the reaction/likes overlay list rows that contain profile links,
// profile-picture aria-labels, svg labels, image hrefs and "Viesti/Message" buttons.
const scrubBlockedLikesOverlayRows = () => {
    try {
        refreshAccountScopedFilters();

        const pushAttrs = (el, chunks) => {
            if (!el || !el.getAttribute) return;

            [
                'href', 'src', 'alt', 'aria-label', 'title',
                'id', 'aria-describedby',
                'data-hovercard', 'data-hovercard-prefer-more-content-show',
                'data-profileid', 'data-profile-id',
                'data-pageid', 'data-page-id',
                'data-fbid', 'data-userid', 'data-ownerid',
                'data-store', 'data-ft',
                'data-fbcleaner-urlsig'
            ].forEach(attr => {
                try {
                    const value = el.getAttribute(attr);
                    if (value) chunks.push(value);
                } catch (e) {}
            });

            try {
                const xlink = el.getAttribute('xlink:href');
                if (xlink) chunks.push(xlink);
            } catch (e) {}

            try {
                if (el.href) chunks.push(el.href);
                if (el.src) chunks.push(el.src);
            } catch (e) {}
        };

        const collectSignals = (row) => {
            const chunks = [];
            try { chunks.push(row.textContent || row.innerText || ''); } catch (e) {}
            pushAttrs(row, chunks);

            try {
                row.querySelectorAll([
                    'a[href]',
                    'img[src]',
                    'image',
                    'svg[aria-label]',
                    'svg[title]',
                    '[aria-label]',
                    '[aria-describedby]',
                    '[title]',
                    '[id]',
                    '[data-hovercard]',
                    '[data-profileid]',
                    '[data-profile-id]',
                    '[data-pageid]',
                    '[data-page-id]',
                    '[data-fbid]',
                    '[data-userid]',
                    '[data-ownerid]',
                    '[data-store]',
                    '[data-ft]',
                    '[data-fbcleaner-urlsig]'
                ].join(',')).forEach((el) => {
                    try { chunks.push(el.textContent || ''); } catch (e) {}
                    pushAttrs(el, chunks);
                });
            } catch (e) {}

            return chunks.join(' ');
        };

        const isBlockedSignal = (signal) => {
            const raw = String(signal || '');
            const normalized = normalizeFBText(raw);
            return matchesAnyActiveRegex(normalized) || matchesAnyBlockedFbid(raw) || matchesBlockedUrlCandidates(raw);
        };

        // v320: share the v319 opaque exact-profile preferences with the reaction
        // row scanner. Only the link representing THIS row's identity is examined;
        // a mutual friend, mentioned person or unrelated link must not trigger it.
        const isBlockedReactionProfileV320 = (profileLink) => {
            try {
                if (!isFBStrictElementAccount() || !profileLink) return false;
                const href = profileLink.getAttribute('href') || '';
                for (const key of getFBProfileKeysFromUrl(href)) {
                    if (FB_BLOCKED_POST_AUTHOR_FINGERPRINTS_V319.has(getFBPrimaryAuthorFingerprintV319(key))) return true;
                }
            } catch (e) {}
            return false;
        };

        const isLikelyProfileLink = (link) => {
            try {
                if (!link || !link.href) return false;
                const href = String(link.href);
                if (!/facebook\.com\//i.test(href)) return false;
                if (/\/(reactions|ufi|plugins|share|sharer|photo|photos|groups|events|watch|marketplace|messages|notifications)\b/i.test(href)) return false;
                if (/\/profile\.php\?id=\d+/i.test(href)) return true;
                if (/facebook\.com\/[A-Za-z0-9._-]+/i.test(href)) return true;
                return false;
            } catch (e) {
                return false;
            }
        };

        const isLikesOverlayDialog = (dialog) => isFBLikesOverlayDialog(dialog);

        const findLikesOverlayRow = (link, dialog) => {
            try {
                const dynamicRow = link.closest('div[data-visualcompletion="ignore-dynamic"]');
                if (dynamicRow && dynamicRow !== dialog && dynamicRow.querySelector('a[href*="facebook.com/"]')) return dynamicRow;

                let current = link;
                let best = null;

                for (let depth = 0; depth < 16 && current && current !== dialog && current !== document.body && current !== document.documentElement; depth++) {
                    if (current.nodeType === 1 && current.matches && current.matches('div, li, [role="row"], [role="listitem"]')) {
                        const rect = current.getBoundingClientRect();
                        const profileLinks = current.querySelectorAll
                            ? Array.from(current.querySelectorAll('a[href*="facebook.com/"]')).filter(isLikelyProfileLink).length
                            : 0;
                        const text = (current.innerText || current.textContent || '').toLowerCase();
                        const hasMessageButton =
                            text.includes('viesti') ||
                            text.includes('message') ||
                            !!(current.querySelector && current.querySelector('[aria-label="Viesti"], [aria-label="Message"]'));

                        if (rect.width >= 220 && rect.height >= 26 && rect.height <= 230 && profileLinks >= 1) {
                            best = current;
                            if (hasMessageButton || current.matches('div[data-visualcompletion="ignore-dynamic"]')) break;
                        }
                    }
                    current = current.parentElement;
                }

                return best || link.closest('[role="row"], [role="listitem"], li') || link.closest('div') || link;
            } catch (e) {
                return link;
            }
        };

        const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(isLikesOverlayDialog);
        if (!dialogs.length) return;

        let hidden = 0;
        let approved = 0;

        dialogs.forEach((dialog) => {
            const profileLinks = Array.from(dialog.querySelectorAll('a[href*="facebook.com/"]')).filter(isLikelyProfileLink);

            profileLinks.forEach((link) => {
                const row = findLikesOverlayRow(link, dialog);
                if (!row || row.classList.contains('fb-likes-overlay-row-banned') || row.classList.contains('fb-element-banned')) return;

                const signal = collectSignals(row) + ' ' + collectSignals(link);
                // Prefer this row's intrinsic profile identity; still apply existing
                // regex/FBID/URL checks to the remaining bounded row metadata.
                if (isBlockedReactionProfileV320(link) || isBlockedSignal(signal)) {
                    row.classList.remove('fb-likes-overlay-row-approved');
                    hideElementHard(row, 'fb-likes-overlay-row-banned');
                    hidden++;
                } else {
                    row.classList.add('fb-likes-overlay-row-approved');
                    approved++;
                }
            });
        });

        if (hidden > 0) devLog(`Hidden ${hidden} blocked likes/reactions overlay row(s)`);
        if (approved > 0) devLog(`Approved ${approved} likes/reactions overlay row(s)`);
    } catch (e) {
        console.log('Error scrubbing likes/reactions overlay rows: ' + e.message);
    }
};

// v43: coalesced likes/reactions observer. Any dialog mutation may wake this cheap
// classifier, but the softgate and expensive row scrubber run only for verified likes dialogs.
let __fbLikesOverlayScanQueued = false;
const scheduleFBLikesOverlayScan = () => {
    try {
        if (isFBMessengerPath(window.location.href)) return;
        if (__fbLikesOverlayScanQueued) return;
        __fbLikesOverlayScanQueued = true;
        addTimeout(() => {
            __fbLikesOverlayScanQueued = false;
            try {
                if (!markFBLikesOverlayDialogs()) return;
                if (isFBCosmeticElementHidingAllowed()) activateFBLikesOverlaySoftGate();
                scrubBlockedLikesOverlayRows();
                addTimeout(() => {
                    try {
                        if (isFBMessengerPath(window.location.href)) return;
                        if (markFBLikesOverlayDialogs()) scrubBlockedLikesOverlayRows();
                    } catch (e) {}
                }, 280);
            } catch (e) {}
        }, 90);
    } catch (e) {}
};

const likesOverlayFastObserver = trackObserver(new MutationObserver((mutations) => {
    try {
        if (isFBMessengerPath(window.location.href)) return;
        for (let m = 0; m < mutations.length; m++) {
            const added = mutations[m].addedNodes;
            for (let i = 0; added && i < added.length; i++) {
                const node = added[i];
                if (!node || node.nodeType !== 1) continue;
                if (
                    node.matches?.('[role="dialog"], div[data-visualcompletion="ignore-dynamic"]') ||
                    node.closest?.('[role="dialog"]') ||
                    node.querySelector?.('[role="dialog"], [role="dialog"] div[data-visualcompletion="ignore-dynamic"]')
                ) {
                    scheduleFBLikesOverlayScan();
                    return;
                }
            }
        }
    } catch (e) {}
}));

try {
    likesOverlayFastObserver.observe(document.documentElement || document.body, { childList: true, subtree: true });
} catch (e) {}

// ===== v42: native interaction light-lane + video play overlay smoother =====
// Goal: keep Facebook's own animated/native surfaces responsive (reactions, likes,
// notifications, messages, media dialogs) without removing any existing blockers/lists.
// Heavy feed/search/profile crawlers still run normally when those overlays are closed.
const FB_NATIVE_LIGHTLANE = {
    lastLightMaintenance: 0,
    lastNavMaintenance: 0,
    lastLikesScrub: 0,
    lastVideoSync: 0,
    videoCssInjected: false
};

const fbNow = () => {
    try { return (performance && performance.now) ? performance.now() : Date.now(); }
    catch (e) { return Date.now(); }
};

const injectFBVideoOverlaySmoothCSS = () => {
    try {
        if (FB_NATIVE_LIGHTLANE.videoCssInjected && document.getElementById('fb-video-overlay-smooth-style-v42')) return;
        let style = document.getElementById('fb-video-overlay-smooth-style-v42');
        if (!style) {
            style = document.createElement('style');
            style.id = 'fb-video-overlay-smooth-style-v42';
        }

        style.textContent = `
            /* v42: Facebook can leave the 72px play sprite mounted after playback starts.
               Hide only nodes JS marks while their nearby <video> is actively playing. */
            .fb-video-play-overlay-hidden-v42,
            .fb-video-play-overlay-hidden-v42 *,
            [role="dialog"] .fb-video-play-overlay-hidden-v42,
            [role="dialog"] .fb-video-play-overlay-hidden-v42 *,
            [role="article"] .fb-video-play-overlay-hidden-v42,
            [role="article"] .fb-video-play-overlay-hidden-v42 *,
            [data-pagelet^="FeedUnit_"] .fb-video-play-overlay-hidden-v42,
            [data-pagelet^="FeedUnit_"] .fb-video-play-overlay-hidden-v42 *,
            [data-pagelet^="TimelineFeedUnit_"] .fb-video-play-overlay-hidden-v42,
            [data-pagelet^="TimelineFeedUnit_"] .fb-video-play-overlay-hidden-v42 * {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                content-visibility: hidden !important;
                transition: none !important;
                animation: none !important;
            }
        `;

        if (!style.isConnected) (document.head || document.documentElement).appendChild(style);
        FB_NATIVE_LIGHTLANE.videoCssInjected = true;
    } catch (e) {}
};

const isFBVideoActuallyPlaying = (video) => {
    try {
        return !!(video && !video.paused && !video.ended && video.readyState >= 2);
    } catch (e) {
        return false;
    }
};

const getFBVideoSurface = (video) => {
    try {
        if (!video || !video.closest) return null;
        return video.closest('[role="dialog"], [role="article"], div[data-pagelet^="FeedUnit_"], div[data-pagelet^="TimelineFeedUnit_"], [data-pagelet="MediaViewerPhoto"], [data-pagelet="TahoeRightRail"]') || video.parentElement;
    } catch (e) {
        return null;
    }
};

const syncFBVideoPlayOverlay = (root = document, force = false) => {
    try {
        const now = fbNow();
        if (!force && (now - FB_NATIVE_LIGHTLANE.lastVideoSync) < 160) return;
        FB_NATIVE_LIGHTLANE.lastVideoSync = now;
        injectFBVideoOverlaySmoothCSS();

        const scanRoot = (root && root.querySelectorAll) ? root : document;
        const videos = [];
        if (scanRoot.nodeType === 1 && scanRoot.matches?.('video')) videos.push(scanRoot);
        scanRoot.querySelectorAll?.('video').forEach(video => videos.push(video));
        if (!videos.length) return;

        videos.slice(0, 8).forEach(video => {
            try {
                const surface = getFBVideoSurface(video);
                if (!surface || !surface.querySelectorAll) return;
                const playing = isFBVideoActuallyPlaying(video);
                const buttons = surface.querySelectorAll([
                    '[role="button"][aria-label="Toista video"]',
                    '[role="button"][aria-label="Play video"]',
                    '[role="button"][aria-label*="Toista video" i]',
                    '[role="button"][aria-label*="Play video" i]'
                ].join(','));

                buttons.forEach(button => {
                    try {
                        const wrapper = (button.parentElement && button.parentElement.tagName === 'I') ? button.parentElement : button;
                        if (playing) {
                            button.classList.add('fb-video-play-overlay-hidden-v42');
                            wrapper.classList.add('fb-video-play-overlay-hidden-v42');
                        } else {
                            button.classList.remove('fb-video-play-overlay-hidden-v42');
                            wrapper.classList.remove('fb-video-play-overlay-hidden-v42');
                        }
                    } catch (e) {}
                });
            } catch (e) {}
        });
    } catch (e) {}
};

const isFBLikesOrReactionDialog = (dialog) => isFBLikesOverlayDialog(dialog);

const isFBMessengerDialog = (dialog) => {
    try {
        if (!dialog || !dialog.querySelector) return false;
        const aria = String(dialog.getAttribute?.('aria-label') || '');
        const text = String(dialog.textContent || '').slice(0, 2000);
        const combo = `${aria} ${text}`.toLowerCase();
        return combo.includes('messenger') || combo.includes('keskustelu') || combo.includes('chat') ||
               combo.includes('viesti') || combo.includes('message') ||
               !!dialog.querySelector('[aria-label="Messenger"], [aria-label*="Messenger" i], [aria-label="Viesti"], [aria-label="Message"], [role="textbox"]');
    } catch (e) {
        return false;
    }
};

const isFBMediaDialog = (dialog) => {
    try {
        if (!dialog || !dialog.querySelector) return false;
        return !!dialog.querySelector('video, [role="button"][aria-label="Toista video"], [role="button"][aria-label="Play video"], [data-pagelet="MediaViewerPhoto"], [data-pagelet="TahoeRightRail"]');
    } catch (e) {
        return false;
    }
};

const isFBNativeInteractionDialog = (dialog) => {
    try {
        if (!dialog || !dialog.isConnected) return false;
        if (isNotificationPanelElement(dialog)) return true;
        if (isFBActiveCommentOverlay(dialog)) return true;
        if (isFBLikesOrReactionDialog(dialog)) return true;
        if (isFBMessengerDialog(dialog)) return true;
        if (isFBMediaDialog(dialog)) return true;

        const rect = dialog.getBoundingClientRect ? dialog.getBoundingClientRect() : null;
        if (rect && rect.width >= 260 && rect.height >= 140) {
            const text = String(dialog.textContent || '').slice(0, 1600).toLowerCase();
            if (text.includes('notifications') || text.includes('ilmoitukset') || text.includes('share') || text.includes('jaa')) return true;
        }
    } catch (e) {}
    return false;
};

const isFBNativeInteractiveSurfaceOpen = () => {
    try {
        if (isFBStoriesNativeSurface(window.location.href)) return true;
        if (document.documentElement?.classList.contains('fb-comment-overlay-active-v35')) return true;

        const activeElement = document.activeElement;
        const activeSurface = activeElement?.closest?.('[role="menu"], [role="listbox"], [role="tooltip"], [role="dialog"]');
        if (activeSurface && activeSurface.getAttribute?.('aria-hidden') !== 'true' && !activeSurface.hidden) return true;

        // A newly created dialog must enter the native light lane before its text/labels finish
        // hydrating. Waiting to classify it as comments/notifications/likes creates the race that
        // lets feed scanners touch the half-built overlay.
        // One combined selector walk replaces the old menu probe plus separate dialog walk.
        const surfaces = document.querySelectorAll('[role="menu"], [role="listbox"], [role="tooltip"], [role="dialog"]');
        for (let i = 0; i < surfaces.length && i < 12; i++) {
            const surface = surfaces[i];
            if (!surface || !surface.isConnected || surface.getAttribute?.('aria-hidden') === 'true') continue;
            if (surface.hidden) continue;
            if (surface.getAttribute?.('role') !== 'dialog') return true;
            const rects = surface.getClientRects ? surface.getClientRects() : null;
            if (!rects || rects.length > 0) return true;
        }
    } catch (e) {}
    return false;
};

const updateFBNativeInteractiveClass = () => {
    try {
        const active = isFBNativeInteractiveSurfaceOpen();
        if (document.documentElement) document.documentElement.classList.toggle('fb-native-interaction-lightlane-v42', active);
        return active;
    } catch (e) {
        return false;
    }
};

// v332: mutation-local background screening while an actual native dialog is open.
// A photo/permalink route is not the background feed's policy context: defer those
// cards behind the CSS paint gate and let the normal scanner resume on return.
let __fbModalBackgroundWasActiveV332 = false;
const syncFBModalBackgroundLaneV332 = (mutations = []) => {
    try {
        syncFBModalMediaRouteV332();
        if (document.hidden || isFBMessengerPath() || isFBStoriesNativeSurface()) return false;
        const modal = isFBMediaViewerPathV332() || !!document.querySelector(FB_MODAL_OPEN_ROOT_V332);
        const wasActive = __fbModalBackgroundWasActiveV332;
        __fbModalBackgroundWasActiveV332 = modal;
        if (!modal) {
            if (wasActive) {
                updateFBCommentOverlayClass();
                updateFBHomeFeedGateClass();
                // The normal scheduler can be in its 12-second cooldown. Do a single
                // viewport-local catch-up on return instead of waiting for that timer.
                if (!isFBNoPostScanUrl() && !isFBCommentUrl() && !isFBSearchPagePath()) {
                    const generation = getFBSpaGeneration();
                    addTimeout(() => {
                        if (!isFBSpaGenerationCurrent(generation) || document.hidden ||
                            isFBMediaViewerPathV332() || document.querySelector(FB_MODAL_OPEN_ROOT_V332)) return;
                        scanFBCanonicalPostsInRootV65(document, 24, false);
                        queueFBViewportUndecidedRescueV85();
                    }, 0);
                }
            }
            return false;
        }
        if (isFBMediaViewerPathV332() || isFBNoPostScanUrl() || isFBCommentUrl() ||
            isFBSearchPagePath() || isFBTrustedProfileTimelineSurface()) return true;
        // Do not scan on standalone post/permalink URLs: home/normal timeline policy
        // must never be applied to a different route merely because the feed survived.
        if (isPostLikeContentUrl()) return true;
        const posts = new Set();
        for (const mutation of mutations) {
            if (posts.size >= 24) break;
            const target = mutation.target?.nodeType === 1 ? mutation.target : mutation.target?.parentElement;
            if (target?.closest(FB_MODAL_NATIVE_ROOT_V332)) continue;
            if (target?.closest(FB_MODAL_FEED_UNIT_V332)) collectFBCanonicalPostsV65(target, posts, 24);
            for (const node of mutation.addedNodes || []) {
                if (posts.size >= 24) break;
                if (node?.nodeType !== 1 || node.closest(FB_MODAL_NATIVE_ROOT_V332)) continue;
                if (node.matches(FB_MODAL_FEED_UNIT_V332) || node.closest(FB_MODAL_FEED_UNIT_V332) ||
                    node.querySelector(FB_MODAL_FEED_UNIT_V332)) collectFBCanonicalPostsV65(node, posts, 24);
            }
        }
        posts.forEach(post => {
            if (post.matches?.(FB_MODAL_BACKGROUND_UNIT_V332) && isFBPostScannerSafeCandidateV65(post))
                screenFBCanonicalPostNowV65(post, false);
        });
        return true;
    } catch (e) { return false; }
};

const runFBNativeInteractiveLightLane = (force = false) => {
    try {
        if (runFBStoriesNativeMaintenance()) return true;
        syncFBModalBackgroundLaneV332();
        if (!updateFBNativeInteractiveClass()) return false;

        const now = fbNow();
        if (force || (now - FB_NATIVE_LIGHTLANE.lastLightMaintenance) >= 550) {
            FB_NATIVE_LIGHTLANE.lastLightMaintenance = now;
            try { if (typeof refreshFBNativeTopSearchHandoff === 'function') refreshFBNativeTopSearchHandoff(); } catch (e) {}
            try { protectNotificationSurfaces(document); } catch (e) {}
        }

        if (force || (now - FB_NATIVE_LIGHTLANE.lastNavMaintenance) >= 1200) {
            FB_NATIVE_LIGHTLANE.lastNavMaintenance = now;
            try { hideCriticalNavOnly(); } catch (e) {}
        }

        syncFBVideoPlayOverlay(document, force);

        // Likes/reactions filtering remains alive, but only after the dialog passes the
        // authoritative classifier. Ordinary notifications/comments never receive the gate.
        if ((force || (now - FB_NATIVE_LIGHTLANE.lastLikesScrub) >= 650) && markFBLikesOverlayDialogs()) {
            FB_NATIVE_LIGHTLANE.lastLikesScrub = now;
            try {
                if (isFBCosmeticElementHidingAllowed()) activateFBLikesOverlaySoftGate();
                scrubBlockedLikesOverlayRows();
            } catch (e) {}
        }
        return true;
    } catch (e) {
        return false;
    }
};

try {
    injectFBVideoOverlaySmoothCSS();
    onWindowEvent(document, 'play', (event) => syncFBVideoPlayOverlay(event.target || document, true), true);
    onWindowEvent(document, 'pause', (event) => syncFBVideoPlayOverlay(event.target || document, true), true);
    onWindowEvent(document, 'ended', (event) => syncFBVideoPlayOverlay(event.target || document, true), true);
} catch (e) {}

// ===== TOP FEED SETTLING AUDITOR v45 (retained compatibility fallback; v46 does not schedule it) =====
// Audits only still-unapproved top units. Once a post receives the final approved decision,
// it is never re-evaluated; this avoids repeated scans and menu/input stutter.
const auditTopFeedPostsForLateBlockedSignals = () => {
    try {
        if (isFBMessengerPath(window.location.href)) return;
        if (isFBTrustedProfileTimelineSurface()) {
            releaseFBTrustedTimelinePosts(document);
            return;
        }
        if (isFBSearchPagePath()) return;
        refreshAccountScopedFilters();

        const selectors = [
            'div[data-pagelet^="FeedUnit_"]',
            'div[data-pagelet^="TimelineFeedUnit_"]',
            '[role="feed"] [role="article"]',
            '[role="article"]'
        ];

        const seen = new Set();
        const posts = [];
        selectors.forEach(selector => {
            try {
                document.querySelectorAll(selector).forEach(el => {
                    const canonicalPost = getFBFeedUnitWrapper(el) || el;
                    if (!canonicalPost || seen.has(canonicalPost)) return;
                    seen.add(canonicalPost);
                    posts.push(canonicalPost);
                });
            } catch (e) {}
        });

        let hidden = 0;
        posts.slice(0, 8).forEach(post => {
            if (!post || post.classList.contains('fb-post-banned') || post.classList.contains('fb-element-banned')) return;
            if (post.getAttribute('data-fb-v25-scan-complete') === '1' && post.classList.contains('fb-post-approved')) return;
            if (isSafeElement(post) || isProfileHeaderProtectedArea(post)) return;
            applyFBPostScreeningClassV60(post);

            const text = collectLightAndOpenShadowTextScoped(
                post,
                post.textContent || post.innerText || '',
                {
                    maxHostSearchNodes: 140,
                    maxShadowHosts: 8,
                    maxTextNodes: 80,
                    maxShadowNodes: 50,
                    maxChars: 9000,
                    maxDepth: 1,
                    includeAttributes: true
                }
            );

            const attrSignals = Array.from(post.querySelectorAll ? post.querySelectorAll('a[href], img[src], img[alt], [aria-label], [title], [data-hovercard], [data-profileid], [data-pageid], [data-fbid], [data-store], [data-fbcleaner-urlsig]') : [])
                .slice(0, 120)
                .map(el => [
                    el.href || '',
                    el.src || '',
                    el.getAttribute('href') || '',
                    el.getAttribute('src') || '',
                    el.getAttribute('alt') || '',
                    el.getAttribute('aria-label') || '',
                    el.getAttribute('title') || '',
                    el.getAttribute('data-hovercard') || '',
                    el.getAttribute('data-profileid') || '',
                    el.getAttribute('data-pageid') || '',
                    el.getAttribute('data-fbid') || '',
                    el.getAttribute('data-store') || '',
                    el.getAttribute('data-fbcleaner-urlsig') || ''
                ].join(' '))
                .join(' ');

            const signal = normalizeFBText(text + ' ' + attrSignals);
            const blocked = postHasAIInfoTag(post) || hasRestrictedFeedCTAOrReels(post) || matchesAnyActiveRegex(signal) || matchesAnyBlockedFbid(signal) || matchesBlockedUrlCandidates(signal);

            if (blocked) {
                banPostAfterScan(post, postHasAIInfoTag(post) ? 'Facebook AI-info disclosure tag settling audit' : 'late hydrated blocked signal');
                hidden++;
            } else {
                approvePostAfterScan(post);
            }
        });

        if (hidden > 0) devLog(`Late-audited and hidden ${hidden} hydrated top feed post(s)`);
    } catch (e) {
        console.log('Error auditing top feed posts: ' + e.message);
    }
};

const scrubBlockedProfileHeaderBits = () => {
    try {
        if (isFBTrustedProfileRoute(window.location.href)) return;
        refreshAccountScopedFilters();
        const selectors = [
            '[data-pagelet="ProfileHeader"]',
            '[data-pagelet="PageHeader"]',
            'div.x78zum5.xdt5ytf.x12upk82.xod5an3'
        ];

        let hiddenCount = 0;
        document.querySelectorAll(selectors.join(',')).forEach(header => {
            if (!header || header.classList.contains('fb-profile-header-banned')) return;
            const signal = [
                collectScopedText(header, 80),
                Array.from(header.querySelectorAll ? header.querySelectorAll('a[href], [aria-label], [title], [data-hovercard], [data-profileid], [data-pageid], [data-fbid], [data-store]') : []).slice(0, 80).map(el => [
                    el.href || '',
                    el.getAttribute('href') || '',
                    el.getAttribute('aria-label') || '',
                    el.getAttribute('title') || '',
                    el.getAttribute('data-hovercard') || '',
                    el.getAttribute('data-profileid') || '',
                    el.getAttribute('data-pageid') || '',
                    el.getAttribute('data-fbid') || '',
                    el.getAttribute('data-store') || ''
                ].join(' ')).join(' ')
            ].join(' ');

            const isSafeCurrentProfileRoute = isSafeWhitelistedPath(window.location.pathname, window.location.href);
            const hasBlockedIdentity = matchesAnyBlockedFbid(signal) || matchesDirectFacebookBlockedUrlForRedirect(signal);
            const hasBlockedTerms = matchesAnyActiveRegex(signal);

            if (hasBlockedIdentity || hasBlockedTerms) {
                // Header scrubber is allowed to redirect only on non-whitelisted actual
                // profile/page routes. Safe/self/family profiles must not get thrown home
                // just because the header/title/meta contains a broad global regex term.
                if (isLikelyProfileOrPageRoute(window.location.href) && !isSafeCurrentProfileRoute) {
                    if (hasBlockedIdentity) {
                        triggerRedirect('blocked profile/page header identity');
                        return;
                    }
                    if (hasBlockedTerms) {
                        triggerRedirect('blocked profile/page header terms');
                        return;
                    }
                } else if (!isSafeCurrentProfileRoute) {
                    // If it is merely a card/header fragment elsewhere, hide only that fragment.
                    hideElementHard(header, 'fb-profile-header-banned');
                    hiddenCount++;
                }
            }
        });

        if (hiddenCount > 0) devLog(`Hidden ${hiddenCount} blocked profile/page header fragments`);
    } catch (e) {
        console.log('Error scrubbing profile header bits: ' + e.message);
    }
};

// ===== PERFORMANCE ROUTER / CADENCE CONTROLS v17 =====
// Keep the safety scanners alive, but stop the heaviest page-specific passes from
// re-querying half of Facebook every 250ms on accounts/pages that do not need them.

const FB_PERSONAL_PROFILE_URLS = [
    'https://www.facebook.com/Haukkis/friends',
    'https://www.facebook.com/Haukkis/friends_all',
    'https://www.facebook.com/Haukkis/friends_with_upcoming_birthdays'
];

const __fbPerf = {
    routeKey: '',
    last: Object.create(null),
    lastPrehideRouteKey: ''
};

const shouldRunCadenced = (key, ms, force = false) => {
    try {
        const now = (performance && performance.now) ? performance.now() : Date.now();
        const routeKey = getFBRouteKey();
        const scopedKey = `${key}::${routeKey}`;
        const last = __fbPerf.last[scopedKey] || 0;
        if (force || !last || (now - last) >= ms) {
            __fbPerf.last[scopedKey] = now;
            return true;
        }
    } catch (e) {
        return true;
    }
    return false;
};

const isCurrentPersonalProfileSurface = () => {
    try { return isSupportedFacebookPage(window.location.href, FB_PERSONAL_PROFILE_URLS); }
    catch (e) { return false; }
};

const refreshSpecificUrlPrehide = (force = false) => {
    try {
        const routeKey = getFBRouteKey();
        if (!force && __fbPerf.lastPrehideRouteKey === routeKey) return;
        __fbPerf.lastPrehideRouteKey = routeKey;
        injectSpecificUrlPrehideCSS();
    } catch (e) {}
};

const runSpecificSurfaceFilters = (force = false) => {
    try {
        refreshSpecificUrlPrehide(force);

        const specificUrlSurface = isCurrentSpecificUrlSurface();
        const specificProfileSurface = isCurrentSpecificProfileSurface();
        const personalProfileSurface = isCurrentPersonalProfileSurface();
        if (!specificUrlSurface && !specificProfileSurface && !personalProfileSurface) return;

        // v70: a tiny semantic Page-module fallback catches headings/footers that hydrated
        // after the original inserted subtree or appeared via attribute/text-only updates.
        // No legacy cosmetic packs, post sweeps, or broad class-based removal here.
        if (!force) {
            if (specificUrlSurface && shouldRunCadenced('specificPageChromeV70', 2500, false)) {
                scrubFBSpecificPageRecommendationModulesV67(document);
                scrubFBSpecificPageDeadLeftRailV67(document);
            }
            return;
        }

        if (specificUrlSurface) {
            deleteSelectorsForSpecificUrl();
            scrubSpecificUrlNonFeedModules(document);
        }
        if (specificProfileSurface) deleteSelectorsForSpecificProfile();
        if (personalProfileSurface) deleteSelectorsForPersonalProfile();
    } catch (e) {
        console.log('Error running optimized specific surface filters: ' + e.message);
    }
};

const runGeneralHeavyFilters = (force = false) => {
    try {
        if (runFBNativeInteractiveLightLane()) return;
        if (updateFBCommentOverlayClass()) {
            hideCriticalNavOnly();
            return;
        }
        if (isFBNoPostScanUrl(window.location.href)) return;

        const trustedTimeline = isFBTrustedProfileTimelineSurface();
        if (trustedTimeline) {
            updateFBHomeFeedGateClass();
            releaseFBTrustedTimelinePosts(document);
        } else {
            // v65 safety-net only. New posts are decided mutation-locally; this bounded pass catches
            // anything that existed before the observer attached or survived an unusual React swap.
            if (shouldRunCadenced('corePostSafetyV65', 12000, force)) {
                updateFBHomeFeedGateClass();
                scanFBCanonicalPostsInRootV65(document, 24, false);
            }

            // Non-feed identity/header policy remains as before.
            if (shouldRunCadenced('identityCarrierFallback', 10000, force)) {
                deleteBlockedElements();
                scrubBlockedProfileHeaderBits();
            }
        }

        // Haukkis/supported-surface cosmetics stay separate, but post filtering is no longer
        // duplicated here; the v65 canonical scanner already owns words/CTA/recommendations.
        if (isFBCosmeticElementHidingAllowed() && !isCurrentSpecificUrlSurface() && shouldRunCadenced('accountCosmetics', 8000, force)) {
            // v66: protected Page timelines use semantic Page cleanup only; skip the legacy
            // generic cosmetic selector pack on those React surfaces.
            scrubBlockedFriendAndContactCards();
            if (markFBLikesOverlayDialogs()) scrubBlockedLikesOverlayRows();
            deletePeopleYouMayKnow();
            deleteElement();
        }
    } catch (e) {
        console.log('Error running optimized heavy filters: ' + e.message);
    }
};

// Low-frequency non-feed compatibility maintenance

// v62: React-safe banned-node maintenance.
// Never physically remove Facebook-owned feed/page nodes behind React's back: doing so can
// make Facebook remount the virtualized surface and lose the user's scroll position. All
// terminal bans stay strict no-glimpse hides; this pass only reasserts that hidden state.
const markAndPruneBannedNodes = () => {
    try {
        const selectors = [
            '[role="feed"] .fb-post-banned',
            '[role="feed"] .fb-search-banned',
            '[role="feed"] .fb-profile-card-banned',
            '[role="main"] .fb-post-banned',
            '[role="main"] .fb-search-banned',
            '[role="main"] .fb-profile-card-banned',
            '[role="main"] .fb-specific-url-nonfeed-hidden-v26'
        ].join(',');

        const nodes = Array.from(document.querySelectorAll(selectors)).slice(0, 80);
        let stabilized = 0;
        nodes.forEach(node => {
            try {
                if (!node || !node.isConnected || !node.style) return;
                if (isNotificationPanelElement(node)) return;
                if (node.closest('header, nav, [role="banner"], [role="navigation"], [role="dialog"], [role="menu"]')) return;

                // Old builds marked nodes for delayed physical pruning. Clear that stale marker.
                // Terminal hide functions already make these nodes no-glimpse; do not rewrite
                // twenty inline style properties every maintenance tick and force extra style work.
                node.removeAttribute('data-fbcleaner-prune-at-v27');
                if (node.getAttribute('data-fb-react-safe-hidden-v63') === '1') return;
                node.setAttribute('data-fb-react-safe-hidden-v63', '1');

                if (node.style.getPropertyValue('display') !== 'none') {
                    node.style.setProperty('display', 'none', 'important');
                }
                node.style.setProperty('visibility', 'hidden', 'important');
                node.style.setProperty('opacity', '0', 'important');
                node.style.setProperty('pointer-events', 'none', 'important');
                stabilized++;
            } catch (e) {}
        });

        if (stabilized > 0) devLog(`Kept ${stabilized} banned FB nodes mounted as React-safe no-glimpse hides`);
    } catch (e) {}
};

const pauseFarOffscreenMedia = () => {
    try {
        const media = Array.from(document.querySelectorAll('video, audio')).slice(0, 80);
        media.forEach(el => {
            try {
                if (!el || el.paused) return;
                const rect = el.getBoundingClientRect();
                const farAway = rect.bottom < -900 || rect.top > (window.innerHeight + 900);
                if (farAway) el.pause();
            } catch (e) {}
        });
    } catch (e) {}
};

const runFBRamSaver = (force = false) => {
    // v65: intentionally retired. Browsers/Facebook already virtualize the feed; repeatedly
    // walking React-owned hidden nodes for "RAM saving" costs more stability than it saves.
};

// v53: heavy selector packs run only when the browser offers an idle slice. Mutation-local
// gating and the visible-feed fast lane still make the immediate safety decision; this pass is
// the slower compatibility/audit layer and no longer sits between input and the next paint.
let __fbHeavyFilterPassPendingV53 = false;
let __fbHeavyFilterPassGenerationV53 = 0;
const scheduleFBHeavyFilterPassV53 = () => {
    try {
        if (runFBMessengerNativeMaintenance()) return;
        const expectedGeneration = getFBSpaGeneration();
        if ((__fbHeavyFilterPassPendingV53 && __fbHeavyFilterPassGenerationV53 === expectedGeneration) || __fbCleanupRan) return;
        __fbHeavyFilterPassPendingV53 = true;
        __fbHeavyFilterPassGenerationV53 = expectedGeneration;
        addIdleCallback(() => {
            if (__fbHeavyFilterPassGenerationV53 === expectedGeneration) {
                __fbHeavyFilterPassPendingV53 = false;
                __fbHeavyFilterPassGenerationV53 = 0;
            }
            if (!isFBSpaGenerationCurrent(expectedGeneration)) return;
            if (__fbCleanupRan) return;
            if (runFBMessengerNativeMaintenance()) return;
            if (isFBUserInteractionHotV53()) {
                scheduleFBInteractionSettledPassV53();
                return;
            }
            runGeneralHeavyFilters(false);
            runSpecificSurfaceFilters(false);
            runFBRamSaver(false);
        }, { timeout: 2500 });
    } catch (e) {
        __fbHeavyFilterPassPendingV53 = false;
    }
};

const runAllFilters = () => {
    try {
        refreshFBSpecificSurfaceHydrationObserverV58();
        if (runFBMessengerNativeMaintenance()) return;
        releaseFBEmbeddedChatPostScannerStateV56(document);
        if (isFBUserInteractionHotV53()) {
            scheduleFBInteractionSettledPassV53();
            return;
        }
        updateFBProfileScreening(false);
        updateFBSearchPageClass();
        updateFBHomeFeedGateClass();
        scrubFBDadProfilePYMKV327(document);
        updateFBCommentImmunityClasses();
        if (isFBNoPostScanUrl(window.location.href)) {
            protectNotificationSurfaces(document);
            protectFBCommentSurfaces(document);
            hideCriticalNavOnly();
            return;
        }
        if (runFBStoriesNativeMaintenance()) return;
        if (runFBNativeInteractiveLightLane()) return;
        const commentOverlayActive = updateFBCommentOverlayClass();
        if (typeof refreshFBNativeTopSearchHandoff === 'function') refreshFBNativeTopSearchHandoff();
        updateSpecificUrlNoGlimpseClass();
        normalizeFBReelsLinks(document);
        protectFBReelsCurrentLocation();
        refreshAccountScopedFilters();
        updateFBFriendsSoftGate();
        refreshFBFriendsIdentityAttributeObserverV61();
        if (commentOverlayActive) {
            hideCriticalNavOnly();
            return;
        }
        protectFBCommentSurfaces(document);
        checkVanityProfileFBID();
        handleRedirects();
        approveCurrentApprovedBrowseSurface();
        cleanUrl();

        // Fast critical pass: small/important stuff still runs every tick.
        hideCriticalElements();
        processSearchResults();

        // Heavy passes remain active, but are coalesced behind the browser's next idle slice.
        scheduleFBHeavyFilterPassV53();
    } catch (e) {
        console.log('Error running all filters: ' + e.message);
    }
};

// v50: startup is consolidated below; the old duplicate immediateInit pass was removed.

// Ensure DOM is ready before initializing
const ensureDOMReady = () => {
    const installLiveHooks = () => {
        observeDOMChanges();
        syncFBContactRailNoGlimpseV87();
        syncFBInitialNativeSkeletonsV83();
        installFBFeedVisualDiagnosticsV84();
        startFBViewportStartupRescueV85();
        observeForRestrictedPhrases();
        installFBReelsLinkPatch();
        interceptNavigation();
        hookHistoryAPI();
    };

    if (document.readyState === 'loading') {
        onWindowEvent(window, 'DOMContentLoaded', installLiveHooks, false);
    } else {
        installLiveHooks();
    }
};

// [SPA-RUNTIME] v59.2 canonical route-aware initialization.
const initializeFacebookCleaner = () => {
    devLog('Initializing BraveFox Facebook policy engine v58');
    refreshFBSpecificSurfaceHydrationObserverV58();
    installFBUserInteractionQuietLaneV53();
    installFBStableShowMoreClickV312();
    updateFBProfileScreening(true);
    updateFBSearchPageClass();
    updateFBHomeFeedGateClass();
    scrubFBDadProfilePYMKV327(document);
    updateFBCommentImmunityClasses();
    updateFBFriendsSoftGate();
    refreshAccountScopedFilters();
    syncFBContactRailNoGlimpseV87();
    installFBEmbeddedChatAndIdentityCSSV56();
    releaseFBEmbeddedChatPostScannerStateV56(document);
    learnFBTrustedProfilesFromFriendsSurface(document);
    refreshFBFriendsIdentityAttributeObserverV61();
    if (__fbStrictAccountEnabled && isFBOwnProfileOverviewV72()) {
        scrubBlockedFriendAndContactCards(document);
    }

    if (typeof installFBNativeTopSearchHandoff === 'function') installFBNativeTopSearchHandoff();
    installFBReelsLinkPatch();
    protectFBReelsCurrentLocation();
    ensureDOMReady();

    if (runFBMessengerNativeMaintenance(true)) return;
    if (runFBStoriesNativeMaintenance() || runFBNativeInteractiveLightLane()) return;
    protectNotificationSurfaces(document);
    if (updateFBCommentOverlayClass()) {
        hideCriticalNavOnly();
        return;
    }
    protectFBCommentSurfaces(document);
    if (isFBNoPostScanUrl(window.location.href)) {
        hideCriticalNavOnly();
        return;
    }

    checkVanityProfileFBID();
    handleRedirects();
    approveCurrentApprovedBrowseSurface();
    cleanUrl();
    hideCriticalElements();
    processSearchResults();

    scrubFBBlockedStandaloneProfileAuthorsV325(document, 80);
    if (isFBTrustedProfileTimelineSurface()) releaseFBTrustedTimelinePosts(document);
    else scanFBCanonicalPostsInRootV65(document, 48, false);

    runGeneralHeavyFilters(true);
    runSpecificSurfaceFilters(true);
    runFBRamSaver(true);

    onWindowEvent(window, 'pageshow', event => {
        if (event.persisted) {
            beginFBFeedResumeRecoveryV60();
        }
    }, false);
};

initializeFacebookCleaner();

// Attach event listeners for changes (tracked for cleanup)
onWindowEvent(window, 'DOMContentLoaded', () => scheduleRunAllFilters(), false);
onWindowEvent(window, 'load', () => scheduleRunAllFilters(), false);

// Main interval scheduler
function scheduleMainInterval() {
    addInterval(() => {
        if (!document.hidden) {
            if (handleFBSPARouteTransition('interval')) return;
            if (runFBMessengerNativeMaintenance()) {
                // Full-page Messenger: native UI plus narrow hidden-inbox-row cleanup only.
            } else if (runFBStoriesNativeMaintenance()) {
                // Native Stories overlay: cheap maintenance only.
            } else if (isFBUserInteractionHotV53()) {
                // Do not interrupt an active scroll/click/key stream with a document sweep.
                scheduleFBInteractionSettledPassV53();
            } else if (runFBNativeInteractiveLightLane()) {
                // Native menus/dialogs/video overlays: cheap maintenance only.
            } else if (updateFBCommentOverlayClass()) {
                hideCriticalNavOnly();
            } else if (isFBNativeTransientMenuOpen()) {
                runFBNativeTransientMenuMaintenance();
            } else {
                runAllFilters();
            }
        }
    }, 7000);
}

// Start intervals now (foreground), pause/resume on visibility changes
startIntervals(scheduleMainInterval);
onWindowEvent(document, 'visibilitychange', () => {
    if (!document.hidden) {
        try { syncFBContactRailNoGlimpseV87(); } catch (e) {}
    }
    if (document.hidden) {
        stopIntervals();
        __fbFeedResumeRecoveryActiveV60 = false;
        __fbFeedResumeRecoveryStartedAtV60 = 0;
        __fbFeedResumeLastMutationAtV60 = 0;
        if (__fbFeedResumeRecoveryTimerV60) {
            clearTimeout(__fbFeedResumeRecoveryTimerV60);
            __fbTimers.timeouts.delete(__fbFeedResumeRecoveryTimerV60);
            __fbFeedResumeRecoveryTimerV60 = 0;
        }

        // Facebook freely dehydrates/recycles FeedUnits in background tabs. The screening gate
        // has no visual job while hidden; foreground recovery reclaims the new canonical posts.
        document.documentElement?.classList.remove('fb-feed-screening-gate-v46');
    } else {
        // Facebook may rebuild the entire feed while a background tab is throttled.
        // Keep the normal gate disarmed during a short bounded recovery window; mutation-local
        // canonical screening still preserves no-glimpse for actual post content.
        beginFBFeedResumeRecoveryV60();
        startIntervals(scheduleMainInterval);
    }
}, false);

// Teardown on pagehide/beforeunload to avoid leaks
onWindowEvent(window, 'pagehide', cleanup, false);
onWindowEvent(window, 'beforeunload', cleanup, false);

// ===== FACEBOOK TOP-LEFT SEARCH DROPDOWN HANDOFF v15 =====
// Already installed before init so the native dropdown can stay Facebook-owned.
refreshFBNativeTopSearchHandoff();

})();
