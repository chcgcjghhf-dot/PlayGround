/* Persistent virtual file system, settings, recycle bin and game records. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});
  const KEY = 'novaos.v1';

  const svgData = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = (inner, defs = '') => svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs>${defs}</defs>${inner}</svg>`);

  const pictures = {
    'Sunset Bay.svg': img(`
      <rect width="1200" height="800" fill="url(#sky)"/>
      <circle cx="810" cy="350" r="128" fill="url(#sun)"/>
      <path d="M0 520 C 240 470 390 540 600 515 C 850 486 1010 500 1200 540 L1200 800 L0 800Z" fill="#5b1c6b"/>
      <path d="M0 590 C 260 540 450 630 700 590 C 930 554 1070 570 1200 610 L1200 800 L0 800Z" fill="#2e114f"/>
      <path d="M0 670 C 300 620 560 710 860 670 C 1030 648 1140 664 1200 680 L1200 800 L0 800Z" fill="#14082e"/>
      <g stroke="#ffd08a" stroke-width="10" stroke-linecap="round" opacity=".45"><path d="M690 540h210"/><path d="M740 572h110"/><path d="M660 604h270"/></g>
      <g fill="#fff" opacity=".85"><circle cx="140" cy="110" r="3"/><circle cx="310" cy="72" r="2"/><circle cx="520" cy="150" r="2.5"/><circle cx="1030" cy="100" r="3"/><circle cx="1110" cy="230" r="2"/></g>
    `, `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1c0c46"/><stop offset=".5" stop-color="#87306f"/><stop offset="1" stop-color="#ffa25e"/></linearGradient><radialGradient id="sun"><stop stop-color="#fff6ca"/><stop offset="1" stop-color="#ff875c"/></radialGradient>`),

    'Mountain Morning.svg': img(`
      <rect width="1200" height="800" fill="url(#sky)"/>
      <circle cx="260" cy="210" r="88" fill="#fff7d6" opacity=".95"/>
      <path d="M0 610 L250 300 L420 490 L620 230 L850 530 L1010 340 L1200 600 L1200 800 L0 800Z" fill="#2b6f78"/>
      <path d="M250 300 L310 378 L270 372 L240 408 L206 366 L180 374Z" fill="#f8fafc" opacity=".9"/>
      <path d="M620 230 L700 332 L650 322 L616 366 L580 322 L550 334Z" fill="#f8fafc" opacity=".92"/>
      <path d="M0 690 C 280 610 520 730 780 670 C 980 624 1100 660 1200 680 L1200 800 L0 800Z" fill="#0f3d4a"/>
      <path d="M0 752 C 360 700 650 790 980 730 C 1080 712 1160 720 1200 734 L1200 800 L0 800Z" fill="#082c38"/>
      <g fill="#0b3440"><path d="M90 712l24-72 24 72z"/><path d="M128 720l18-54 18 54z"/><path d="M1020 704l28-86 28 86z"/><path d="M1070 712l20-62 20 62z"/></g>
      <g fill="#fff" opacity=".55"><ellipse cx="900" cy="160" rx="130" ry="20"/><ellipse cx="990" cy="190" rx="90" ry="14"/><ellipse cx="480" cy="120" rx="95" ry="15"/></g>
    `, `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0e3a5c"/><stop offset=".55" stop-color="#3d8f9c"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>`),

    'City After Dark.svg': img(`
      <rect width="1200" height="800" fill="url(#night)"/>
      <circle cx="920" cy="170" r="72" fill="#f8fafc" opacity=".92"/>
      <circle cx="950" cy="150" r="72" fill="#111a3b"/>
      <g fill="#fff"><circle cx="160" cy="110" r="2.4"/><circle cx="360" cy="80" r="2"/><circle cx="520" cy="160" r="2.6"/><circle cx="700" cy="90" r="1.8"/><circle cx="1080" cy="160" r="2.4"/><circle cx="1120" cy="70" r="1.8"/><circle cx="60" cy="240" r="1.8"/></g>
      <g fill="#0b1230"><rect x="40" y="390" width="150" height="410"/><rect x="210" y="300" width="120" height="500"/><rect x="350" y="430" width="140" height="370"/><rect x="510" y="250" width="150" height="550"/><rect x="680" y="370" width="110" height="430"/><rect x="810" y="310" width="160" height="490"/><rect x="990" y="420" width="100" height="380"/><rect x="1100" y="330" width="100" height="470"/></g>
      <g fill="#ffd166" opacity=".9">
        <rect x="64" y="420" width="20" height="14"/><rect x="100" y="420" width="20" height="14"/><rect x="136" y="456" width="20" height="14"/><rect x="64" y="500" width="20" height="14"/><rect x="136" y="540" width="20" height="14"/>
        <rect x="234" y="334" width="18" height="14"/><rect x="268" y="334" width="18" height="14"/><rect x="234" y="374" width="18" height="14"/><rect x="268" y="414" width="18" height="14"/><rect x="234" y="454" width="18" height="14"/>
        <rect x="378" y="460" width="20" height="14"/><rect x="418" y="500" width="20" height="14"/><rect x="378" y="544" width="20" height="14"/>
        <rect x="534" y="286" width="22" height="14"/><rect x="574" y="326" width="22" height="14"/><rect x="614" y="286" width="22" height="14"/><rect x="534" y="366" width="22" height="14"/><rect x="574" y="406" width="22" height="14"/><rect x="614" y="446" width="22" height="14"/>
        <rect x="704" y="404" width="18" height="14"/><rect x="738" y="444" width="18" height="14"/><rect x="704" y="486" width="18" height="14"/>
        <rect x="834" y="346" width="22" height="14"/><rect x="876" y="346" width="22" height="14"/><rect x="918" y="388" width="22" height="14"/><rect x="834" y="430" width="22" height="14"/><rect x="876" y="474" width="22" height="14"/>
      </g>
      <g fill="#5eead4" opacity=".8"><rect x="1132" y="370" width="20" height="12"/><rect x="1108" y="410" width="20" height="12"/><rect x="1132" y="452" width="20" height="12"/><rect x="1010" y="460" width="20" height="12"/><rect x="1040" y="506" width="20" height="12"/></g>
      <rect y="720" width="1200" height="80" fill="#060a1c"/>
      <g opacity=".35"><rect x="510" y="724" width="150" height="5" fill="#ff79c8"/><rect x="810" y="724" width="120" height="5" fill="#5eead4"/><rect x="64" y="724" width="120" height="5" fill="#ffd166"/></g>
    `, `<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#070b24"/><stop offset=".6" stop-color="#1d2360"/><stop offset="1" stop-color="#7b2d7d"/></linearGradient>`),

    'Geometry in Bloom.svg': img(`
      <rect width="1200" height="800" fill="#0d1024"/>
      <g filter="url(#b"><circle cx="400" cy="300" r="250" fill="#ff5fa2" opacity=".8"/><circle cx="800" cy="420" r="280" fill="#4f7dff" opacity=".8"/><circle cx="560" cy="610" r="230" fill="#2dd4bf" opacity=".72"/></g>
      <circle cx="610" cy="400" r="210" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>
      <circle cx="610" cy="400" r="270" fill="none" stroke="#fff" stroke-width="1.5" opacity=".28"/>
      <circle cx="610" cy="400" r="330" fill="none" stroke="#fff" stroke-width="1" opacity=".16"/>
      <g fill="#fff" opacity=".85"><circle cx="150" cy="130" r="4"/><circle cx="1030" cy="170" r="5"/><circle cx="980" cy="680" r="3"/><circle cx="220" cy="660" r="3"/><circle cx="820" cy="100" r="2.4"/></g>
    `, `<filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="65"/></filter>`)
  };

  const now = Date.now();
  const file = (kind, content, offset = 0) => ({ type: 'file', kind, content, created: now - offset, modified: now - offset });
  const folder = (offset = 0) => ({ type: 'folder', created: now - 90 * 864e5, modified: now - offset });

  function freshState() {
    const nodes = {
      '/Desktop': folder(1000),
      '/Desktop/Welcome.txt': file('text', `Welcome to NovaOS 11, Alex! 👋\n\nThis is your personal desktop, built to feel like a real PC right in your browser.\n\nWHAT'S INSIDE\n─────────────\n• File Explorer — create, rename, delete and restore files. Everything is saved automatically.\n• Nova Browser — real web search with DuckDuckGo instant answers, live Wikipedia results and a reader view for real websites.\n• Games — Minesweeper and 2048 are installed and ready to play.\n• Notepad & Paint — write notes and create art, then save them straight into your files.\n• Virtual Touchpad — press F2 or use the touchpad icon in the system tray.\n\nTRY THIS\n────────\n1. Double-click Nova Browser on the desktop.\n2. Search for "James Webb Space Telescope".\n3. Press the Windows-style Start button and explore every pinned app.\n\nEverything you create lives in this browser's local storage.\n`, 3600e3),
      '/Desktop/Keyboard Shortcuts.txt': file('text', `NovaOS keyboard shortcuts\n─────────────────────────\nF2            Toggle virtual touchpad mode\nEsc           Close menus, dialogs and flyouts\nCtrl+Alt+Del  Lock the computer\nEnter         Boot / sign in\nArrow keys    Navigate the boot menu\n\nInside apps\n───────────\nNotepad       Ctrl+S saves the current file\nCalculator    Type numbers and + - * / directly\n2048          Arrow keys or W A S D to slide tiles\nExplorer      F2 rename · Delete to recycle · Enter open\nPaint         Ctrl+Z undo\n\nTrackpad mode\n─────────────\nDrag on the pad to move the pointer. Tap once to click, twice to double-click.\nDrag with two fingers (or click Left click, then drag) to drag items.\nPress F2 again, or move your physical mouse, to leave trackpad mode.\n`, 2 * 864e5),
      '/Documents': folder(8 * 864e5),
      '/Documents/Getting Started.md': file('markdown', `# Getting started with NovaOS\n\nWelcome aboard! NovaOS is a complete desktop environment that runs entirely in your browser. No installation, no accounts, no waiting.\n\n## The essentials\n\n- **Start menu** — click the four-square logo in the taskbar to find every app.\n- **Windows** — drag title bars, resize from any edge or corner, double-click a title bar to maximize.\n- **Taskbar** — click running apps to minimize or restore them.\n- **Files** — everything you make is stored in the File Explorer and survives a refresh.\n\n## Make it yours\n\nOpen **Settings → Personalization** to change your wallpaper and accent colour. There are five hand-crafted wallpapers.\n\n## A little advice\n\n> The best way to learn a new computer is to poke around. You cannot break anything here — and if you do, Settings has a reset button.\n\nEnjoy your new PC!\n`, 6 * 3600e3),
      '/Documents/Lemon Pasta Recipe.txt': file('text', `LEMON & PARMESAN PASTA\nServes 2 · 20 minutes\n\nINGREDIENTS\n• 200 g spaghetti or linguine\n• 1 large lemon (zest + juice)\n• 40 g Parmesan, finely grated\n• 30 g butter\n• 1 clove garlic, minced\n• 100 ml reserved pasta water\n• Black pepper and fresh basil\n\nMETHOD\n1. Cook pasta in well-salted boiling water until al dente.\n2. Melt butter in a wide pan over medium heat. Add garlic for 30 seconds.\n3. Add lemon zest, juice and pasta water. Simmer for 1 minute.\n4. Toss in pasta and Parmesan until glossy. Season generously.\n5. Finish with basil and an extra squeeze of lemon.\n\nTip: Keep stirring — the starch in the pasta water makes the sauce creamy.\n`, 3 * 864e5),
      '/Documents/Travel Bucket List.md': file('markdown', `# Travel bucket list\n\n## This year\n- [ ] Watch the northern lights from Tromsø, Norway\n- [ ] Hike the Dolomites at sunrise\n- [ ] Take the night train from Vienna to Venice\n\n## Someday\n- [ ] Kyoto in cherry blossom season\n- [ ] Drive the Ring Road in Iceland\n- [ ] See a launch at Cape Canaveral\n- [ ] Dive the Great Barrier Reef\n\n## Little rules\n1. Always pack one book more than you think you need.\n2. Learn five words of the local language.\n3. Take the walking route.\n`, 2 * 864e5),
      '/Documents/Home Budget.csv': file('csv', `Category,Planned,Actual,Difference\nRent,1450,1450,0\nGroceries,420,396,24\nTransport,120,98,22\nUtilities,180,171,9\nInternet,55,55,0\nSubscriptions,45,38,7\nDining out,160,184,-24\nSavings,600,600,0\n`, 10 * 864e5),
      '/Documents/Meeting Notes.txt': file('text', `Project Nova — weekly sync\nTuesday, 10:00 · Notes by Alex\n\nATTENDEES\nMaya, Jordan, Priya, Alex\n\nAGENDA\n1. Desktop shell polish\n2. Browser reader mode\n3. Games launch checklist\n\nDECISIONS\n• Ship Minesweeper and 2048 in the first release.\n• Keep all user files on-device for privacy.\n• Reader view becomes the default for external pages.\n\nACTION ITEMS\n[ ] Alex — final wallpaper pass\n[ ] Priya — accessibility review\n[ ] Jordan — test touchpad mode on small screens\n\nNext meeting: Tuesday, 10:00\n`, 5 * 3600e3),
      '/Documents/Reading List.md': file('markdown', `# Reading list\n\n- *Project Hail Mary* — Andy Weir\n- *The Design of Everyday Things* — Don Norman\n- *A Short History of Nearly Everything* — Bill Bryson\n- *The Creative Act* — Rick Rubin\n- *Piranesi* — Susanna Clarke\n\n> A reader lives a thousand lives before he dies.\n`, 9 * 864e5),
      '/Downloads': folder(20 * 3600e3),
      '/Downloads/Nova Browser Guide.txt': file('text', `NOVA BROWSER — QUICK GUIDE\n\nSEARCH\nType a question in the address bar and press Enter. Nova Browser asks DuckDuckGo's Instant Answer API and Wikipedia's live search API, then builds a clean results page just for you.\n\nEngine picker\nChoose DuckDuckGo, Google, Bing, Brave or Wikipedia on the start page. The "Open full results" buttons take you to the real search engine in a new tab whenever you want the complete web.\n\nOPEN A WEBSITE\nEnter a domain such as wikipedia.org or example.com. Nova reads the page and displays a distraction-free version inside the browser. Click "Open original" to visit the live site.\n\nTABS\nUse + to open another tab. Click a tab to switch, middle-click or click × to close.\n\nPRIVACY\nSearches go directly from your browser to the APIs. NovaOS keeps no history on any server.\n`, 20 * 3600e3),
      '/Downloads/NovaOS 11 Release Notes.txt': file('text', `NOVAOS 11 · BUILD 26H2.2612\n\nNEW\n• NovaBoot 2.4 boot manager with system overview\n• Nova Browser live search and distraction-free reader\n• Virtual Touchpad with left/right click buttons\n• Five new handmade wallpapers\n\nIMPROVED\n• Window snapping and smoother resizing\n• File Explorer now remembers recent places\n• Minesweeper first-click safety\n\nFIXED\n• Clock now follows your local time zone\n`, 2 * 3600e3),
      '/Pictures': folder(4 * 864e5),
      '/Music': folder(30 * 864e5),
      '/Music/Read Me.txt': file('text', `Your music folder is ready.\n\nNovaOS does not bundle copyrighted tracks, but this folder is a real folder: any files you create or place here will show up in File Explorer. Try using Notepad to save a playlist!\n`, 30 * 864e5),
      '/Videos': folder(30 * 864e5),
      '/Videos/Read Me.txt': file('text', `No videos yet.\n\nThis folder is a quiet place for your future recordings. Paint can save PNG pictures to Pictures — give it a try!\n`, 30 * 864e5),
      '/Projects': folder(12 * 864e5),
      '/Projects/Portfolio/index.html': file('text', `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>Alex Morgan — Portfolio</title>\n  <link rel="stylesheet" href="styles.css">\n</head>\n<body>\n  <main>\n    <p class="eyebrow">Designer & developer</p>\n    <h1>Hi, I'm Alex.<br>I build calm, useful things.</h1>\n    <p>Welcome to my little corner of the internet. More coming soon.</p>\n  </main>\n</body>\n</html>\n`, 12 * 864e5),
      '/Projects/Portfolio/styles.css': file('text', `:root { color-scheme: dark; }\nbody {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  background: #071226;\n  color: #f8fafc;\n  font-family: system-ui, sans-serif;\n}\nmain { max-width: 640px; padding: 32px; }\n.eyebrow { color: #60a5fa; text-transform: uppercase; letter-spacing: .16em; }\nh1 { font-size: clamp(2.4rem, 7vw, 4.5rem); line-height: 1.05; }\n`, 12 * 864e5),
      '/Projects/ideas.txt': file('text', `PROJECT IDEAS\n\n1. A weather app that only tells you what to wear.\n2. A recipe box that scales every ingredient automatically.\n3. A pixel-art timer for focused work sessions.\n4. A daily playlist with one song for each hour.\n5. A photo diary with exactly one picture per day.\n`, 4 * 864e5)
    };
    Object.keys(pictures).forEach((name, i) => {
      nodes['/Pictures/' + name] = file('image', pictures[name], (i + 1) * 7200e3);
    });
    return {
      version: 1,
      nodes,
      recycle: [],
      settings: {
        wallpaper: 'aurora', accent: 'blue', reduceMotion: false, trackpadSensitivity: 1.4,
        engine: 'duckduckgo', brightness: 100, volume: 68, safeMode: false,
        toggles: { wifi: true, bluetooth: false, airplane: false }
      },
      games: { minesweeper: { best: {} }, game2048: { best: 0 } },
      notifications: []
    };
  }

  const helpers = {
    norm(p) {
      if (!p) return '/';
      let s = String(p).replace(/\\/g, '/').replace(/\/+/g, '/');
      if (s.length > 1) s = s.replace(/\/$/, '');
      return s.startsWith('/') ? s : '/' + s;
    },
    parent(p) { p = helpers.norm(p); if (p === '/') return '/'; const i = p.lastIndexOf('/'); return i <= 0 ? '/' : p.slice(0, i); },
    base(p) { p = helpers.norm(p); return p === '/' ? '' : p.slice(p.lastIndexOf('/') + 1); },
    join(dir, name) { dir = helpers.norm(dir); return (dir === '/' ? '' : dir) + '/' + name; },
    ext(name) { const i = name.lastIndexOf('.'); return i < 0 ? '' : name.slice(i + 1).toLowerCase(); },
    kindFromName(name) {
      const e = helpers.ext(name);
      if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(e)) return 'image';
      if (['md', 'markdown'].includes(e)) return 'markdown';
      if (['csv', 'tsv'].includes(e)) return 'csv';
      if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(e)) return 'audio';
      if (['mp4', 'webm', 'mov', 'mkv'].includes(e)) return 'video';
      if (['zip', 'rar', '7z', 'tar', 'gz'].includes(e)) return 'archive';
      if (e === 'pdf') return 'pdf';
      return 'text';
    }
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return freshState();
      const saved = JSON.parse(raw);
      const base = freshState();
      if (!saved || typeof saved !== 'object' || !saved.nodes) return base;
      const merged = Object.assign(base, saved);
      merged.settings = Object.assign(base.settings, saved.settings || {});
      merged.settings.toggles = Object.assign(base.settings.toggles, (saved.settings || {}).toggles || {});
      merged.games = Object.assign(base.games, saved.games || {});
      merged.games.minesweeper = Object.assign(base.games.minesweeper, (saved.games || {}).minesweeper || {});
      merged.recycle = Array.isArray(saved.recycle) ? saved.recycle : [];
      if (!merged.nodes['/Desktop'] || !merged.nodes['/Documents']) Object.assign(merged.nodes, base.nodes);
      return merged;
    } catch (e) {
      return freshState();
    }
  }

  const state = load();
  let saveTimer = null;
  let savingDisabled = false;
  function save() {
    if (savingDisabled) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (savingDisabled) return;
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage may be full or blocked */ }
    }, 80);
  }
  function saveNow() {
    if (savingDisabled) return;
    clearTimeout(saveTimer);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function emitChange() {
    try { document.dispatchEvent(new CustomEvent('nova-fs-changed')); } catch (e) {}
  }

  function uniquePath(dir, name) {
    const clean = (name || 'New folder').replace(/[\\/:*?"<>|]/g, '').trim() || 'New folder';
    let p = helpers.join(dir, clean);
    if (!state.nodes[p]) return p;
    const dot = clean.lastIndexOf('.');
    const stem = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot) : '';
    let i = 2;
    while (state.nodes[p]) p = helpers.join(dir, `${stem} (${i++})${ext}`);
    return p;
  }

  const fs = {
    get(p) { return state.nodes[helpers.norm(p)] || null; },
    exists(p) { return !!state.nodes[helpers.norm(p)]; },
    children(dir) {
      const d = helpers.norm(dir);
      const prefix = d === '/' ? '/' : d + '/';
      return Object.keys(state.nodes)
        .filter((p) => p !== d && p.startsWith(prefix) && !state.nodes[p].trashed && p.slice(prefix.length).indexOf('/') === -1)
        .map((p) => Object.assign({ path: p, name: helpers.base(p) }, state.nodes[p]));
    },
    ensureFolder(path) {
      const parts = helpers.norm(path).split('/').filter(Boolean);
      let cur = '';
      parts.forEach((part) => {
        cur += '/' + part;
        if (!state.nodes[cur]) { state.nodes[cur] = { type: 'folder', created: Date.now(), modified: Date.now() }; save(); }
      });
    },
    createFolder(dir, name) {
      const p = uniquePath(dir, name || 'New folder');
      state.nodes[p] = { type: 'folder', created: Date.now(), modified: Date.now() };
      save(); emitChange();
      return p;
    },
    createFile(dir, name, kind, content) {
      const p = uniquePath(dir, name || 'New file.txt');
      state.nodes[p] = { type: 'file', kind: kind || helpers.kindFromName(p), content: content == null ? '' : content, created: Date.now(), modified: Date.now() };
      save(); emitChange();
      return p;
    },
    writeFile(path, content, saveNowFlag) {
      const p = helpers.norm(path);
      const n = state.nodes[p];
      if (!n) return false;
      n.content = content;
      n.modified = Date.now();
      if (n.kind === 'image' && /^data:image\/png/.test(content)) n.kind = 'image';
      saveNowFlag ? saveNow() : save();
      emitChange();
      return true;
    },
    rename(path, newName) {
      const p = helpers.norm(path);
      const n = state.nodes[p];
      if (!n) return p;
      const clean = (newName || '').replace(/[\\/:*?"<>|]/g, '').trim();
      if (!clean) return p;
      const parent = helpers.parent(p);
      const np = uniquePath(parent, clean);
      if (np === p) return p;
      const prefix = p + '/';
      const moves = Object.keys(state.nodes).filter((k) => k === p || k.startsWith(prefix)).sort((a, b) => a.length - b.length);
      moves.forEach((k) => {
        const nk = np + k.slice(p.length);
        state.nodes[nk] = state.nodes[k];
        delete state.nodes[k];
      });
      if (n.type === 'file' && n.kind !== 'image') {
        const k = helpers.kindFromName(clean);
        if (k !== 'text' || n.kind !== 'pdf') n.kind = k;
      }
      state.nodes[np].modified = Date.now();
      save(); emitChange();
      return np;
    },
    trash(path) {
      const p = helpers.norm(path);
      const parent = helpers.parent(p);
      const prefix = p + '/';
      const keys = Object.keys(state.nodes).filter((k) => k === p || k.startsWith(prefix));
      if (!keys.length) return null;
      const batch = { id: 'r' + Date.now() + Math.floor(Math.random() * 999), root: p, name: helpers.base(p), parent, deletedAt: Date.now(), entries: {} };
      keys.forEach((k) => { batch.entries[k] = state.nodes[k]; delete state.nodes[k]; });
      state.recycle.unshift(batch);
      state.recycle = state.recycle.slice(0, 60);
      save(); emitChange();
      return batch;
    },
    restore(id) {
      const i = state.recycle.findIndex((r) => r.id === id);
      if (i < 0) return null;
      const batch = state.recycle[i];
      const origParent = batch.parent;
      const parent = state.nodes[origParent] && state.nodes[origParent].type === 'folder' ? origParent : '/Documents';
      const target = uniquePath(parent, batch.name);
      Object.keys(batch.entries).forEach((k) => {
        const nk = target + k.slice(batch.root.length);
        state.nodes[nk] = batch.entries[k];
      });
      state.recycle.splice(i, 1);
      save(); emitChange();
      return target;
    },
    deleteForever(id) {
      const i = state.recycle.findIndex((r) => r.id === id);
      if (i >= 0) { state.recycle.splice(i, 1); save(); emitChange(); }
    },
    emptyRecycle() { state.recycle = []; save(); emitChange(); },
    move(oldPath, newDir) {
      const p = helpers.norm(oldPath), d = helpers.norm(newDir);
      if (d === p || d.startsWith(p + '/')) return p;
      const np = uniquePath(d, helpers.base(p));
      if (np === p) return p;
      const prefix = p + '/';
      Object.keys(state.nodes).filter((k) => k === p || k.startsWith(prefix)).sort((a, b) => a.length - b.length).forEach((k) => {
        state.nodes[np + k.slice(p.length)] = state.nodes[k];
        delete state.nodes[k];
      });
      save(); emitChange();
      return np;
    },
    stats() {
      const keys = Object.keys(state.nodes);
      const files = keys.filter((k) => state.nodes[k].type === 'file').length;
      const folders = keys.filter((k) => state.nodes[k].type === 'folder').length;
      let bytes = 0;
      keys.forEach((k) => { const n = state.nodes[k]; if (n.type === 'file') bytes += (n.content || '').length; });
      return { files, folders, bytes };
    }
  };

  N.store = { KEY, state, save, saveNow, load, freshState, disableSaving() { savingDisabled = true; clearTimeout(saveTimer); } };
  N.fs = fs;
  N.path = helpers;
})();
