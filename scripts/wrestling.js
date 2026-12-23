// ==UserScript==
// @name         Wrestling Filter v29.5.5
// @date      	 2026-10-21
// @description  So Pro, much wrestling, wow.
// @match        https://*.thesmackdownhotel.com/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // === ENVIRONMENT DETECTOR ===
    const isAndroid = /Android/i.test(navigator.userAgent);

    function devLog(message) {
        console.log('[WRESTLING.JS]', message);
    }

console.log('[Wrestling Filter] chrome.storage.local available inside wrestling.js:',
    typeof chrome !== 'undefined' && !!chrome.storage && !!chrome.storage.local
);

    const CACHE_KEY = 'wrestling_women_urls';
    const CACHE_TIME_KEY = 'sdh_verified_fetch_time';
    const CACHE_LIFETIME_MS = 12 * 60 * 60 * 1000; 

    const manualBans = [
        '/wrestlers/aj-lee', '/wrestlers/alicia-taylor', '/wrestlers/arianna-grace', '/wrestlers/asuka',
        '/wrestlers/b-fab', '/wrestlers/bayley', '/wrestlers/becky-lynch', '/wrestlers/bianca-belair',
        '/wrestlers/blake-monroe', '/wrestlers/jade-cargill', '/wrestlers/michin',
        '/wrestlers/jaida-parker', '/wrestlers/alexa-bliss',
        // Manual fallback aliases for names SDH roster/female slicing can miss or cache late.
        '/wrestlers/pj-vasa', '/wrestlers/lainey-reid', '/wrestlers/kellyanne', '/wrestlers/riho',
	'/wrestlers/kellyanne-english', '/wrestlers/julia', '/wrestlers/nikita-naridian', 'F4ke',  
	'/wrestlers/thekla', '/wrestlers/dani-sekelsky', '/wrestlers/kelly-kelly', '/wrestlers/tori', 
	'/wrestlers/alba-fyre', '/roster/wwe2k26/alundra-blayze', '/wrestlers/zelina-vega', 'Fak3',
        '/wrestlers/rosita', '/wrestlers/lita', '/wrestlers/maryse', '/wrestlers/aksana', '/wrestlers/layla',
	'/wrestlers/kaitlyn',  '/wrestlers/tamina', '/wrestlers/melina', '/wrestlers/jacqueline', 'gail kim',
	'/wrestlers/asya', '/wrestlers/debra', '/wrestlers/lana', '/wrestlers/sable', '/wrestlers/roxxi', 
        '/wrestlers/carmella', '/wrestlers/raquel', '/wrestlers/kamille', '/wrestlers/maxine', 'AI Fake', 
        '/wrestlers/cherry', '/wrestlers/sarita', '/wrestlers/shaniqua', '/wrestlers/francine', 'F4k3',
        '/wrestlers/trinity', '/wrestlers/ivy-nile', '/wrestlers/mia-yim', '/wrestlers/gail-kim', 
	'/wrestlers/eve-torres', 'Mondo monger',  '/wrestlers/dawn-marie', '/wrestlers/joy-giovanni', 
        'Mondomonger', '/wrestlers/cora-jade', '/wrestlers/taya-valkyrie', '/wrestlers/brie-bella', 
	'/wrestlers/su-yung', '/wrestlers/Mondomonger', '/wrestlers/odb', 
    ];

    const doNotBroadcast = [
        '/wrestlers/melina', '/wrestlers/melina-perez', '/wrestlers/aj-lee',
        '/wrestlers/aj', '/wrestlers/becky-lynch', '/wrestlers/becky',
        '/wrestlers/katarina', 'wrestlers/katarina', 'katarina',
	'/wrestlers/jojo', 'wrestlers/jojo', 'jojo', 'sydney sweeney',
	'kristen stewart', '/wrestlers/chyna', 'mandysacs', 'mandy rose',
	'amanda desanta', 'lucia caminos', 'GTA VI', 'GTA V', 'GTA IV',
	'gta 6', 'gta 5', 'gta 4', 'grand theft auto',
    ];

    let newlyDiscovered = [];

    const pageCache = (() => {
        const memory = new Map();
        return {
            getItem(key) {
                if (memory.has(key)) return memory.get(key);
                try { return localStorage.getItem(key); } catch (_) { return null; }
            },
            setItem(key, value) {
                try { localStorage.setItem(key, value); memory.delete(key); }
                catch (_) { memory.set(key, value); }
            },
            removeItem(key) {
                try { localStorage.removeItem(key); memory.delete(key); }
                catch (_) { memory.set(key, null); }
            }
        };
    })();

    function broadcastToExtensions(urls) {
        const safeUrls = urls.filter(url => {
            const slug = url.toLowerCase();
            return !doNotBroadcast.some(blocked => slug.includes(blocked));
        });
        
        if (!api?.runtime?.sendMessage) return;
        try {
            const paths = safeUrls.filter(url => !shared.has(url) && /^\/wrestlers\/[\w%-]+$/i.test(url));
            if (paths.length) api.runtime.sendMessage({ type: 'sdhMergeProfiles', paths })?.catch(() => {});
        } catch (error) { devLog(String(error)); }
    }

    const api = typeof browser !== 'undefined' ? browser : typeof chrome !== 'undefined' ? chrome : null;
    const shared = new Set();

    function hideUIElements() {
        const style = document.createElement('style');
        style.textContent = `
            #rlta-women, 
            #rlta-panel-women, 
            .gender-female {
                display: none !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function getCachedWomenUrls() {
        let urls = [...manualBans, ...shared];
        const cached = pageCache.getItem(CACHE_KEY);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed)) urls = [...new Set([...urls, ...parsed.filter(v => typeof v === 'string' && /^\/(?:wrestlers|roster)\/[\w%/-]+$/i.test(v))])]; 
            } catch (e) {}
        }
        return urls;
    }

    function learnAliases(element) {
        if (!element || !element.querySelectorAll) return;
        try {
            const h1s = Array.from(element.querySelectorAll('.page-header h1, h2.contentheading, .roster_name'));
            if (element.matches && element.matches('.page-header h1, h2.contentheading, .roster_name')) h1s.push(element);
            
            h1s.forEach(h1 => {
                const name = h1.textContent.replace(/[\n\r]/g, ' ').trim();
                if (name) newlyDiscovered.push('/wrestlers/' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
            });

            const dls = Array.from(element.querySelectorAll('dl.article-info'));
            if (element.matches && element.matches('dl.article-info')) dls.push(element);
            
            dls.forEach(dl => {
                const text = dl.textContent || '';
                if (text.includes('Known as:')) {
                    const afterKnown = text.split('Known as:')[1];
                    if (afterKnown) {
                        const line = afterKnown.split('\n')[0]; 
                        const names = line.split(',').map(n => n.trim().replace(/[^a-zA-Z0-9 ]/g, ''));
                        names.forEach(n => {
                            if (n) newlyDiscovered.push('/wrestlers/' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                        });
                    }
                }
            });
        } catch(e) {}
    }

    function flushDiscoveredAliases(currentBlockedUrls) {
        if (newlyDiscovered.length === 0) return currentBlockedUrls;
        
        let updatedUrls = [...currentBlockedUrls];
        let added = false;
        
        newlyDiscovered.forEach(slug => {
            if (slug !== '/wrestlers/' && slug.length > 12 && !updatedUrls.includes(slug)) {
                updatedUrls.push(slug);
                added = true;
            }
        });
        
        if (added) {
            pageCache.setItem(CACHE_KEY, JSON.stringify(updatedUrls));
            broadcastToExtensions(updatedUrls); 
        }
        
        newlyDiscovered = []; 
        return updatedUrls;
    }

    function chunkArray(array, chunkSize) {
        const results = [];
        for (let i = 0; i < array.length; i += chunkSize) {
            results.push(array.slice(i, i + chunkSize));
        }
        return results;
    }

    function extractWomenProfiles(html) {
        const found = new Set();
        const clean = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
        const collect = part => {
            for (const match of part.matchAll(/<a\b[^>]*?\shref\s*=\s*["'](?:https?:\/\/(?:www\.)?thesmackdownhotel\.com)?(\/wrestlers\/[\w%-]+)\/?(?:[?#][^"']*)?["']/gi)) {
                found.add(match[1].toLowerCase());
            }
        };
        const headings = [...clean.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
        for (const [i, h] of headings.entries()) {
            if (!/^women(?:\s*\(\d+\))?$/i.test(h[2].replace(/<[^>]*>/g, '').trim())) continue;
            collect(clean.slice(h.index + h[0].length, headings[i + 1]?.index).split(/<footer\b|<aside\b|id=["']ja-sidebar/i)[0]);
        }
        const stack = [];
        let start = -1, depth = 0;
        for (const tag of clean.matchAll(/<\/?(?:div|section|article|li|a|tr)\b[^>]*>/gi)) {
            const name = tag[0].match(/^<\/?(\w+)/)[1].toLowerCase();
            if (tag[0][1] === '/') {
                const index = stack.lastIndexOf(name);
                if (index < 0) continue;
                stack.length = index;
                if (start >= 0 && index < depth) {
                    collect(clean.slice(start, tag.index));
                    start = -1;
                }
            } else {
                stack.push(name);
                if (start < 0 && /\sid=["'](?:rlta-panel-women|rlta-women|roster-women)["']|\sclass=["'][^"']*\bgender-female\b/i.test(tag[0])) {
                    start = tag.index;
                    depth = stack.length;
                    if (stack.at(-2) === 'a') collect(clean.slice(clean.lastIndexOf('<a ', tag.index), tag.index));
                }
            }
        }
        return [...found];
    }

    async function updateWomenUrls(force) {
        const cachedTime = pageCache.getItem(CACHE_TIME_KEY);
        const now = Date.now();

        const currentCache = getCachedWomenUrls();
        broadcastToExtensions(currentCache);

        if (cachedTime && (now - parseInt(cachedTime, 10)) < CACHE_LIFETIME_MS) {
            return currentCache;
        }

        if (isAndroid && shared.size && !cachedTime && !force) return currentCache; 

        devLog('Fetching massive Roster pages using strict Gender-Tag Slicer...');
        const pagesToFetch = [
            'https://www.thesmackdownhotel.com/roster/?promotion=wwe&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=aew&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=tna&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=njpw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=wcw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=ecw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=aaa&date=all-time#women',    
            'https://www.thesmackdownhotel.com/roster/?promotion=roh&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=awa&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=nwa&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=lucha-underground&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=ovw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=ajpw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=noah&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=cmll&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=mlw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/?promotion=czw&date=all-time#women',
            'https://www.thesmackdownhotel.com/roster/hall-of-fame/#women'
        ];

        let combinedUrls = [...currentCache];
        let successfulPages = 0;

        try {
            const chunks = chunkArray(pagesToFetch, 2);
            for (const chunk of chunks) {
                const fetchPromises = chunk.map(async (url) => {
                    try {
                        const cleanUrl = url.split('#')[0];
                        const response = await fetch(cleanUrl, { signal: AbortSignal.timeout(15000) });
                        if (!response.ok) return;
                        const html = await response.text();

                        const entries = extractWomenProfiles(html);
                        if (entries.length) {
                            successfulPages++;
                            combinedUrls.push(...entries);
                        }
                    } catch(e) {}
                });
                await Promise.all(fetchPromises);
            }

            combinedUrls = [...new Set([...getCachedWomenUrls(), ...combinedUrls])]; 
            if (successfulPages > 0) {
                pageCache.setItem(CACHE_KEY, JSON.stringify(combinedUrls));
                if (successfulPages === pagesToFetch.length) pageCache.setItem(CACHE_TIME_KEY, now.toString());
                else pageCache.setItem(CACHE_TIME_KEY, String(now - CACHE_LIFETIME_MS + 300000));
                broadcastToExtensions(combinedUrls);
            }
            return combinedUrls;
        } catch (error) {
            return getCachedWomenUrls(); 
        }
    }

    function profilePath(link) {
        try {
            const url = new URL(link.getAttribute('href'), window.location.origin);
            if (!/^(?:www\.)?thesmackdownhotel\.com$/i.test(url.hostname)) return '';
            return url.pathname.toLowerCase().match(/^\/wrestlers\/[\w%-]+(?=\/|$)/)?.[0] || '';
        } catch (_) { return ''; }
    }

    function readRosterSections(root) {
        const paths = new Set();
        const remember = link => {
            const path = profilePath(link);
            if (path) paths.add(path);
        };
        root.querySelectorAll('.gender-female, #rlta-panel-women, #roster-women, #rlta-women, [data-gender="female"]').forEach(section => {
            const parent = section.closest('a[href]');
            if (parent) remember(parent);
            section.querySelectorAll('a[href*="/wrestlers/"]').forEach(remember);
        });
        let women = false;
        root.querySelectorAll('h1,h2,h3,h4,h5,h6,footer,aside,.roster_name,.roster > img:first-child').forEach(node => {
            if (node.matches('h1,h2,h3,h4,h5,h6,footer,aside')) {
                women = /^women(?:\s*\(\d+\))?$/i.test(node.textContent.trim());
            } else if (women) {
                const link = node.closest('a[href]');
                if (link) remember(link);
            }
        });
        return [...paths];
    }

    function entryFor(link) {
        const row = link.closest('tr.items-row') || link.closest('.item-info, .item-image')?.closest('tr');
        if (row) return row;
        const card = link.closest('.item, [data-id="blogPost"]');
        if (card && !card.querySelector('table, .items-row') && card.querySelectorAll('a[href*="/wrestlers/"]').length === 1) return card;
        return link;
    }

    const turnsPage = /^\/roster\/wwe-face-heel-turns-list\/?$/i.test(window.location.pathname);
    const turnIdentities = [
        ['tiffany-stratton'], ['marie-malenko', 'kenzie'], ['fallyn-grey', 'veronica-haven'],
        ['chantel-monroe'], ['sofia-cromwell', 'maxxine-dupri'], ['aoife-valkyrie', 'lyra-valkyria'],
        ['karmen-petrovic'], ['chelsea-green-laurel-van-ness', 'chelsea-green'],
        ['bayley-humphrey', 'myka-lockwood'], ['sloane-jacobs'], ['paige'], ['delta', 'zaria']
    ];
    let turnGuard;
    function guardTurnRows() {
        if (!turnsPage || !document.documentElement || turnGuard?.isConnected) return;
        turnGuard = document.createElement('style');
        turnGuard.textContent = 'tr.items-row:not([data-sdh-reviewed]) { display: none !important; }';
        (document.head || document.documentElement).appendChild(turnGuard);
    }

    function filterTurnRows(slugs) {
        guardTurnRows();
        const key = text => String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const identities = new Set([...slugs, ...turnIdentities.flat()]);
        const rows = document.querySelectorAll('tr.items-row');
        for (const row of rows) {
            const nodes = row.querySelectorAll('.item-image a, .contentheading a, .contentheading, .item-image img, .roster_name');
            const keys = new Set();
            for (const node of nodes) {
                if (node.matches('a')) keys.add(profilePath(node).split('/').pop());
                if (node.matches('.contentheading, .roster_name, a')) keys.add(key(node.textContent));
                keys.add(key(node.getAttribute('title')));
                keys.add(key(node.getAttribute('alt')));
                if (node.matches('img')) {
                    for (const attr of ['src', 'data-src', 'data-original']) {
                        const file = (node.getAttribute(attr) || '').split(/[?#]/)[0].split('/').pop().split('_').pop();
                        keys.add(key(file.replace(/\.[^.]+$/, '').replace(/-(?:19|20)\d{2}(?:-\d+)?$/, '')));
                    }
                }
            }
            keys.delete('');
            if (Array.from(keys).some(value => identities.has(value))) {
                row.remove();
                continue;
            }
            if (!keys.size && document.readyState === 'loading') continue;
            if (!keys.size && /^(face|heel|tweener) turn$/i.test(row.querySelector('.article-info .badge')?.textContent.trim() || '') &&
                row.querySelector('.item-image, .contentheading')) {
                row.remove();
                continue;
            }
            if (!row.hasAttribute('data-sdh-reviewed')) row.setAttribute('data-sdh-reviewed', '');
        }
    }

    function removeRosterEntries(slugs) {
        const normalize = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const match = node => {
            if (node.matches('a[href]') && slugs.has(profilePath(node).split('/').pop())) return true;
            if (node.matches('.roster_name, .contentheading') && slugs.has(normalize(node.textContent))) return true;
            if (slugs.has(normalize(node.getAttribute('title'))) || slugs.has(normalize(node.getAttribute('alt')))) return true;
            if (!node.matches('img')) return false;
            const source = node.getAttribute('data-src') || node.getAttribute('src') || '';
            const filename = source.split(/[?#]/)[0].split('/').pop().split('_').pop().replace(/\.[^.]+$/, '').toLowerCase();
            return slugs.has(filename) || slugs.has(filename.replace(/-(?:19|20)\d{2}(?:-\d+)?$/, ''));
        };
        document.querySelectorAll('tr.items-row, tr .item-image').forEach(element => {
            const row = element.closest?.('tr') || element;
            if (row.isConnected === false) return;
            if (turnsPage && row.matches('tr.items-row')) return;
            const identity = row.querySelectorAll('.item-image a, .item-image img, .contentheading, .contentheading a, .roster_name, .roster img');
            if (Array.from(identity).some(match)) {
                row.remove();
                return;
            }
            if (document.readyState === 'loading' || !row.querySelector?.('.article-info .badge')) return;
            const hasIdentity = row.querySelector('.item-image img, .roster img, a[href*="/wrestlers/"]') ||
                                row.querySelector('.contentheading, .roster_name')?.textContent.trim();
            if (!hasIdentity && row.querySelector('.item-image, .contentheading') &&
                /^(?:face|heel) turn$/i.test(row.querySelector('.article-info .badge').textContent.trim())) row.remove();
        });
        document.querySelectorAll('.roster').forEach(card => {
            if (card.closest('tr') || card.querySelector('.roster') || card.querySelectorAll('.roster_name').length > 1) return;
            const link = card.closest('a[href]');
            if ((link && match(link)) || Array.from(card.querySelectorAll('.roster_name, img:not(.championship):not(.icon-image)')).some(match)) {
                (link ? entryFor(link) : card).remove();
            }
        });
    }

    function obliterateBlockedElements(blockedUrls) {
        if (!blockedUrls || blockedUrls.length === 0) return blockedUrls;

        let removedCount = 0;
        const isFemaleDatabasePage = window.location.href.toLowerCase().includes('attr.ct8.value=female');

        if (isFemaleDatabasePage) {
            const allLinksOnPage = document.querySelectorAll('a[href*="/wrestlers/"]');
            allLinksOnPage.forEach(link => {
                try {
                    const urlPath = new URL(link.getAttribute('href'), window.location.origin).pathname.toLowerCase();
                    if (!blockedUrls.includes(urlPath)) {
                        newlyDiscovered.push(urlPath); 
                    }
                    // Only table rows qualify as items-row targets. Preserve grid wrappers.
                    const parentCard = entryFor(link);
                    if (parentCard.isConnected) {
                        learnAliases(parentCard); 
                        parentCard.remove();
                        removedCount++;
                    }
                } catch (e) {}
            });

            if (removedCount > 0) {
                return flushDiscoveredAliases(blockedUrls);
            }
        }

        const bannedProfiles = blockedUrls.map(url => {
            const parts = url.split('/').filter(Boolean);
            const slug = parts[parts.length - 1].toLowerCase();
            return { slug: slug, name: slug.replace(/-/g, ' ') };
        });

        const slugs = new Set(bannedProfiles.map(profile => profile.slug));
        if (turnsPage) filterTurnRows(slugs);
        removeRosterEntries(slugs);
        const names = bannedProfiles.filter(profile => profile.name.length > 3).map(profile => profile.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const namePattern = names.length ? new RegExp('\\b(?:' + names.join('|') + ')\\b', 'i') : null;
        const rosterLinks = document.querySelectorAll('a[href*="/wrestlers/"], a[href*="/roster/"]');
        rosterLinks.forEach(link => {
            if (turnsPage && link.closest('tr.items-row')) return;
            try {
                const urlPath = new URL(link.getAttribute('href'), window.location.origin).pathname.toLowerCase();
                const shouldRemove = urlPath.split('/').some(part => slugs.has(part));

                if (shouldRemove) {
                    // Prefer the individual table entry over a surrounding article.
                    const parentCard = entryFor(link);
                    if (parentCard && parentCard.isConnected) {
                        learnAliases(parentCard);
                        parentCard.remove();
                        removedCount++;
                    }
                }
            } catch (e) {}
        });

        // THE FIX: Swapped .roster and .items-row for .item so we only scan/delete specific cards, not massive grids!
        const searchItems = document.querySelectorAll('.item, tr.title-reign, [data-id="blogPost"], .item-info, h2.contentheading, p.result__description, .roster_name, img, .page-header, dl.article-info');
        searchItems.forEach(item => {
            if (turnsPage && item.closest('tr.items-row')) return;
            if (!item.isConnected || item.querySelector('tr.items-row') || item.querySelectorAll('a[href*="/wrestlers/"]').length > 1) return;

            const textContent = item.textContent.toLowerCase();
            const rawHtml = item.outerHTML.toLowerCase(); 
            
            const shouldRemove = namePattern?.test(textContent) ||
                Array.from(rawHtml.matchAll(/\/([\w%-]{4,})(?=["/])/g)).some(match => slugs.has(match[1]));

            if (shouldRemove) {
                if (item.closest('tr.items-row') && item.matches('.item-info')) {
                    const heading = item.querySelector('.contentheading');
                    if (heading && !namePattern?.test(heading.textContent)) return;
                }
                learnAliases(item);

                // THE FIX: Safe deletion targeting.
                const parentCard = item.closest('tr.items-row') || item.closest('a[href*="/wrestlers/"]') || item.closest('.roster') || item.closest('.item') || 
                                   item.closest('[data-id="blogPost"]') || 
                                   item.closest('tr.title-reign') || 
                                   (item.matches('.page-header, dl.article-info') ? item : null) ||
                                   item;
                                   
                if (parentCard && parentCard.isConnected) {
                    parentCard.remove();
                    removedCount++;
                }
            }
        });

        return flushDiscoveredAliases(blockedUrls);
    }

    async function initFilter() {
        let redirected = false;
        let scheduled = false;
        function scan() {
            scheduled = false;
            if (redirected) return;
            const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
            let profiles = getCachedWomenUrls();
            if (/^\/roster(?:\/|$)/.test(path)) {
                const known = new Set(profiles);
                for (const candidate of readRosterSections(document)) {
                    if (!known.has(candidate)) newlyDiscovered.push(candidate);
                }
                if (newlyDiscovered.length) profiles = flushDiscoveredAliases(profiles);
            }
            const profilePage = !turnsPage && /^\/(?:wrestlers|roster)\/.+/.test(path);
            const heading = document.querySelector('.page-header h1, main h1, h1.contentheading');
            const normalize = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            const name = heading && normalize(heading.textContent.split(/[|:]/)[0]);
            const info = document.querySelector('dl.article-info');
            const aliases = (info?.textContent.match(/known as:\s*([^\n\r]+)/i)?.[1] || '').split(',').map(normalize);
            if (profilePage && profiles.some(value => {
                const key = value.toLowerCase().replace(/\/+$/, '');
                if (path === key || path.startsWith(key + '/')) return true;
                const slug = normalize(key.split('/').pop());
                return slug.length > 3 && (name === slug || aliases.includes(slug));
            })) {
                if (info) {
                    learnAliases(info);
                    flushDiscoveredAliases(profiles);
                }
                redirected = true;
                window.location.replace('https://www.thesmackdownhotel.com/');
                return;
            }
            if (document.documentElement) obliterateBlockedElements(profiles);
        }

        function schedule() {
            if (scheduled || redirected) return;
            scheduled = true;
            setTimeout(scan, 40);
        }

        const force = new URLSearchParams(window.location.search).get('force_refresh') === 'true';
        if (force) {
            pageCache.removeItem(CACHE_TIME_KEY);
            const url = new URL(window.location.href);
            url.searchParams.delete('force_refresh');
            window.history.replaceState({}, document.title, url.href);
        }
        if (!pageCache.getItem('wrestling_cache_v27')) {
            pageCache.removeItem(CACHE_TIME_KEY);
            pageCache.removeItem(CACHE_KEY);
            pageCache.setItem('wrestling_cache_v27', 'true');
        }
        if (document.documentElement) hideUIElements();
        else document.addEventListener('DOMContentLoaded', hideUIElements, { once: true });
        guardTurnRows();
        const observer = new MutationObserver(records => {
            if (turnsPage) {
                guardTurnRows();
                for (const record of records) {
                    const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
                    target?.closest('tr.items-row')?.removeAttribute('data-sdh-reviewed');
                }
            }
            schedule();
        });
        observer.observe(document, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href', 'class', 'src', 'data-src', 'alt', 'title'] });
        document.addEventListener('DOMContentLoaded', scan, { once: true });
        window.addEventListener('pageshow', schedule);
        window.addEventListener('popstate', schedule);
        function absorb(data) {
            for (const key of [CACHE_KEY, 'sdh_profiles']) {
                if (Array.isArray(data?.[key])) {
                    for (const value of data[key]) {
                        if (typeof value === 'string' && /^\/(?:wrestlers|roster)\/[\w%/-]+$/i.test(value)) shared.add(value.toLowerCase());
                    }
                }
            }
            scan();
        }
        api?.storage?.onChanged?.addListener((changes, area) => {
            if (area === 'local' && (changes[CACHE_KEY] || changes.sdh_profiles)) {
                absorb({ [CACHE_KEY]: changes[CACHE_KEY]?.newValue, sdh_profiles: changes.sdh_profiles?.newValue });
            }
        });
        scan();
        try {
            if (api?.storage?.local) absorb(await api.storage.local.get([CACHE_KEY, 'sdh_profiles']));
        } catch (error) { devLog(String(error)); }
        if (!redirected) {
            await updateWomenUrls(force);
            scan();
        }
    }

    initFilter();

})();
