/* Nova Browser: tabbed UI, live DuckDuckGo + Wikipedia search, and a real web reader. */
(function () {
  'use strict';
  const N = window.Nova;
  const { $, esc } = N;
  const state = N.store.state;

  const ENGINES = {
    duckduckgo: { name: 'DuckDuckGo', short: 'D', color: '#de5833', home: 'https://duckduckgo.com/', search: (q) => 'https://duckduckgo.com/?q=' + encodeURIComponent(q) + '&ia=web' },
    google: { name: 'Google', short: 'G', color: '#4285f4', home: 'https://www.google.com/', search: (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q) },
    bing: { name: 'Bing', short: 'b', color: '#0a8f7a', home: 'https://www.bing.com/', search: (q) => 'https://www.bing.com/search?q=' + encodeURIComponent(q) },
    brave: { name: 'Brave Search', short: 'B', color: '#f4521e', home: 'https://search.brave.com/', search: (q) => 'https://search.brave.com/search?q=' + encodeURIComponent(q) },
    wikipedia: { name: 'Wikipedia', short: 'W', color: '#1f2937', home: 'https://www.wikipedia.org/', search: (q) => 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(q) }
  };
  N.engines = ENGINES;

  const QUICK_LINKS = [
    { name: 'DuckDuckGo', url: 'https://duckduckgo.com/', color: '#de5833', short: 'D' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org/', color: '#111827', short: 'W' },
    { name: 'GitHub', url: 'https://github.com/', color: '#24292f', short: 'G' },
    { name: 'YouTube', url: 'https://www.youtube.com/', color: '#ff0033', short: '▶' },
    { name: 'MDN Web Docs', url: 'https://developer.mozilla.org/', color: '#1b1b1b', short: 'M' },
    { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/', color: '#2f8f5b', short: 'O' },
    { name: 'Hacker News', url: 'https://news.ycombinator.com/', color: '#ff6600', short: 'Y' },
    { name: 'Reddit', url: 'https://www.reddit.com/', color: '#ff4500', short: 'R' }
  ];
  const TRENDING = ['James Webb Space Telescope', 'how do solar panels work', 'best pasta recipes', 'CSS container queries', 'Northern lights Norway'];

  const safeHttp = (u) => /^https?:\/\/[^\s]+$/i.test(u || '');
  const safeImage = (u) => safeHttp(u) || /^data:image\/(png|jpeg|webp|gif|svg\+xml);/i.test(u || '');
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } }
  function engineOf(id) { return ENGINES[id] || ENGINES.duckduckgo; }
  function currentEngineId() { const id = state.settings.engine; return ENGINES[id] ? id : 'duckduckgo'; }
  function currentEngine() { return engineOf(currentEngineId()); }

  function normalizeUrl(raw) {
    let s = (raw || '').trim();
    if (!s) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
    try {
      const u = new URL(s);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return u.href;
    } catch (e) { return null; }
  }
  function parseInput(raw) {
    const q = (raw || '').trim();
    if (!q) return null;
    if (/^https?:\/\//i.test(q)) { const u = normalizeUrl(q); if (u) return { kind: 'page', url: u }; }
    if (/^localhost(:\d+)?(\/.*)?$/i.test(q)) return { kind: 'page', url: 'http://' + q };
    if (/^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+(\:\d+)?([\/?#].*)?$/i.test(q) && !/\s/.test(q)) {
      const u = normalizeUrl(q);
      if (u) return { kind: 'page', url: u };
    }
    return { kind: 'search', query: q, engine: currentEngineId() };
  }

  async function fetchWithTimeout(url, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      return res;
    } catch (e) {
      const err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network');
      err.code = e && e.name === 'AbortError' ? 'timeout' : 'network';
      throw err;
    } finally { clearTimeout(timer); }
  }

  /* ────────────────────────── live search ────────────────────────── */
  async function fetchSearch(query) {
    const q = encodeURIComponent(query);
    const ddgUrl = `https://api.duckduckgo.com/?q=${q}&format=json&no_html=1&skip_disambig=1&t=novaos`;
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=8&srprop=snippet%7Ctimestamp&format=json&origin=*`;
    const [ddgRes, wikiRes] = await Promise.allSettled([
      fetchWithTimeout(ddgUrl, 9500).then((r) => r.json()),
      fetchWithTimeout(wikiUrl, 9500).then((r) => r.json())
    ]);
    const ddg = ddgRes.status === 'fulfilled' && ddgRes.value && typeof ddgRes.value === 'object' ? ddgRes.value : null;
    const wiki = wikiRes.status === 'fulfilled' && wikiRes.value && wikiRes.value.query ? wikiRes.value : null;
    if (!ddg && !wiki) {
      const bothTimeout = [ddgRes, wikiRes].every((r) => r.status === 'rejected' && r.reason && r.reason.code === 'timeout');
      const err = new Error(bothTimeout ? 'timeout' : 'network'); err.code = bothTimeout ? 'timeout' : 'network'; throw err;
    }
    return { ddg, wiki, fetchedAt: Date.now() };
  }

  function extractDdg(ddg) {
    if (!ddg) return null;
    const out = { abstract: (ddg.AbstractText || ddg.Abstract || '').trim(), heading: (ddg.Heading || '').trim(), source: (ddg.AbstractSource || '').trim(), url: ddg.AbstractURL || '', answer: (ddg.Answer || '').trim(), definition: (ddg.Definition || '').trim(), related: [], results: [] };
    const topics = [];
    (ddg.RelatedTopics || []).forEach((t) => { if (Array.isArray(t.Topics)) topics.push(...t.Topics); else topics.push(t); });
    out.related = topics.filter((t) => t && t.Text).slice(0, 10).map((t) => ({ text: t.Text, url: t.FirstURL || '' }));
    out.results = (ddg.Results || []).filter((t) => t && t.Text).slice(0, 6).map((t) => ({ text: t.Text, url: t.FirstURL || '' }));
    if (!out.abstract && !out.answer && !out.definition && !out.related.length && !out.results.length) return null;
    return out;
  }
  function stripHtml(html) {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    d.querySelectorAll('span').forEach((s) => s.replaceWith(document.createTextNode(s.textContent || '')));
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function wikiResults(wiki) {
    if (!wiki || !wiki.query || !Array.isArray(wiki.query.search)) return [];
    return wiki.query.search.map((r) => ({ title: r.title, snippet: stripHtml(r.snippet), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(r.title).replace(/ /g, '_')), timestamp: r.timestamp }));
  }
  function wikiTotal(wiki) { try { return wiki.query.searchinfo.totalhits; } catch (e) { return 0; } }
  function relatedSearches(q, ddg, wiki) {
    const out = [];
    const push = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s && s.length < 68 && !out.some((x) => x.toLowerCase() === s.toLowerCase()) && s.toLowerCase() !== q.toLowerCase()) out.push(s); };
    (extractDdg(ddg)?.related || []).slice(0, 5).forEach((r) => push(r.text.split(' - ')[0].replace(/^[^:]{1,24}:\s*/, '').split('.')[0]));
    const ql = q.toLowerCase();
    wikiResults(wiki).slice(1, 5).forEach((r) => { const t = r.title.replace(/\s*\([^)]*\)\s*/g, '').trim(); if (t && !t.toLowerCase().includes(ql)) push(t); });
    return out.slice(0, 6);
  }

  /* ────────────────────────── web reader ────────────────────────── */
  async function fetchPage(url) {
    const res = await fetchWithTimeout('https://r.jina.ai/' + url, 16000);
    if (!res.ok) { const err = new Error('http'); err.code = 'http'; err.status = res.status; throw err; }
    const text = await res.text();
    let title = '', body = text || '', warning = '';
    const split = body.indexOf('Markdown Content:');
    if (split >= 0) {
      const head = body.slice(0, split);
      body = body.slice(split + 'Markdown Content:'.length).trim();
      const tm = head.match(/^Title:\s*(.*)$/m); if (tm) title = tm[1].trim();
      const wm = head.match(/^Warning:\s*(.*)$/m); if (wm) warning = wm[1].trim();
    }
    if (/Please complete the following challenge|Enable JavaScript and cookies|Verify you are human|Too Many Requests|403 Forbidden/i.test(body) && body.length < 5000) {
      const err = new Error('blocked'); err.code = 'blocked'; throw err;
    }
    if (/Warning: Target URL returned error (4\d\d|5\d\d)/i.test(warning) && body.length < 80) {
      const err = new Error('blocked'); err.code = 'blocked'; throw err;
    }
    body = body.replace(/^#\s+[^\n]*\n+/, '').replace(/\n{4,}/g, '\n\n\n');
    if (!body.trim()) { const err = new Error('empty'); err.code = 'empty'; throw err; }
    return { title: title || hostOf(url), body, source: hostOf(url), fetchedAt: Date.now() };
  }

  function inlineMd(text) {
    if (!text) return '';
    const re = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*\n]+)\*|_([^_\n]+)_/g;
    let out = '', last = 0, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      if (m[1] !== undefined) {
        const u = m[2], alt = m[1];
        if (safeImage(u) && u.length < 1200) out += `<img class="reader-img" src="${esc(u)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">`;
        else if (alt) out += `<span class="reader-img-alt">${esc(alt)}</span>`;
      } else if (m[3] !== undefined) {
        const u = m[4], label = inlineMd(m[3]);
        if (safeHttp(u)) out += `<a href="${esc(u)}" class="md-link" data-br-url="${esc(u)}">${label}</a>`;
        else out += label;
      } else if (m[5] !== undefined) out += `<code>${esc(m[5])}</code>`;
      else if (m[6] !== undefined) out += `<strong>${inlineMd(m[6])}</strong>`;
      else if (m[7] !== undefined) out += `<strong>${inlineMd(m[7])}</strong>`;
      else if (m[8] !== undefined) out += `<em>${inlineMd(m[8])}</em>`;
      else if (m[9] !== undefined) out += `<em>${inlineMd(m[9])}</em>`;
      last = re.lastIndex;
    }
    out += esc(text.slice(last));
    return out;
  }

  function markdownToHtml(md) {
    if (!md) return '';
    md = String(md).replace(/\r/g, '').replace(/\u200b/g, '');
    if (md.length > 65000) md = md.slice(0, 65000) + '\n\n*This page was shortened for Reader view.*';
    const lines = md.split('\n');
    const out = [];
    let para = [], list = null, items = [], code = null, quote = [];
    const flushPara = () => { if (para.length) { out.push(`<p>${inlineMd(para.join(' '))}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list}>${items.map((i) => `<li>${inlineMd(i)}</li>`).join('')}</${list}>`); list = null; items = []; } };
    const flushQuote = () => { if (quote.length) { out.push(`<blockquote><p>${inlineMd(quote.join(' '))}</p></blockquote>`); quote = []; } };
    const flushAll = () => { flushPara(); flushList(); flushQuote(); };
    const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (code !== null) {
        if (/^\s*```/.test(line)) { out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); code = null; } else code.push(line);
        continue;
      }
      if (/^\s*```/.test(line)) { flushAll(); code = []; continue; }
      if (!line.trim()) { flushAll(); continue; }
      const hm = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (hm) { flushAll(); const lvl = Math.min(4, hm[1].length); out.push(`<h${lvl}>${inlineMd(hm[2])}</h${lvl}>`); continue; }
      if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) { flushAll(); out.push('<hr>'); continue; }
      // Markdown table
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
        flushAll();
        const head = cells(line); i += 1;
        const rows = [];
        while (i + 1 < lines.length && /^\s*\|.*\|\s*$/.test(lines[i + 1])) { rows.push(cells(lines[++i])); }
        out.push(`<div class="md-table-wrap"><table><thead><tr>${head.map((c) => `<th>${inlineMd(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      // Setext heading
      if (para.length === 0 && !list && !quote.length && i + 1 < lines.length && /^\s{0,3}(=+|-+)\s*$/.test(lines[i + 1]) && line.trim()) {
        const lvl = lines[i + 1].trim()[0] === '=' ? 2 : 3;
        out.push(`<h${lvl}>${inlineMd(line.trim())}</h${lvl}>`); i += 1; continue;
      }
      const qm = line.match(/^\s{0,3}>\s?(.*)$/);
      if (qm) { flushPara(); flushList(); quote.push(qm[1]); continue; }
      if (quote.length) flushQuote();
      const ul = line.match(/^\s{0,4}[-*+]\s+(.*)$/);
      const ol = line.match(/^\s{0,4}\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        flushPara();
        const typ = ul ? 'ul' : 'ol';
        if (list && list !== typ) flushList();
        list = typ; items.push(ul ? ul[1] : ol[1]); continue;
      }
      flushList();
      para.push(line.trim());
    }
    if (code !== null) out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    flushAll();
    return out.join('\n');
  }

  N.browserTools = { markdownToHtml, parseInput, ENGINES };

  /* ────────────────────────── app definition ────────────────────────── */
  N.registerApp({
    id: 'browser',
    name: 'Nova Browser',
    icon: 'browser',
    desc: 'Search the real web with DuckDuckGo & browse pages',
    keywords: 'web internet search duckduckgo google wikipedia browse',
    width: 1040, height: 680, minW: 640, minH: 460, singleton: true,
    mount(api) {
      let closed = false;
      let seq = 0;
      const tabs = [];
      let active = 0;

      api.content.innerHTML = `
        <div class="browser-app">
          <div class="b-tabbar">
            <div class="b-tabs" id="bTabs" role="tablist"></div>
            <button class="b-newtab" id="bNewTab" type="button" title="New tab (Ctrl+T)" aria-label="New tab">${N.icon('plus', 15)}</button>
            <div class="b-privacy" title="Searches go directly to DuckDuckGo and Wikipedia">${N.icon('shield', 13)}<span>Private by design</span></div>
          </div>
          <div class="b-toolbar">
            <button class="icon-btn b-nav" data-b="back" type="button" title="Back (Alt+←)" aria-label="Back">${N.icon('back', 18)}</button>
            <button class="icon-btn b-nav" data-b="forward" type="button" title="Forward (Alt+→)" aria-label="Forward">${N.icon('forward', 18)}</button>
            <button class="icon-btn b-nav" data-b="reload" type="button" title="Reload" aria-label="Reload">${N.icon('reload', 16)}</button>
            <button class="icon-btn b-nav" data-b="home" type="button" title="Home" aria-label="Home">${N.icon('home', 16)}</button>
            <form class="b-omnibox" id="bOmniForm" autocomplete="off">
              <span class="b-site-ic" id="bSiteIc"></span>
              <input id="bOmnibox" type="text" placeholder="Search with DuckDuckGo or enter a web address" autocomplete="off" spellcheck="false" aria-label="Address and search bar">
              <button class="b-go" type="submit" title="Go" aria-label="Go">${N.icon('arrowUpRight', 16)}</button>
            </form>
            <button class="icon-btn b-ext" data-b="external" id="bExtBtn" type="button" title="Open this page in a real browser tab" aria-label="Open externally">${N.icon('arrowUpRight', 17)}</button>
          </div>
          <div class="b-view" id="bView"></div>
        </div>`;

      const root = $('.browser-app', api.content);
      const tabsEl = $('#bTabs', root);
      const viewEl = $('#bView', root);
      const omni = $('#bOmnibox', root);
      api.onClose(() => { closed = true; });

      const homeEntry = () => ({ kind: 'home', done: true });
      function makeTab(entry) {
        const tab = { id: 'tab' + (++seq), hist: [entry || homeEntry()], hi: 0 };
        tabs.push(tab); active = tabs.length - 1; return tab;
      }
      const activeTab = () => tabs[active];
      const cur = (tab) => tab.hist[tab.hi];
      function addressFor(tab) {
        const e = cur(tab);
        if (e.kind === 'page') return e.url;
        if (e.kind === 'search') return e.query;
        return '';
      }
      function tabTitle(tab) {
        const e = cur(tab);
        if (e.kind === 'home') return 'New tab';
        if (e.kind === 'search') return e.loading ? 'Searching…' : e.query;
        if (e.kind === 'page') {
          if (e.loading) return 'Loading…';
          if (e.data && e.data.title) return e.data.title;
          if (e.error) return hostOf(e.url) + ' — unavailable';
          return hostOf(e.url);
        }
        return 'New tab';
      }
      function tabFav(tab) {
        const e = cur(tab);
        if (e.loading) return '<span class="b-tab-spin"></span>';
        if (e.kind === 'search') { const en = engineOf(e.engine); return `<span class="b-fav" style="background:${en.color}">${en.short}</span>`; }
        if (e.kind === 'page') return `<span class="b-fav b-fav-page" style="background:#1d4ed8">${esc((hostOf(e.url)[0] || 'W').toUpperCase())}</span>`;
        return N.appIcon('browser', 15);
      }
      function engineSelect(id) {
        return `<select class="b-engine-select" id="${id}" aria-label="Search engine">${Object.entries(ENGINES).map(([k, v]) => `<option value="${k}" ${k === currentEngineId() ? 'selected' : ''}>${v.name}</option>`).join('')}</select>`;
      }

      /* ── rendering chrome ── */
      function renderTabs() {
        if (closed) return;
        tabsEl.innerHTML = tabs.map((t, i) => `<div class="b-tab ${i === active ? 'active' : ''}" data-b-tab="${t.id}" role="tab" aria-selected="${i === active}" title="${esc(tabTitle(t))}">
          <span class="b-tab-fav">${tabFav(t)}</span><span class="b-tab-title">${esc(tabTitle(t))}</span><button class="b-tab-close" data-b-tab-close="${t.id}" type="button" aria-label="Close tab">×</button>
        </div>`).join('');
      }
      function updateToolbar(force) {
        if (closed) return;
        const tab = activeTab(), e = cur(tab);
        const back = root.querySelector('[data-b="back"]'), fwd = root.querySelector('[data-b="forward"]');
        back.disabled = tab.hi <= 0; fwd.disabled = tab.hi >= tab.hist.length - 1;
        root.querySelector('[data-b="reload"]').innerHTML = N.icon(e.loading ? 'close' : 'reload', 16);
        root.querySelector('[data-b="reload"]').title = e.loading ? 'Stop' : 'Reload';
        const ext = root.querySelector('#bExtBtn'); ext.disabled = e.kind === 'home';
        if (force || document.activeElement !== omni) omni.value = addressFor(tab);
        $('#bSiteIc', root).innerHTML = N.icon(e.kind === 'page' ? 'lock' : 'search', 14);
        omni.placeholder = `Search with ${currentEngine().name} or enter a web address`;
      }
      function renderAll(forceOmni) { renderTabs(); updateToolbar(!!forceOmni); renderView(); }

      /* ── navigation ── */
      function startEntry(tab, entry) {
        renderAll(true);
        if (entry.kind === 'home') { scheduleHomeFocus(); return; }
        if (!entry.done && !entry.loading) loadEntry(tab, entry);
      }
      function navigate(tab, entry, push) {
        if (push !== false) { tab.hist = tab.hist.slice(0, tab.hi + 1); tab.hist.push(entry); tab.hi = tab.hist.length - 1; }
        startEntry(tab, entry);
      }
      function goSearch(tab, query, push) {
        query = String(query || '').trim(); if (!query) return;
        navigate(tab, { kind: 'search', query, engine: currentEngineId(), loading: false, done: false, data: null, error: null, ts: Date.now() }, push);
      }
      function goPage(tab, rawUrl, push) {
        const url = normalizeUrl(rawUrl); if (!url) return;
        navigate(tab, { kind: 'page', url, loading: false, done: false, data: null, error: null, ts: Date.now() }, push);
      }
      function goHome(tab, push) { navigate(tab, homeEntry(), push); }
      function submitOmnibox(tab, value) {
        const parsed = parseInput(value);
        if (!parsed) return;
        omni.blur();
        if (parsed.kind === 'search') goSearch(tab, parsed.query); else goPage(tab, parsed.url);
      }
      async function loadEntry(tab, entry) {
        entry.loading = true; entry.done = false; entry.error = null; entry.data = null;
        renderTabs(); updateToolbar(false);
        if (activeTab() === tab && cur(tab) === entry) renderView();
        try {
          const data = entry.kind === 'search' ? await fetchSearch(entry.query) : await fetchPage(entry.url);
          entry.data = data;
        } catch (err) {
          entry.error = { code: (err && err.code) || 'network', message: (err && err.message) || 'network', status: err && err.status };
        }
        entry.loading = false; entry.done = true;
        if (closed) return;
        renderTabs(); updateToolbar(false);
        if (activeTab() === tab && cur(tab) === entry) renderView();
      }
      function retryEntry(tab, entry) { if (entry.loading) return; entry.done = false; entry.error = null; renderAll(true); loadEntry(tab, entry); }
      function switchTab(id) {
        const i = tabs.findIndex((t) => t.id === id); if (i < 0 || i === active) return;
        active = i; renderAll(true);
        const e = cur(tabs[i]);
        if (e.kind === 'home') scheduleHomeFocus();
        if (e.kind !== 'home' && !e.done && !e.loading) loadEntry(tabs[i], e);
      }
      function addTab(entry) {
        if (tabs.length >= 9) { N.addToast('Tab limit reached', 'Close a tab before opening another.', { icon: 'info', timeout: 2400 }); return; }
        makeTab(entry); renderAll(true); scheduleHomeFocus();
      }
      function closeTab(id) {
        const i = tabs.findIndex((t) => t.id === id); if (i < 0) return;
        if (tabs.length === 1) { tabs[0] = { id: 'tab' + (++seq), hist: [homeEntry()], hi: 0 }; active = 0; renderAll(true); scheduleHomeFocus(); return; }
        tabs.splice(i, 1);
        if (active > i) active -= 1; else if (active >= tabs.length) active = tabs.length - 1;
        renderAll(true);
        const e = cur(activeTab()); if (e.kind === 'home') scheduleHomeFocus();
      }
      function scheduleHomeFocus() {
        setTimeout(() => {
          if (closed) return;
          const input = $('#homeSearchInput', root);
          if (input && cur(activeTab()).kind === 'home') { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        }, 60);
      }
      function openExternal(url) {
        if (!safeHttp(url)) return;
        let w = null;
        try { w = window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) {}
        if (!w) N.addToast('Pop-up blocked', 'Allow pop-ups for this page to open external sites in a new browser tab.', { icon: 'info', timeout: 4200 });
      }

      /* ── view: home ── */
      function homeHtml() {
        const en = currentEngine();
        return `<div class="browser-home">
          <div class="home-orb orb-a"></div><div class="home-orb orb-b"></div><div class="home-orb orb-c"></div>
          <div class="home-inner">
            <div class="home-hero">
              <div class="home-logo">${N.appIcon('browser', 54)}</div>
              <h1>Search the web, <span>beautifully.</span></h1>
              <p class="home-tag">Real answers from DuckDuckGo and Wikipedia, with a calm reader for every page.</p>
            </div>
            <form class="home-search" id="homeSearchForm" autocomplete="off">
              <span class="home-search-ic">${N.icon('search', 20)}</span>
              <input id="homeSearchInput" type="text" placeholder="Search with ${esc(en.name)}" autocomplete="off" spellcheck="false" aria-label="Search the web">
              <button type="submit">Search ${N.icon('arrowUpRight', 15)}</button>
            </form>
            <div class="home-engine-row"><span>Search engine</span>${engineSelect('bEngineHome')}<span class="home-private">${N.icon('shield', 13)} No tracking · no account</span></div>
            <div class="home-quick">
              ${QUICK_LINKS.map((q) => `<button class="quick-link" data-br-url="${q.url}" type="button" title="Open ${esc(q.name)} in Reader"><span class="quick-tile" style="background:${q.color}">${q.short}</span><span>${esc(q.name)}</span></button>`).join('')}
            </div>
            <div class="home-trending"><span class="trending-label">Try a search</span>${TRENDING.map((t) => `<button type="button" data-br-search="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          </div>
          <div class="home-foot">${N.icon('shield', 13)} Live results from the DuckDuckGo Instant Answer API + Wikipedia · Pages read with Jina Reader</div>
        </div>`;
      }

      /* ── view: search ── */
      function searchLoadingHtml(entry) {
        const en = engineOf(entry.engine);
        return `<div class="search-page">
          <div class="search-top"><div class="search-top-inner"><div class="search-brand"><span class="search-mark" style="background:${en.color}">${en.short}</span><span class="search-brand-name">Nova Search</span></div><form class="search-bar" id="resultSearchForm" autocomplete="off"><span>${N.icon('search', 17)}</span><input id="resultSearchInput" type="text" value="${esc(entry.query)}" autocomplete="off" spellcheck="false" aria-label="Search"><button type="submit">Search</button></form></div></div>
          <div class="search-loading"><div class="search-loading-head"><span class="spinner-ring"></span><div><strong>Searching the web for “${esc(entry.query)}”</strong><small>Asking ${esc(en.name === 'DuckDuckGo' ? 'DuckDuckGo Instant Answer' : en.name)} and Wikipedia…</small></div></div>
            <div class="sk-card"><i class="sk w40"></i><i class="sk w90"></i><i class="sk w85"></i><i class="sk w70"></i></div>
            <div class="sk-result"><i class="sk w20"></i><i class="sk w55 big"></i><i class="sk w80"></i><i class="sk w62"></i></div>
            <div class="sk-result"><i class="sk w20"></i><i class="sk w48 big"></i><i class="sk w84"></i><i class="sk w58"></i></div>
          </div></div>`;
      }
      function searchErrorHtml(entry) {
        const en = engineOf(entry.engine);
        const timeout = entry.error && entry.error.code === 'timeout';
        return `<div class="browser-error"><div class="be-art be-search">${N.icon('search', 34)}</div><h2>${timeout ? 'The search took too long' : 'We couldn’t reach the search services'}</h2><p>${timeout ? 'DuckDuckGo and Wikipedia are responding slowly right now.' : 'Check your internet connection and try again — Nova Browser needs the network to fetch live results.'}</p>
          <div class="be-actions"><button class="btn-primary" data-br-retry type="button">${N.icon('reload', 15)} Try again</button><button class="btn-ghost-dark" data-br-external="${en.search(entry.query)}" type="button">Open ${esc(en.name)} ↗</button></div>
          <div class="be-engines"><span>Or search directly on</span>${Object.values(ENGINES).map((x) => `<button type="button" data-br-external="${x.search(entry.query)}" style="--dot:${x.color}"><i></i>${esc(x.name)}</button>`).join('')}</div></div>`;
      }
      function searchDoneHtml(entry) {
        const q = entry.query, en = engineOf(entry.engine), data = entry.data || {};
        const ddg = extractDdg(data.ddg);
        const wiki = wikiResults(data.wiki);
        const total = wikiTotal(data.wiki);
        const related = relatedSearches(q, data.ddg, data.wiki);
        const ddgSourceLabel = ddg && (ddg.heading || ddg.source || 'DuckDuckGo');
        let resultsHtml = '';

        if (ddg) {
          const abstractText = ddg.abstract || ddg.definition || '';
          const answerHtml = ddg.answer ? `<div class="ia-answer">${esc(ddg.answer)}</div>` : '';
          if (answerHtml || abstractText || ddg.heading) {
            resultsHtml += `<section class="ia-card">
              <div class="ia-head"><span class="ia-logo"><span style="background:#de5833">D</span> DuckDuckGo Instant Answer</span>${ddg.source ? `<span class="ia-source">Source: ${esc(ddg.source)}</span>` : ''}</div>
              ${answerHtml}
              ${ddg.heading ? `<h2>${esc(ddg.heading)}</h2>` : ''}
              ${abstractText ? `<p>${esc(abstractText)}</p>` : ''}
              <div class="ia-foot">${ddg.url ? `<button class="link-btn" data-br-url="${esc(ddg.url)}" type="button">Read more in Nova Reader</button><button class="link-btn muted" data-br-external="${esc(ddg.url)}" type="button">Open source ↗</button>` : ''}<button class="link-btn muted" data-br-external="${ENGINES.duckduckgo.search(q)}" type="button">See all results on DuckDuckGo ↗</button></div>
            </section>`;
          }
        }
        if (wiki.length) {
          resultsHtml += `<div class="sr-summary"><span>Web results</span><small>${total ? total.toLocaleString() + ' articles' : wiki.length + ' articles'} from Wikipedia · live</small></div>`;
          wiki.forEach((r, i) => {
            resultsHtml += `<article class="sr">
              <button class="sr-link" data-br-url="${esc(r.url)}" type="button">
                <span class="sr-fav">W</span>
                <span class="sr-head"><span class="sr-url">en.wikipedia.org › wiki › ${esc(r.title.replace(/ /g, '_'))}</span><span class="sr-title">${esc(r.title)}</span></span>
              </button>
              <p class="sr-snip">${esc(r.snippet)}…</p>
              <div class="sr-actions"><button class="link-btn" data-br-url="${esc(r.url)}" type="button">Read in Nova Reader</button><button class="link-btn muted" data-br-external="${esc(r.url)}" type="button">Open on Wikipedia ↗</button></div>
            </article>`;
          });
        } else if (data.wiki === null && data.ddg === null) {
          resultsHtml += `<div class="no-results"><h3>No results found</h3><p>Try different keywords, or open the full results on ${esc(en.name)}.</p></div>`;
        } else if (data.wiki !== null) {
          resultsHtml += `<div class="no-results"><h3>No wiki articles matched “${esc(q)}”</h3><p>${ddg ? 'The instant answer above is the best match from DuckDuckGo.' : 'Check the spelling or try a broader search.'} You can also see the complete web results on ${esc(en.name)}.</p></div>`;
        }
        if (ddg && ddg.related.length) {
          const rel = ddg.related.slice(0, 4);
          resultsHtml += `<section class="ddg-related"><h3>Related from DuckDuckGo</h3>${rel.map((r) => `<button class="rel-item" data-br-url="${esc(r.url)}" type="button"><strong>${esc(r.text.split(' - ')[0])}</strong><span>${esc(r.text)}</span></button>`).join('')}</section>`;
        }
        if (related.length) {
          resultsHtml += `<div class="related-searches"><h3>Related searches</h3><div class="chips">${related.map((r) => `<button type="button" data-br-search="${esc(r)}">${N.icon('search', 13)} ${esc(r)}</button>`).join('')}</div></div>`;
        }
        if (!resultsHtml) resultsHtml = `<div class="no-results"><h3>No results found for “${esc(q)}”</h3><p>Try fewer or different keywords. The full search engines below may have more.</p></div>`;
        resultsHtml += `<div class="full-serp"><div><strong>Want the complete web results?</strong><span>Nova’s live search combines DuckDuckGo Instant Answers with Wikipedia. Open the full results page on your favourite engine any time.</span></div><div class="full-serp-btns"><button class="btn-primary" data-br-external="${ENGINES.duckduckgo.search(q)}" type="button">DuckDuckGo ↗</button><button class="btn-ghost-dark" data-br-external="${ENGINES.google.search(q)}" type="button">Google ↗</button><button class="btn-ghost-dark" data-br-external="${ENGINES.bing.search(q)}" type="button">Bing ↗</button></div></div>`;

        const extList = ['duckduckgo', 'google', 'bing', 'brave', 'wikipedia'];
        return `<div class="search-page">
          <div class="search-top"><div class="search-top-inner">
            <div class="search-brand"><span class="search-mark" style="background:${en.color}">${en.short}</span><span class="search-brand-name">Nova Search</span></div>
            <form class="search-bar" id="resultSearchForm" autocomplete="off"><span>${N.icon('search', 17)}</span><input id="resultSearchInput" type="text" value="${esc(q)}" autocomplete="off" spellcheck="false" aria-label="Search"><button type="submit">Search</button></form>
          </div></div>
          <div class="search-body">
            <main class="search-main">
              <div class="search-meta"><span>Results for <strong>${esc(q)}</strong></span><span class="search-engine-row"><span>via</span>${engineSelect('bEngineResults')}</span></div>
              ${resultsHtml}
            </main>
            <aside class="search-aside">
              <div class="aside-card">
                <h3>${N.icon('globe', 16)} Search directly</h3>
                <p>Jump to the full results page on a real search engine.</p>
                <div class="aside-engines">${extList.map((id) => `<button type="button" data-br-external="${ENGINES[id].search(q)}" style="--dot:${ENGINES[id].color}"><i></i><span>${esc(ENGINES[id].name)}</span><b>↗</b></button>`).join('')}</div>
              </div>
              <div class="aside-card soft">
                <h3>${N.icon('info', 16)} About these results</h3>
                <p>The instant answer comes live from DuckDuckGo. Article snippets come live from Wikipedia’s search API. Click any result to read it right here.</p>
              </div>
            </aside>
          </div>
        </div>`;
      }
      function renderSearch(entry) {
        if (entry.loading || (!entry.done && !entry.error)) return searchLoadingHtml(entry);
        if (entry.error) return searchErrorHtml(entry);
        return searchDoneHtml(entry);
      }

      /* ── view: page ── */
      function readerLoadingHtml(entry) {
        return `<div class="reader-shell"><div class="reader-progress"><i></i></div><div class="reader-top"><div class="reader-top-left"><span class="reader-badge">Reader</span><span class="reader-domain">${N.icon('globe', 14)} ${esc(hostOf(entry.url))}</span></div><span class="reader-loading-label">Fetching a clean version of the page…</span></div>
          <div class="reader-skeleton"><i class="sk w30"></i><i class="sk w80 tall"></i><i class="sk w45"></i><i class="sk w95"></i><i class="sk w88"></i><i class="sk w72"></i><i class="sk w40 tall"></i><i class="sk w92"></i><i class="sk w86"></i><i class="sk w60"></i></div></div>`;
      }
      function readerErrorHtml(entry) {
        const code = entry.error && entry.error.code;
        const msg = code === 'timeout' ? 'The website took too long to respond.'
          : code === 'blocked' ? 'This website asked automated readers to stop, so we couldn’t build the clean view.'
          : code === 'empty' ? 'The page loaded, but there was no readable article text.'
          : code === 'network' ? 'Nova Reader couldn’t reach the service. Check your internet connection.'
          : 'The website returned an error or refused to be read.';
        return `<div class="browser-error"><div class="be-art">${N.icon('globe', 34)}</div><h2>We couldn’t open this page</h2><p class="be-url">${esc(entry.url)}</p><p>${esc(msg)} You can still open the original website in a new tab.</p>
          <div class="be-actions"><button class="btn-primary" data-br-retry type="button">${N.icon('reload', 15)} Try again</button><button class="btn-ghost-dark" data-br-external="${esc(entry.url)}" type="button">Open original ↗</button></div>
          <div class="be-engines"><span>Or search for this address</span><button type="button" data-br-search="${esc(hostOf(entry.url))}"><i style="background:#de5833"></i>DuckDuckGo</button></div></div>`;
      }
      function readerDoneHtml(entry) {
        const d = entry.data; const html = markdownToHtml(d.body);
        const words = d.body.split(/\s+/).length; const mins = Math.max(1, Math.round(words / 220));
        return `<div class="reader-shell"><div class="reader-top">
          <div class="reader-top-left"><span class="reader-badge">${N.icon('shield', 12)} Reader view</span><span class="reader-domain">${N.icon('lock', 12)} ${esc(d.source || hostOf(entry.url))}</span></div>
          <div class="reader-top-actions"><button class="soft-btn" data-br-external="${esc(entry.url)}" type="button">Open original ${N.icon('arrowUpRight', 13)}</button><button class="soft-btn" data-br="reload" type="button">${N.icon('reload', 13)} Refresh</button></div>
        </div>
        <article class="reader-article"><h1>${esc(d.title || hostOf(entry.url))}</h1><div class="reader-meta"><span>${esc(d.source)}</span><span>${mins} min read</span><span>${words.toLocaleString()} words</span></div>${html}</article>
        <div class="reader-end"><span>End of article</span><div><button class="btn-primary" data-br-external="${esc(entry.url)}" type="button">Open original site ↗</button><button class="btn-ghost-dark" data-br="home" type="button">Back to start page</button></div></div></div>`;
      }
      function renderPage(entry) {
        if (entry.loading || (!entry.done && !entry.error)) return readerLoadingHtml(entry);
        if (entry.error) return readerErrorHtml(entry);
        return readerDoneHtml(entry);
      }

      function renderView() {
        if (closed) return;
        const e = cur(activeTab());
        let html;
        if (e.kind === 'home') html = homeHtml();
        else if (e.kind === 'search') html = renderSearch(e);
        else html = renderPage(e);
        viewEl.innerHTML = html;
        viewEl.scrollTop = 0;
      }

      /* ── events ── */
      $('#bNewTab', root).addEventListener('click', () => addTab());
      root.addEventListener('click', (e) => {
        const closeB = e.target.closest('[data-b-tab-close]');
        if (closeB) { e.stopPropagation(); closeTab(closeB.dataset.bTabClose); return; }
        const tabB = e.target.closest('[data-b-tab]');
        if (tabB) { switchTab(tabB.dataset.bTab); return; }
        const searchB = e.target.closest('[data-br-search]');
        if (searchB) { goSearch(activeTab(), searchB.dataset.brSearch); return; }
        const extB = e.target.closest('[data-br-external]');
        if (extB) { openExternal(extB.dataset.brExternal); return; }
        const urlB = e.target.closest('[data-br-url]');
        if (urlB) { goPage(activeTab(), urlB.dataset.brUrl); return; }
        const retryB = e.target.closest('[data-br-retry]');
        if (retryB) { retryEntry(activeTab(), cur(activeTab())); return; }
        const actB = e.target.closest('[data-b]');
        if (actB) {
          const act = actB.dataset.b, tab = activeTab(), entry = cur(tab);
          if (act === 'back') { if (tab.hi > 0) { tab.hi--; startEntry(tab, cur(tab)); } }
          else if (act === 'forward') { if (tab.hi < tab.hist.length - 1) { tab.hi++; startEntry(tab, cur(tab)); } }
          else if (act === 'reload') { if (entry.kind === 'home') renderView(); else retryEntry(tab, entry); }
          else if (act === 'home') goHome(tab);
          else if (act === 'external') {
            if (entry.kind === 'search') openExternal(engineOf(entry.engine).search(entry.query));
            else if (entry.kind === 'page') openExternal(entry.url);
          }
        }
      });
      root.addEventListener('auxclick', (e) => {
        if (e.button !== 1) return;
        const tabB = e.target.closest('[data-b-tab]'); if (tabB) { e.preventDefault(); closeTab(tabB.dataset.bTab); }
      });
      root.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = e.target.id;
        if (id === 'bOmniForm') { submitOmnibox(activeTab(), omni.value); }
        else if (id === 'homeSearchForm') { const i = $('#homeSearchInput', root); if (i) goSearch(activeTab(), i.value); }
        else if (id === 'resultSearchForm') { const i = $('#resultSearchInput', root); if (i) goSearch(activeTab(), i.value); }
      });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'bEngineHome' || e.target.id === 'bEngineResults') {
          const val = e.target.value; if (!ENGINES[val]) return;
          N.updateSetting('engine', val);
          const tab = activeTab(), entry = cur(tab);
          if (entry.kind === 'search' && e.target.id === 'bEngineResults') goSearch(tab, entry.query);
          else { renderTabs(); updateToolbar(false); if (entry.kind === 'home') { renderView(); scheduleHomeFocus(); } }
        }
      });
      root.addEventListener('error', (e) => {
        if (e.target && e.target.tagName === 'IMG') e.target.classList.add('broken');
      }, true);
      root.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'l') { e.preventDefault(); omni.focus(); omni.select(); }
        else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 't') { e.preventDefault(); addTab(); }
        else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'w') { e.preventDefault(); closeTab(activeTab().id); }
        else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); root.querySelector('[data-b="back"]').click(); }
        else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); root.querySelector('[data-b="forward"]').click(); }
      });

      // boot the browser with a home tab
      makeTab(homeEntry());
      renderAll(true);
      scheduleHomeFocus();
    }
  });
})();
