/* File Explorer and Photos apps. */
(function () {
  'use strict';
  const N = window.Nova;
  const { $, esc, path: P, fs } = N;
  const state = N.store.state;

  const fmtBytes = (b) => {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  };
  const fmtDate = (ts) => new Date(ts || Date.now()).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  N.fmtBytes = fmtBytes;

  N.registerApp({
    id: 'explorer',
    name: 'File Explorer',
    icon: 'explorer',
    desc: 'Browse, create and organize your files',
    keywords: 'files folders documents this pc computer recycle bin',
    width: 1000, height: 640, minW: 640, minH: 440, singleton: true,
    mount(api) {
      const payload = api.payload || {};
      let loc0 = payload.recycle ? '#recycle' : (payload.cwd || '/');
      const st = {
        loc: loc0, hist: [loc0], hi: 0, selected: null, query: '',
        view: localStorage.getItem('nova.explorer.view') || 'grid'
      };
      const sidebar = [
        { loc: '/', label: 'This PC', glyph: 'monitor' },
        { loc: '/Desktop', label: 'Desktop' },
        { loc: '/Documents', label: 'Documents' },
        { loc: '/Downloads', label: 'Downloads' },
        { loc: '/Pictures', label: 'Pictures' },
        { loc: '/Music', label: 'Music' },
        { loc: '/Videos', label: 'Videos' },
        { loc: '/Projects', label: 'Projects' },
        { loc: '#recycle', label: 'Recycle Bin', recycle: true }
      ];

      api.content.innerHTML = `
        <div class="explorer">
          <div class="ex-top">
            <div class="ex-nav">
              <button class="icon-btn" data-ex="back" type="button" title="Back" aria-label="Back">${N.icon('back', 17)}</button>
              <button class="icon-btn" data-ex="forward" type="button" title="Forward" aria-label="Forward">${N.icon('forward', 17)}</button>
              <button class="icon-btn" data-ex="up" type="button" title="Up one level" aria-label="Up">${N.icon('up', 17)}</button>
              <button class="icon-btn" data-ex="refresh" type="button" title="Refresh" aria-label="Refresh">${N.icon('reload', 16)}</button>
            </div>
            <div class="ex-address" id="exAddress" aria-label="Address"></div>
            <label class="ex-search"><span data-ex-search-icon></span><input id="exSearch" type="text" placeholder="Search" autocomplete="off" spellcheck="false" aria-label="Search files"></label>
          </div>
          <div class="ex-toolbar">
            <button class="ex-tool" data-act="new-folder" type="button"><span data-tool-icon="folderPlus"></span><span>New folder</span></button>
            <button class="ex-tool" data-act="new-file" type="button"><span data-tool-icon="filePlus"></span><span>New file</span></button>
            <span class="ex-divider"></span>
            <button class="ex-tool" data-act="rename" type="button"><span data-tool-icon="pencil"></span><span>Rename</span></button>
            <button class="ex-tool" data-act="delete" type="button"><span data-tool-icon="trash"></span><span>Delete</span></button>
            <button class="ex-tool recycle-only" data-act="restore" type="button"><span data-tool-icon="undo"></span><span>Restore</span></button>
            <button class="ex-tool recycle-only" data-act="empty" type="button"><span data-tool-icon="trash"></span><span>Empty bin</span></button>
            <span class="ex-spacer"></span>
            <button class="ex-tool ex-view-btn" data-act="view" type="button" title="Change view"><span id="exViewIcon"></span><span id="exViewLabel">List</span></button>
          </div>
          <div class="ex-main">
            <aside class="ex-sidebar" aria-label="Places">
              <div class="ex-side-title">Quick access</div>
              ${sidebar.map((s) => `<button class="ex-side-item" data-loc="${s.loc}" type="button">${s.glyph ? N.icon(s.glyph, 18) : s.recycle ? N.appIcon('recyclebin', 19) : N.fileIcon({ type: 'folder' }, 19)}<span>${s.label}</span></button>`).join('')}
            </aside>
            <section class="ex-pane">
              <div class="ex-content" id="exContent" tabindex="0" aria-label="Files"></div>
            </section>
          </div>
          <footer class="ex-status"><span id="exStatus"></span><span id="exStorage"></span></footer>
        </div>`;

      const root = $('.explorer', api.content);
      const content = $('#exContent', root);
      const searchInput = $('#exSearch', root);
      $('[data-ex-search-icon]', root).innerHTML = N.icon('search', 16);
      root.querySelectorAll('[data-tool-icon]').forEach((el) => { el.innerHTML = N.icon(el.dataset.toolIcon, 15); });

      const isRecycle = () => st.loc === '#recycle';
      const curDir = () => st.loc;

      function locationLabel(loc) {
        if (loc === '#recycle') return 'Recycle Bin';
        return loc === '/' ? 'This PC' : P.base(loc);
      }

      function getItems() {
        if (isRecycle()) {
          return state.recycle.map((r) => {
            const rootNode = r.entries[r.root];
            return {
              recycle: true, id: r.id, name: r.name, path: r.root,
              isFolder: rootNode && rootNode.type === 'folder',
              entryCount: Object.keys(r.entries).length,
              modified: r.deletedAt, size: rootNode && rootNode.type === 'file' ? (rootNode.content || '').length : 0,
              originalParent: r.parent
            };
          });
        }
        let items = fs.children(st.loc).map((n) => Object.assign({ recycle: false }, n));
        const q = st.query.trim().toLowerCase();
        if (q) items = items.filter((n) => n.name.toLowerCase().includes(q));
        items.sort((a, b) => {
          const af = a.type === 'folder' ? 0 : 1, bf = b.type === 'folder' ? 0 : 1;
          if (af !== bf) return af - bf;
          return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        });
        return items;
      }

      function fileIconFor(item, size) {
        if (item.recycle) return item.isFolder ? N.fileIcon({ type: 'folder' }, size) : N.fileIcon({ type: 'file', kind: 'text' }, size);
        return N.fileIcon(item, size);
      }

      function describe(item) {
        if (item.recycle) return item.isFolder ? 'Folder' : fmtBytes(item.size);
        if (item.type === 'folder') return 'Folder';
        return fmtBytes((item.content || '').length);
      }

      function updateChrome() {
        // Address bar
        const addr = $('#exAddress', root);
        if (isRecycle()) {
          addr.innerHTML = `<span class="addr-part current">${N.appIcon('recyclebin', 17)}<span>Recycle Bin</span></span>`;
        } else {
          const parts = st.loc === '/' ? [] : st.loc.split('/').filter(Boolean);
          let acc = '', html = `<button class="addr-part ${parts.length ? '' : 'current'}" data-go="/" type="button">${N.icon('monitor', 15)}<span>This PC</span></button>`;
          parts.forEach((part, i) => {
            acc += '/' + part;
            const isLast = i === parts.length - 1;
            html += `<span class="addr-sep">${N.icon('chevronRight', 12)}</span><button class="addr-part ${isLast ? 'current' : ''}" data-go="${esc(acc)}" type="button">${esc(part)}</button>`;
          });
          addr.innerHTML = html;
        }
        // Nav buttons
        $('[data-ex="back"]', root).disabled = st.hi <= 0;
        $('[data-ex="forward"]', root).disabled = st.hi >= st.hist.length - 1;
        $('[data-ex="up"]', root).disabled = false;
        // Sidebar active
        root.querySelectorAll('.ex-side-item').forEach((b) => b.classList.toggle('active', b.dataset.loc === st.loc));
        // View button
        $('#exViewIcon', root).innerHTML = N.icon(st.view === 'grid' ? 'list' : 'grid', 15);
        $('#exViewLabel', root).textContent = st.view === 'grid' ? 'List' : 'Grid';
        // Toolbar enablement
        const sel = !!st.selected;
        root.querySelector('[data-act="new-folder"]').disabled = isRecycle();
        root.querySelector('[data-act="new-file"]').disabled = isRecycle();
        root.querySelector('[data-act="rename"]').disabled = !sel || isRecycle();
        const delBtn = root.querySelector('[data-act="delete"]');
        delBtn.disabled = !sel;
        delBtn.querySelector('span:last-child').textContent = isRecycle() ? 'Delete forever' : 'Delete';
        const restoreBtn = root.querySelector('[data-act="restore"]');
        restoreBtn.disabled = !sel || !isRecycle();
        restoreBtn.classList.toggle('show-inline', isRecycle());
        root.querySelector('[data-act="empty"]').disabled = !isRecycle() || !state.recycle.length;
        root.querySelector('[data-act="empty"]').classList.toggle('show-inline', isRecycle());
        searchInput.disabled = isRecycle();
        if (isRecycle()) { searchInput.value = ''; st.query = ''; }
      }

      function updateStatus(count) {
        const stEl = $('#exStatus', root);
        if (stEl) stEl.textContent = `${count} item${count === 1 ? '' : 's'}${st.selected ? ' · 1 selected' : ''}`;
        const stats = fs.stats();
        const total = 5 * 1024 * 1024 * 1024;
        const pct = Math.min(3, (stats.bytes / total) * 100);
        const sEl = $('#exStorage', root);
        if (sEl) sEl.innerHTML = `<span class="storage-track"><i style="width:${Math.max(2, pct * 6)}%"></i></span><span>${fmtBytes(stats.bytes)} used of 5 GB</span>`;
      }

      function renderContent() {
        const items = getItems();
        if (st.selected && !items.some((i) => (i.recycle ? i.id : i.path) === st.selected)) st.selected = null;
        if (!items.length) {
          const empty = isRecycle()
            ? { art: N.appIcon('recyclebin', 56), title: 'Recycle Bin is empty', text: 'Files you delete will appear here, ready to be restored.' }
            : st.query ? { art: `<span class="empty-glyph">${N.icon('search', 34)}</span>`, title: 'No matching items', text: `Nothing in this folder matches “${esc(st.query)}”.` }
            : { art: `<span class="empty-folder">${N.fileIcon({ type: 'folder' }, 64)}</span>`, title: 'This folder is empty', text: 'Use New folder or New file on the toolbar to add something here.' };
          content.className = 'ex-content empty-state';
          content.innerHTML = `<div class="ex-empty"><div class="ex-empty-art">${empty.art}</div><h3>${empty.title}</h3><p>${empty.text}</p></div>`;
          updateChrome(); updateStatus(0);
          return;
        }
        content.className = 'ex-content ' + st.view;
        if (st.view === 'grid') {
          content.innerHTML = items.map((it) => {
            const key = it.recycle ? it.id : it.path;
            return `<div class="ex-item grid-item ${st.selected === key ? 'selected' : ''}" data-key="${esc(key)}" tabindex="-1" title="${esc(it.name)}">
              <span class="ex-art">${fileIconFor(it, 46)}</span>
              <span class="ex-name">${esc(it.name)}</span>
              <span class="ex-sub">${it.recycle ? 'Deleted ' + N.timeAgo(it.modified) : it.type === 'folder' ? '' : esc(describe(it))}</span>
            </div>`;
          }).join('');
        } else {
          content.innerHTML = `<div class="ex-list-head"><span>Name</span><span>Modified</span><span>Type</span><span>Size</span></div>` + items.map((it) => {
            const key = it.recycle ? it.id : it.path;
            const type = it.recycle ? (it.isFolder ? 'Folder' : 'File') + ' · deleted' : it.type === 'folder' ? 'Folder' : (it.kind === 'text' ? 'Text' : it.kind.charAt(0).toUpperCase() + it.kind.slice(1)) + ' file';
            return `<div class="ex-item list-item ${st.selected === key ? 'selected' : ''}" data-key="${esc(key)}" tabindex="-1" title="${esc(it.name)}">
              <span class="ex-name-cell"><span class="ex-art">${fileIconFor(it, 25)}</span><span class="ex-name">${esc(it.name)}</span></span>
              <span class="ex-meta">${fmtDate(it.modified)}</span>
              <span class="ex-meta">${esc(type)}</span>
              <span class="ex-meta">${esc(describe(it))}</span>
            </div>`;
          }).join('');
        }
        updateChrome();
        updateStatus(items.length);
      }

      function navigate(loc, push = true) {
        if (push && loc !== st.loc) {
          st.hist = st.hist.slice(0, st.hi + 1);
          st.hist.push(loc);
          st.hi = st.hist.length - 1;
        }
        st.loc = loc;
        st.selected = null;
        st.query = '';
        searchInput.value = '';
        renderContent();
      }

      function selectKey(key) {
        st.selected = key;
        content.querySelectorAll('.ex-item').forEach((el) => el.classList.toggle('selected', el.dataset.key === key));
        updateChrome();
        updateStatus(getItems().length);
      }

      function findItem(key) { return getItems().find((i) => (i.recycle ? i.id : i.path) === key); }

      function activateKey(key) {
        if (isRecycle()) { N.ui.notify('Item is in the Recycle Bin', 'Restore it first to open it.', { icon: 'info', timeout: 2400 }); return; }
        N.openFile(key);
      }

      async function newFolder() {
        if (isRecycle()) return;
        const name = await N.ui.prompt('New folder', { label: 'Folder name', value: 'New folder', okText: 'Create' });
        if (!name) return;
        const p = fs.createFolder(st.loc, name);
        st.selected = p; renderContent();
      }
      async function newFile() {
        if (isRecycle()) return;
        const name = await N.ui.prompt('New file', { label: 'File name', value: 'New document.txt', placeholder: 'e.g. notes.txt', okText: 'Create' });
        if (!name) return;
        const finalName = /\.[a-z0-9]+$/i.test(name) ? name : name + '.txt';
        const p = fs.createFile(st.loc, finalName, P.kindFromName(finalName), '');
        st.selected = p; renderContent();
      }
      async function renameSelected() {
        if (!st.selected || isRecycle()) return;
        const old = st.selected, node = fs.get(old);
        if (!node) return;
        const name = await N.ui.prompt('Rename', { label: 'New name', value: P.base(old), okText: 'Rename' });
        if (!name) return;
        const np = fs.rename(old, name);
        st.selected = np; renderContent();
      }
      async function deleteSelected() {
        if (!st.selected) return;
        if (isRecycle()) {
          const id = st.selected;
          const rec = state.recycle.find((r) => r.id === id);
          if (!rec) return;
          const ok = await N.ui.confirm('Delete permanently?', `“${rec.name}” will be permanently deleted. This can't be undone.`, { okText: 'Delete forever', danger: true, icon: 'trash' });
          if (!ok) return;
          fs.deleteForever(id); st.selected = null; renderContent();
        } else {
          const old = st.selected, name = P.base(old);
          const ok = await N.ui.confirm('Move to Recycle Bin?', `“${name}” will be moved to the Recycle Bin. You can restore it later.`, { okText: 'Move to Recycle Bin', icon: 'trash' });
          if (!ok) return;
          fs.trash(old); st.selected = null; renderContent();
        }
      }
      async function restoreSelected() {
        if (!isRecycle() || !st.selected) return;
        const target = fs.restore(st.selected);
        if (target) N.ui.notify('Restored', `${P.base(target)} was restored to ${P.parent(target)}.`, { app: 'explorer', timeout: 3200 });
        st.selected = null; renderContent();
      }
      async function emptyRecycle() {
        if (!state.recycle.length) return;
        const ok = await N.ui.confirm('Empty Recycle Bin?', `Permanently delete all ${state.recycle.length} item${state.recycle.length === 1 ? '' : 's'} in the Recycle Bin?`, { okText: 'Empty Recycle Bin', danger: true, icon: 'trash' });
        if (!ok) return;
        fs.emptyRecycle(); st.selected = null; renderContent();
      }

      function itemMenu(item, x, y) {
        if (item.recycle) {
          N.ui.contextMenu(x, y, [
            { label: 'Restore', icon: 'undo', action: () => { st.selected = item.id; restoreSelected(); } },
            { label: 'Delete permanently', icon: 'trash', danger: true, action: () => { st.selected = item.id; deleteSelected(); } }
          ]);
        } else {
          N.ui.contextMenu(x, y, [
            { label: 'Open', icon: 'open', action: () => activateKey(item.path) },
            { label: N.openApp ? 'Open with ' + (item.type === 'folder' ? 'File Explorer' : item.kind === 'image' ? 'Photos' : 'Notepad') : 'Open', icon: 'arrowUpRight', action: () => activateKey(item.path) },
            { separator: true },
            { label: 'Rename', icon: 'pencil', shortcut: 'F2', action: () => { st.selected = item.path; renameSelected(); } },
            { label: 'Delete', icon: 'trash', shortcut: 'Del', danger: true, action: () => { st.selected = item.path; deleteSelected(); } },
            { separator: true },
            { label: 'Copy path', icon: 'copy', action: () => { try { navigator.clipboard && navigator.clipboard.writeText(item.path); } catch (e) {} N.ui.notify('Path copied', item.path, { icon: 'copy', timeout: 2000 }); } }
          ]);
        }
      }

      // ── listeners ──
      root.addEventListener('click', (e) => {
        const exBtn = e.target.closest('[data-ex]');
        if (exBtn) {
          const act = exBtn.dataset.ex;
          if (act === 'back' && st.hi > 0) { st.hi--; navigate(st.hist[st.hi], false); }
          else if (act === 'forward' && st.hi < st.hist.length - 1) { st.hi++; navigate(st.hist[st.hi], false); }
          else if (act === 'up') {
            if (isRecycle()) navigate('/');
            else if (st.loc !== '/') navigate(P.parent(st.loc));
          } else if (act === 'refresh') renderContent();
          return;
        }
        const go = e.target.closest('[data-go]');
        if (go) { navigate(go.dataset.go); return; }
        const side = e.target.closest('[data-loc]');
        if (side) { navigate(side.dataset.loc); return; }
        const actBtn = e.target.closest('[data-act]');
        if (actBtn) {
          const act = actBtn.dataset.act;
          if (act === 'new-folder') newFolder();
          else if (act === 'new-file') newFile();
          else if (act === 'rename') renameSelected();
          else if (act === 'delete') deleteSelected();
          else if (act === 'restore') restoreSelected();
          else if (act === 'empty') emptyRecycle();
          else if (act === 'view') {
            st.view = st.view === 'grid' ? 'list' : 'grid';
            try { localStorage.setItem('nova.explorer.view', st.view); } catch (err) {}
            renderContent();
          }
          return;
        }
        const item = e.target.closest('.ex-item');
        if (item) { selectKey(item.dataset.key); content.focus({ preventScroll: true }); return; }
      });

      content.addEventListener('dblclick', (e) => {
        const item = e.target.closest('.ex-item');
        if (item) activateKey(item.dataset.key);
      });

      content.addEventListener('contextmenu', (e) => {
        const item = e.target.closest('.ex-item');
        if (item) {
          e.preventDefault();
          const data = findItem(item.dataset.key);
          selectKey(item.dataset.key);
          if (data) itemMenu(data, e.clientX, e.clientY);
        } else if (!isRecycle()) {
          e.preventDefault();
          N.ui.contextMenu(e.clientX, e.clientY, [
            { label: 'New folder', icon: 'folderPlus', action: newFolder },
            { label: 'New text document', icon: 'filePlus', action: newFile },
            { separator: true },
            { label: 'Refresh', icon: 'reload', action: renderContent },
            { label: 'Switch view', icon: 'grid', action: () => { st.view = st.view === 'grid' ? 'list' : 'grid'; renderContent(); } }
          ]);
        }
      });

      content.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && st.selected) { e.preventDefault(); activateKey(st.selected); }
        else if (e.key === 'F2' && st.selected && !isRecycle()) { e.preventDefault(); renameSelected(); }
        else if (e.key === 'Delete' && st.selected) { e.preventDefault(); deleteSelected(); }
        else if (e.key === 'Escape') { st.selected = null; content.querySelectorAll('.ex-item').forEach((el) => el.classList.remove('selected')); updateChrome(); updateStatus(getItems().length); }
      });

      searchInput.addEventListener('input', () => { st.query = searchInput.value; st.selected = null; renderContent(); });

      const onFsChange = () => {
        if (!root.isConnected) return;
        if (document.activeElement === searchInput) return;
        renderContent();
      };
      document.addEventListener('nova-fs-changed', onFsChange);
      api.onClose(() => document.removeEventListener('nova-fs-changed', onFsChange));

      api.onPayload((p) => {
        if (!p) return;
        if (p.recycle) navigate('#recycle');
        else if (p.cwd) navigate(p.cwd);
      });

      renderContent();
    }
  });

  /* ────────────────────────── Photos ────────────────────────── */
  N.registerApp({
    id: 'photos',
    name: 'Photos',
    icon: 'photos',
    desc: 'View pictures from your library',
    keywords: 'gallery images pictures viewer',
    width: 920, height: 640, minW: 520, minH: 420, singleton: true,
    mount(api) {
      let zoom = 'fit';
      let paths = [], index = 0;
      api.content.innerHTML = `
        <div class="photos-app" tabindex="-1">
          <header class="photos-bar">
            <div class="photos-title"><span class="photos-name">Photos</span><small class="photos-sub"></small></div>
            <div class="photos-actions">
              <button class="icon-btn" data-ph="prev" type="button" title="Previous (←)" aria-label="Previous photo">${N.icon('chevronLeft', 18)}</button>
              <button class="icon-btn" data-ph="next" type="button" title="Next (→)" aria-label="Next photo">${N.icon('chevronRight', 18)}</button>
              <button class="soft-btn" data-ph="zoom" type="button">${N.icon('search', 15)}<span>Actual size</span></button>
            </div>
          </header>
          <div class="photos-stage"><div class="photos-frame"><img alt="Photo" draggable="false"></div></div>
          <footer class="photos-foot">
            <div class="photos-strip"></div>
            <div class="photos-info"></div>
          </footer>
        </div>`;
      const root = $('.photos-app', api.content);

      function collect(prefer) {
        const list = fs.children('/Pictures').filter((n) => n.type === 'file' && n.kind === 'image').sort((a, b) => a.name.localeCompare(b.name));
        if (prefer && !list.some((n) => n.path === prefer) && fs.get(prefer)) {
          const p = prefer.startsWith('/Pictures/') ? prefer : null;
          if (!p) list.unshift(Object.assign({ path: prefer, name: P.base(prefer) }, fs.get(prefer)));
        }
        paths = list.map((n) => n.path);
        return list;
      }

      function show(path, rebuild) {
        const list = rebuild ? collect(path) : paths.map((p) => Object.assign({ path: p, name: P.base(p) }, fs.get(p))).filter((n) => n.content);
        if (!list.length) {
          index = 0;
          root.querySelector('.photos-frame').innerHTML = `<div class="photos-empty">${N.appIcon('photos', 58)}<h3>No photos yet</h3><p>Open Paint and save a masterpiece to Pictures — it will show up here.</p></div>`;
          root.querySelector('.photos-strip').innerHTML = '';
          root.querySelector('.photos-sub').textContent = 'Library is empty';
          root.querySelector('.photos-info').textContent = '';
          root.querySelectorAll('[data-ph]').forEach((b) => { b.disabled = true; });
          api.setTitle('Photos');
          return;
        }
        let i = list.findIndex((n) => n.path === path);
        if (i < 0) i = 0;
        index = i;
        const node = list[i];
        const img = root.querySelector('.photos-frame img');
        const frame = root.querySelector('.photos-frame');
        if (!img) {
          frame.innerHTML = '<img alt="Photo" draggable="false">';
        }
        const image = root.querySelector('.photos-frame img');
        image.style.display = '';
        image.classList.toggle('actual', zoom === 'actual');
        image.onload = () => {
          root.querySelector('.photos-info').innerHTML = `<span>${esc(node.name)}</span><span>${image.naturalWidth} × ${image.naturalHeight}</span><span>${fmtBytes((node.content || '').length)}</span><span>${fmtDate(node.modified)}</span>`;
        };
        image.onerror = () => {
          root.querySelector('.photos-info').innerHTML = `<span>${esc(node.name)}</span><span>Preview unavailable</span>`;
        };
        image.src = node.content;
        image.alt = node.name;
        root.querySelector('.photos-name').textContent = node.name;
        root.querySelector('.photos-sub').textContent = `${i + 1} of ${list.length} · Pictures`;
        const oldEmpty = frame.querySelector('.photos-empty'); if (oldEmpty) oldEmpty.remove();
        root.querySelector('.photos-strip').innerHTML = list.map((n, k) => `<button class="photos-thumb ${k === i ? 'active' : ''}" data-idx="${k}" type="button" title="${esc(n.name)}"><img src="${n.content}" alt="" draggable="false"></button>`).join('');
        root.querySelectorAll('[data-ph]').forEach((b) => { b.disabled = false; });
        api.setTitle(node.name + ' — Photos');
        api.onResize && api.onResize();
      }
      const refresh = () => show(index < paths.length ? paths[index] : null, false);

      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ph]');
        if (btn) {
          const act = btn.dataset.ph;
          if (act === 'prev') { index = (index - 1 + paths.length) % paths.length; show(paths[index], false); }
          else if (act === 'next') { index = (index + 1) % paths.length; show(paths[index], false); }
          else if (act === 'zoom') {
            zoom = zoom === 'fit' ? 'actual' : 'fit';
            btn.querySelector('span').textContent = zoom === 'fit' ? 'Actual size' : 'Fit to window';
            refresh();
          }
          return;
        }
        const thumb = e.target.closest('.photos-thumb');
        if (thumb) show(paths[Number(thumb.dataset.idx)], false);
      });
      root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' && paths.length) { e.preventDefault(); index = (index - 1 + paths.length) % paths.length; show(paths[index], false); }
        else if (e.key === 'ArrowRight' && paths.length) { e.preventDefault(); index = (index + 1) % paths.length; show(paths[index], false); }
      });
      const onFs = () => { if (root.isConnected) show(paths[index], true); };
      document.addEventListener('nova-fs-changed', onFs);
      api.onClose(() => document.removeEventListener('nova-fs-changed', onFs));
      api.onPayload((p) => { if (p && p.path) show(p.path, true); });

      const start = api.payload && api.payload.path;
      collect(start);
      show(start || paths[0], false);
      setTimeout(() => root.focus({ preventScroll: true }), 60);
    }
  });
})();
