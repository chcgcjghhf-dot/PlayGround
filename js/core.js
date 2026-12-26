/* NovaOS core: window manager, taskbar, Start menu, flyouts, dialogs, notifications. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  N.$ = $; N.$$ = $$; N.esc = esc;

  const state = N.store.state;
  const fs = N.fs;
  const apps = {};
  const appOrder = ['explorer', 'browser', 'minesweeper', 'game2048', 'notepad', 'paint', 'photos', 'calculator', 'terminal', 'settings'];
  const pinned = ['explorer', 'browser', 'minesweeper', 'game2048', 'notepad', 'paint'];
  const desktopItems = [
    { app: 'explorer', label: 'This PC', icon: 'pc' },
    { app: 'browser', label: 'Nova Browser', icon: 'browser' },
    { app: 'minesweeper', label: 'Minesweeper', icon: 'minesweeper' },
    { app: 'game2048', label: '2048', icon: 'game2048' },
    { app: 'notepad', label: 'Notepad', icon: 'notepad' },
    { app: 'paint', label: 'Paint', icon: 'paint' },
    { app: 'terminal', label: 'Terminal', icon: 'terminal' },
    { special: 'recycle', label: 'Recycle Bin', icon: 'recyclebin' }
  ];

  const accents = {
    blue: { name: 'Nova Blue', a: '#4f8cff', b: '#7c5cff', rgb: '79,140,255' },
    violet: { name: 'Ultraviolet', a: '#9b6dff', b: '#ec6bff', rgb: '155,109,255' },
    teal: { name: 'Lagoon', a: '#19c7b7', b: '#3b9dff', rgb: '25,199,183' },
    pink: { name: 'Rosewood', a: '#ff5fa2', b: '#ff8f6b', rgb: '255,95,162' },
    amber: { name: 'Golden Hour', a: '#f5a524', b: '#ff6b57', rgb: '245,165,36' }
  };
  N.accents = accents;

  N.registerApp = function (def) {
    apps[def.id] = def;
  };
  function orderedApps() {
    return appOrder.map((id) => apps[id]).filter(Boolean);
  }
  N.orderedApps = orderedApps;

  /* ────────────────────────── settings ────────────────────────── */
  function applySettings() {
    const s = state.settings;
    const wp = N.wallpapers[s.wallpaper] || N.wallpapers.aurora;
    const wpEl = $('#wallpaper'), lockWp = $('#lockWallpaper');
    if (wpEl) wpEl.style.backgroundImage = wp.css;
    if (lockWp) lockWp.style.backgroundImage = wp.css;
    document.body.dataset.wallpaper = s.wallpaper || 'aurora';
    const a = accents[s.accent] || accents.blue;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', a.a);
    rootStyle.setProperty('--accent-2', a.b);
    rootStyle.setProperty('--accent-rgb', a.rgb);
    document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
    document.body.classList.toggle('safe-mode', !!s.safeMode || !!(N.os && N.os.safeBoot));
    const dim = Math.max(0, Math.min(0.4, (100 - (s.brightness == null ? 100 : s.brightness)) / 170));
    const bl = $('#brightnessLayer');
    if (bl) bl.style.opacity = String(dim);
    const bSlider = $('#brightnessSlider');
    if (bSlider) { bSlider.value = s.brightness == null ? 100 : s.brightness; $('#brightnessValue').textContent = (s.brightness == null ? 100 : s.brightness) + '%'; }
    const vSlider = $('#volumeSlider');
    if (vSlider) { vSlider.value = s.volume == null ? 68 : s.volume; $('#volumeValue').textContent = String(s.volume == null ? 68 : s.volume); }
    renderQuickTiles();
  }
  N.applySettings = applySettings;
  N.updateSetting = function (key, value) {
    state.settings[key] = value;
    N.store.save();
    applySettings();
  };

  /* ────────────────────────── UI dialogs ────────────────────────── */
  function dialog(opts) {
    return new Promise((resolve) => {
      const root = $('#modalRoot');
      const isPrompt = opts.mode === 'prompt';
      const isAlert = opts.mode === 'alert';
      root.classList.remove('hidden');
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card ${opts.danger ? 'danger' : ''}" role="document">
            <div class="modal-icon">${N.icon(opts.icon || (isPrompt ? 'pencil' : opts.danger ? 'trash' : 'info'), 26)}</div>
            <h2>${esc(opts.title || 'NovaOS')}</h2>
            ${opts.message ? `<p class="modal-msg">${esc(opts.message)}</p>` : ''}
            ${isPrompt ? `<input class="modal-input" id="modalInput" type="text" value="${esc(opts.value || '')}" placeholder="${esc(opts.placeholder || '')}" autocomplete="off" spellcheck="false">` : ''}
            <div class="modal-actions">
              ${isAlert ? '' : `<button class="btn-ghost" id="modalCancel" type="button">${esc(opts.cancelText || 'Cancel')}</button>`}
              <button class="btn-primary ${opts.danger ? 'btn-danger' : ''}" id="modalOk" type="button">${esc(opts.okText || 'OK')}</button>
            </div>
          </div>
        </div>`;
      let settled = false;
      const input = $('#modalInput', root);
      const finish = (val) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKey, true);
        root.classList.add('hidden');
        root.innerHTML = '';
        resolve(val);
      };
      const submit = () => {
        if (isPrompt) {
          const v = input.value.trim();
          if (!v) { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 350); input.focus(); return; }
          finish(v);
        } else finish(isAlert ? true : true);
      };
      const cancel = () => finish(isPrompt ? null : false);
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); }
        e.stopPropagation();
      };
      document.addEventListener('keydown', onKey, true);
      $('.modal-backdrop', root).addEventListener('pointerdown', (e) => { if (e.target === e.currentTarget) cancel(); });
      $('#modalOk', root).addEventListener('click', submit);
      const cancelBtn = $('#modalCancel', root);
      if (cancelBtn) cancelBtn.addEventListener('click', cancel);
      requestAnimationFrame(() => { if (input) { input.focus(); input.select(); } else $('#modalOk', root).focus(); });
    });
  }
  function prompt(title, opts = {}) { return dialog(Object.assign({ mode: 'prompt', title }, opts)); }
  function confirmBox(title, message, opts = {}) { return dialog(Object.assign({ mode: 'confirm', title, message }, opts)); }
  function alertBox(title, message, opts = {}) { return dialog(Object.assign({ mode: 'alert', title, message, okText: 'Got it' }, opts)); }

  /* ────────────────────────── toasts + notifications ────────────────────────── */
  function notify(title, body, opts = {}) {
    const id = 'n' + Date.now() + Math.floor(Math.random() * 1000);
    const item = { id, title, body: body || '', time: Date.now(), app: opts.app || '', read: false };
    if (opts.persist !== false) {
      state.notifications.unshift(item);
      state.notifications = state.notifications.slice(0, 24);
      N.store.save();
    }
    const stack = $('#toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.dataset.id = id;
    const art = opts.app && N.iconArt[opts.app] ? N.appIcon(opts.app, 30) : `<span class="toast-generic">${N.icon(opts.icon || 'bell', 20)}</span>`;
    el.innerHTML = `<div class="toast-icon">${art}</div><div class="toast-copy"><strong>${esc(title)}</strong>${body ? `<span>${esc(body)}</span>` : ''}</div><button class="toast-x" type="button" aria-label="Dismiss">×</button>`;
    const remove = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
    el.querySelector('.toast-x').addEventListener('click', remove);
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(remove, opts.timeout || 5200);
    renderNotifications();
    return el;
  }

  function renderNotifications() {
    const list = $('#notifList');
    if (!list) return;
    const items = state.notifications;
    list.innerHTML = items.length ? items.map((n) => `
      <div class="notif-item ${n.read ? '' : 'unread'}">
        <span class="notif-ic">${n.app && N.iconArt[n.app] ? N.appIcon(n.app, 24) : N.icon('bell', 16)}</span>
        <div><strong>${esc(n.title)}</strong><span>${esc(n.body)}</span><time>${timeAgo(n.time)}</time></div>
      </div>`).join('') : `<div class="notif-empty">${N.icon('bell', 22)}<span>You're all caught up.</span></div>`;
    $('#calBell').innerHTML = N.icon('bell', 18) + (items.some((n) => !n.read) ? '<i></i>' : '');
  }

  function timeAgo(ts) {
    const d = Math.max(0, Date.now() - ts);
    if (d < 60e3) return 'Just now';
    if (d < 3600e3) return Math.floor(d / 60e3) + 'm ago';
    if (d < 86400e3) return Math.floor(d / 3600e3) + 'h ago';
    if (d < 7 * 86400e3) return Math.floor(d / 86400e3) + 'd ago';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  N.timeAgo = timeAgo;

  /* ────────────────────────── context menu ────────────────────────── */
  function hideContext() { const m = $('#contextMenu'); m.classList.add('hidden'); m.innerHTML = ''; }
  function contextMenu(x, y, items) {
    const menu = $('#contextMenu');
    menu.innerHTML = items.map((it, i) => it.separator
      ? '<div class="ctx-sep"></div>'
      : `<button class="ctx-item ${it.danger ? 'danger' : ''}" data-i="${i}" type="button" ${it.disabled ? 'disabled' : ''}><span class="ctx-ic">${N.icon(it.icon || 'chevronRight', 16)}</span><span>${esc(it.label)}</span>${it.shortcut ? `<kbd>${esc(it.shortcut)}</kbd>` : ''}</button>`).join('');
    menu.classList.remove('hidden');
    const w = menu.offsetWidth || 210, h = menu.offsetHeight || 200;
    menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x)) + 'px';
    menu.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, y)) + 'px';
    menu.onclick = (e) => {
      const btn = e.target.closest('.ctx-item');
      if (!btn || btn.disabled) return;
      const it = items[Number(btn.dataset.i)];
      hideContext();
      if (it && it.action) setTimeout(it.action, 0);
    };
  }

  /* ────────────────────────── window manager ────────────────────────── */
  const wm = { records: [], zTop: 100, focusedId: null };

  function layerRect() {
    const layer = $('#windowsLayer');
    return layer.getBoundingClientRect();
  }

  function focusWindow(id) {
    const rec = wm.records.find((r) => r.id === id);
    if (!rec) return;
    if (rec.minimized) { rec.minimized = false; rec.el.classList.remove('minimized'); }
    wm.records.forEach((r) => r.el.classList.toggle('focused', r.id === id));
    wm.focusedId = id;
    rec.el.style.zIndex = String(++wm.zTop);
    renderTaskbarApps();
  }

  function minimizeWindow(id) {
    const rec = wm.records.find((r) => r.id === id);
    if (!rec) return;
    rec.minimized = true;
    rec.el.classList.add('minimized');
    rec.el.classList.remove('focused');
    if (wm.focusedId === id) {
      const next = wm.records.filter((r) => !r.minimized).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
      wm.focusedId = next ? next.id : null;
      if (next) next.el.classList.add('focused');
    }
    renderTaskbarApps();
  }

  function toggleMaximize(id, force) {
    const rec = wm.records.find((r) => r.id === id);
    if (!rec) return;
    if (rec.def.resizable === false) return;
    const next = typeof force === 'boolean' ? force : !rec.maximized;
    if (next === rec.maximized) return;
    rec.maximized = next;
    rec.el.classList.toggle('maximized', next);
    if (!next && rec.restore) {
      rec.el.style.left = rec.restore.left + 'px';
      rec.el.style.top = rec.restore.top + 'px';
      rec.el.style.width = rec.restore.width + 'px';
      rec.el.style.height = rec.restore.height + 'px';
    }
    renderTaskbarApps();
    if (rec.onResize) setTimeout(rec.onResize, 30);
  }

  function closeWindow(id) {
    const rec = wm.records.find((r) => r.id === id);
    if (!rec) return;
    try { if (rec.closeHandler) rec.closeHandler(); } catch (e) {}
    rec.el.classList.add('closing');
    setTimeout(() => {
      rec.el.remove();
      wm.records = wm.records.filter((r) => r.id !== id);
      if (wm.focusedId === id) {
        const next = wm.records.filter((r) => !r.minimized).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
        wm.focusedId = next ? next.id : null;
        if (next) { next.el.classList.add('focused'); next.el.style.zIndex = String(++wm.zTop); }
      }
      renderTaskbarApps();
    }, 150);
  }

  function installDrag(rec) {
    const el = rec.el;
    const bar = rec.el.querySelector('.window-titlebar');
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.window-controls')) return;
      if (rec.maximized) return;
      e.preventDefault();
      focusWindow(rec.id);
      const lr = layerRect();
      const start = { x: e.clientX, y: e.clientY, left: parseFloat(el.style.left) || 0, top: parseFloat(el.style.top) || 0 };
      el.classList.add('dragging');
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId && ev.pointerId !== 900) return;
        const nx = start.left + (ev.clientX - start.x);
        const ny = start.top + (ev.clientY - start.y);
        el.style.left = Math.max(-(parseFloat(el.style.width) - 120), Math.min(lr.width - 100, nx)) + 'px';
        el.style.top = Math.max(0, Math.min(lr.height - 38, ny)) + 'px';
      };
      const up = (ev) => {
        if (ev.pointerId !== e.pointerId && ev.pointerId !== 900) return;
        el.classList.remove('dragging');
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        document.removeEventListener('pointercancel', up);
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
    });
    bar.addEventListener('dblclick', (e) => { if (!e.target.closest('.window-controls')) toggleMaximize(rec.id); });

    el.querySelectorAll('.resize-handle').forEach((h) => {
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || rec.maximized) return;
        e.preventDefault(); e.stopPropagation();
        focusWindow(rec.id);
        const dir = h.dataset.dir;
        const lr = layerRect();
        const start = { x: e.clientX, y: e.clientY, l: parseFloat(el.style.left) || 0, t: parseFloat(el.style.top) || 0, w: el.offsetWidth, h: el.offsetHeight };
        const minW = rec.def.minW || 320, minH = rec.def.minH || 220;
        el.classList.add('resizing');
        const move = (ev) => {
          if (ev.pointerId !== e.pointerId && ev.pointerId !== 900) return;
          const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
          let l = start.l, t = start.t, w = start.w, hh = start.h;
          if (dir.includes('e')) w = Math.max(minW, Math.min(lr.width - l, start.w + dx));
          if (dir.includes('s')) hh = Math.max(minH, Math.min(lr.height - t, start.h + dy));
          if (dir.includes('w')) { const nw = Math.max(minW, start.w - dx); w = nw; l = Math.max(0, start.l + (start.w - nw)); }
          if (dir.includes('n')) { const nh = Math.max(minH, start.h - dy); hh = nh; t = Math.max(0, start.t + (start.h - nh)); }
          el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = w + 'px'; el.style.height = hh + 'px';
          if (rec.onResize) rec.onResize();
        };
        const up = (ev) => {
          if (ev.pointerId !== e.pointerId && ev.pointerId !== 900) return;
          el.classList.remove('resizing');
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          if (rec.onResize) rec.onResize();
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      });
    });
  }

  function openApp(appId, payload) {
    const def = apps[appId];
    if (!def) { notify('App unavailable', `“${appId}” is not installed.`, { icon: 'info' }); return null; }
    if (def.singleton) {
      const existing = wm.records.find((r) => r.appId === appId);
      if (existing) {
        if (existing.minimized) { existing.minimized = false; existing.el.classList.remove('minimized'); }
        focusWindow(existing.id);
        if (payload !== undefined && existing.payloadHandler) existing.payloadHandler(payload);
        return existing;
      }
    }
    const id = 'win-' + appId + '-' + (++winSeq);
    const layer = $('#windowsLayer');
    const lr = layerRect();
    const vw = lr.width, vh = lr.height;
    const mobile = vw < 720;
    let w = Math.min(def.width || 860, vw - 24);
    let h = Math.min(def.height || 580, vh - 24);
    if (mobile) { w = vw - 8; h = vh - 8; }
    const cascade = (wm.records.filter((r) => !r.minimized).length % 6) * 26;
    let left = Math.max(8, Math.round((vw - w) / 2 + cascade - 50));
    let top = Math.max(8, Math.round((vh - h) / 2 + cascade - 34));
    if (left + w > vw - 8) left = Math.max(8, vw - w - 8);
    if (top + h > vh - 8) top = Math.max(8, vh - h - 8);

    const el = document.createElement('section');
    el.className = 'window opening' + (def.windowClass ? ' ' + def.windowClass : '');
    el.dataset.app = appId;
    el.dataset.winId = id;
    el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.zIndex = String(++wm.zTop);
    el.innerHTML = `
      <header class="window-titlebar">
        <div class="window-title"><span class="window-title-icon">${N.appIcon(def.icon || appId, 18)}</span><span class="window-title-text">${esc(def.name)}</span></div>
        <div class="window-controls">
          <button class="win-btn win-min" data-win="min" type="button" title="Minimize" aria-label="Minimize">${N.icon('minimize', 14)}</button>
          ${def.resizable === false ? '' : `<button class="win-btn win-max" data-win="max" type="button" title="Maximize" aria-label="Maximize">${N.icon('maximize', 13)}</button>`}
          <button class="win-btn win-close" data-win="close" type="button" title="Close" aria-label="Close">${N.icon('close', 13)}</button>
        </div>
      </header>
      <div class="window-content"></div>
      ${def.resizable === false ? '' : ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<div class="resize-handle rh-${d}" data-dir="${d}"></div>`).join('')}
    `;
    layer.appendChild(el);

    const rec = {
      id, appId, def, el, payload, title: def.name, minimized: false, maximized: false,
      contentEl: el.querySelector('.window-content'), restore: null, payloadHandler: null, onResize: null, api: null
    };
    const api = {
      id, el, content: rec.contentEl, payload,
      get payload() { return rec.payload; },
      setTitle(t) {
        rec.title = t || def.name;
        el.querySelector('.window-title-text').textContent = rec.title;
        el.title = rec.title;
        renderTaskbarApps();
      },
      onPayload(cb) { rec.payloadHandler = cb; },
      close() { closeWindow(id); },
      focus() { focusWindow(id); },
      onResize(cb) { if (typeof cb === 'function') rec.onResize = cb; else if (rec.onResize) rec.onResize(); },
      onClose(cb) { rec.closeHandler = cb; }
    };
    rec.api = api;
    wm.records.push(rec);
    installDrag(rec);
    el.addEventListener('pointerdown', () => { if (wm.focusedId !== id) focusWindow(id); }, true);
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-win]');
      if (!btn) return;
      const action = btn.dataset.win;
      if (action === 'min') minimizeWindow(id);
      else if (action === 'max') toggleMaximize(id);
      else if (action === 'close') closeWindow(id);
    });
    try {
      def.mount(api);
    } catch (err) {
      console.error('Failed to mount', appId, err);
      rec.contentEl.innerHTML = `<div class="app-crash"><strong>This app hit a snag.</strong><p>${esc(err.message || err)}</p></div>`;
    }
    focusWindow(id);
    renderTaskbarApps();
    if (mobile && def.resizable !== false) toggleMaximize(id, true);
    setTimeout(() => el.classList.remove('opening'), 220);
    return rec;
  }

  let winSeq = 0;

  /* ────────────────────────── desktop icons ────────────────────────── */
  function renderDesktopIcons() {
    const wrap = $('#desktopIcons');
    wrap.innerHTML = desktopItems.map((it, i) => `
      <button class="desk-icon" data-desk="${i}" type="button" title="${esc(it.label)}">
        <span class="desk-icon-art">${N.appIcon(it.icon, 46)}</span>
        <span class="desk-icon-label">${esc(it.label)}</span>
      </button>`).join('');
    wrap.onclick = (e) => {
      const item = e.target.closest('.desk-icon');
      if (!item) return;
      $$('.desk-icon', wrap).forEach((n) => n.classList.toggle('selected', n === item));
    };
    wrap.ondblclick = (e) => {
      const item = e.target.closest('.desk-icon');
      if (!item) return;
      activateDesktopItem(desktopItems[Number(item.dataset.desk)]);
    };
    wrap.onkeydown = (e) => {
      const item = e.target.closest('.desk-icon');
      if (item && e.key === 'Enter') activateDesktopItem(desktopItems[Number(item.dataset.desk)]);
      if (item && e.key === 'F2') openItemContext(desktopItems[Number(item.dataset.desk)], item);
    };
    wrap.oncontextmenu = (e) => {
      const item = e.target.closest('.desk-icon');
      if (!item) return;
      e.preventDefault();
      const data = desktopItems[Number(item.dataset.desk)];
      const x = e.clientX, y = e.clientY;
      const rect = item.getBoundingClientRect();
      contextMenu(x, y, [
        { label: 'Open', icon: 'open', action: () => activateDesktopItem(data) },
        { separator: true },
        { label: 'Create shortcut', icon: 'plus', disabled: true }
      ]);
      item.classList.add('selected');
    };
  }
  function activateDesktopItem(it) {
    if (!it) return;
    if (it.special === 'recycle') openApp('explorer', { recycle: true });
    else openApp(it.app);
  }
  function openItemContext(it) { activateDesktopItem(it); }

  /* ────────────────────────── file activation ────────────────────────── */
  function openFile(path) {
    const node = fs.get(path);
    if (!node) { notify('File not found', 'It may have been moved or deleted.', { icon: 'info' }); return; }
    if (node.type === 'folder') { openApp('explorer', { cwd: path }); return; }
    if (node.kind === 'image') { openApp('photos', { path }); return; }
    if (['text', 'markdown', 'csv'].includes(node.kind)) { openApp('notepad', { path }); return; }
    if (node.kind === 'audio' || node.kind === 'video') { notify('Media playback', 'Nova Media Player is not installed in this build.', { icon: 'info' }); return; }
    if (node.kind === 'archive') { notify('Compressed folder', 'Extracting archives is not supported yet.', { icon: 'info' }); return; }
    if (node.kind === 'pdf') { notify('PDF document', 'PDF viewing is not supported yet. Try opening it with Notepad.', { icon: 'info' }); return; }
    notify('Can’t open this file', 'No app is associated with this file type.', { icon: 'info' });
  }

  /* ────────────────────────── taskbar ────────────────────────── */
  function renderTaskbarApps() {
    const wrap = $('#taskApps');
    if (!wrap) return;
    const shown = [];
    pinned.forEach((id) => { if (apps[id]) shown.push(id); });
    wm.records.forEach((r) => { if (!shown.includes(r.appId) && r.def.showInTaskbar !== false) shown.push(r.appId); });
    wrap.innerHTML = shown.map((id) => {
      const def = apps[id];
      const recs = wm.records.filter((r) => r.appId === id && !r.minimized).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex));
      const top = recs[0];
      const running = wm.records.some((r) => r.appId === id);
      const active = top && wm.focusedId === top.id;
      return `<button class="task-app ${running ? 'running' : ''} ${active ? 'active' : ''}" data-task-app="${id}" type="button" title="${esc(top ? top.title : def.name)}" aria-label="${esc(def.name)}">${N.appIcon(def.icon || id, 28)}<i class="task-dot"></i></button>`;
    }).join('');
  }

  function handleTaskApp(id) {
    const recs = wm.records.filter((r) => r.appId === id);
    if (!recs.length) { openApp(id); return; }
    const visible = recs.filter((r) => !r.minimized).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex));
    if (!visible.length) { focusWindow(recs[0].id); return; }
    const top = visible[0];
    if (wm.focusedId === top.id) minimizeWindow(top.id);
    else focusWindow(top.id);
  }

  /* ────────────────────────── Start menu ────────────────────────── */
  function closeStart() {
    const m = $('#startMenu'); if (m) m.classList.add('hidden');
    const pm = $('#powerMenu'); if (pm) pm.classList.add('hidden');
  }
  function closeFlyouts() {
    $('#quickPanel').classList.add('hidden');
    $('#calendarPanel').classList.add('hidden');
  }
  function openStart(focusSearch) {
    closeFlyouts();
    const m = $('#startMenu');
    m.classList.remove('hidden');
    $('#startSearch').value = '';
    $('#startResults').classList.add('hidden');
    $('#startDefault').classList.remove('hidden');
    $('#powerMenu').classList.add('hidden');
    renderStart();
    if (focusSearch !== false) setTimeout(() => { if (window.innerWidth > 720) $('#startSearch').focus(); }, 40);
  }
  function toggleStart(focusSearch) {
    if ($('#startMenu').classList.contains('hidden')) openStart(focusSearch);
    else closeStart();
  }

  function recentFiles(limit) {
    return Object.keys(state.nodes)
      .filter((p) => state.nodes[p].type === 'file' && p !== '/Desktop/Keyboard Shortcuts.txt')
      .map((p) => Object.assign({ path: p, name: N.path.base(p) }, state.nodes[p]))
      .sort((a, b) => (b.modified || 0) - (a.modified || 0))
      .slice(0, limit || 6);
  }

  function renderStart() {
    const grid = $('#startPinned');
    grid.innerHTML = orderedApps().filter((d) => d.inStart !== false).map((d) => `
      <button class="pin-app" data-open-app="${d.id}" type="button">
        <span class="pin-art">${N.appIcon(d.icon || d.id, 34)}</span>
        <span>${esc(d.name.replace('Nova ', ''))}</span>
      </button>`).join('');
    const rec = $('#startRecommended');
    rec.innerHTML = recentFiles(6).map((f) => `
      <button class="rec-item" data-open-file="${esc(f.path)}" type="button">
        <span class="rec-art">${N.fileIcon(f, 28)}</span>
        <span class="rec-copy"><strong>${esc(f.name)}</strong><small>${esc(N.path.parent(f.path).replace('/', '') || 'This PC')} · ${timeAgo(f.modified)}</small></span>
      </button>`).join('');
  }

  function renderStartSearch(q) {
    const query = q.trim().toLowerCase();
    const def = $('#startDefault'), res = $('#startResults');
    if (!query) { def.classList.remove('hidden'); res.classList.add('hidden'); return; }
    def.classList.add('hidden'); res.classList.remove('hidden');
    const appHits = orderedApps().filter((a) => (a.name + ' ' + (a.keywords || '')).toLowerCase().includes(query));
    const fileHits = Object.keys(state.nodes).filter((p) => state.nodes[p].type === 'file' && p.toLowerCase().includes(query)).slice(0, 8).map((p) => Object.assign({ path: p, name: N.path.base(p) }, state.nodes[p]));
    let html = '';
    if (appHits.length) html += `<div class="res-head">Apps</div>` + appHits.map((a) => `<button class="res-row" data-open-app="${a.id}" type="button"><span class="res-art">${N.appIcon(a.icon || a.id, 28)}</span><span><strong>${esc(a.name)}</strong><small>${esc(a.desc || 'App')}</small></span></button>`).join('');
    if (fileHits.length) html += `<div class="res-head">Files</div>` + fileHits.map((f) => `<button class="res-row" data-open-file="${esc(f.path)}" type="button"><span class="res-art">${N.fileIcon(f, 28)}</span><span><strong>${esc(f.name)}</strong><small>${esc(N.path.parent(f.path))}</small></span></button>`).join('');
    if (!html) html = `<div class="res-empty">${N.icon('search', 26)}<strong>No results for “${esc(q)}”</strong><span>Try an app name like “browser” or a file like “recipe”.</span></div>`;
    res.innerHTML = html;
  }

  function renderAllApps() {
    $('#startDefault').classList.add('hidden');
    const res = $('#startResults'); res.classList.remove('hidden');
    res.innerHTML = `<div class="res-head">All apps</div>` + orderedApps().map((a) => `<button class="res-row" data-open-app="${a.id}" type="button"><span class="res-art">${N.appIcon(a.icon || a.id, 28)}</span><span><strong>${esc(a.name)}</strong><small>${esc(a.desc || 'App')}</small></span></button>`).join('');
  }

  /* ────────────────────────── quick settings + calendar ────────────────────────── */
  function renderQuickTiles() {
    const t = state.settings.toggles || {};
    const trackpadOn = N.trackpad && N.trackpad.isActive && N.trackpad.isActive();
    const map = {
      wifi: [!!t.wifi, t.wifi ? 'Connected' : 'Off'],
      bluetooth: [!!t.bluetooth, t.bluetooth ? 'On' : 'Off'],
      airplane: [!!t.airplane, t.airplane ? 'On' : 'Off'],
      trackpad: [!!trackpadOn, trackpadOn ? 'Active · F2 to exit' : 'Click to enable']
    };
    $$('.quick-tile').forEach((tile) => {
      const k = tile.dataset.quick, v = map[k];
      if (!v) return;
      tile.classList.toggle('active', v[0]);
      const small = tile.querySelector('small'); if (small) small.textContent = v[1];
    });
    const tray = $('#trayTrackpad');
    if (tray) tray.classList.toggle('on', !!trackpadOn);
  }

  function setToggle(key) {
    const t = state.settings.toggles;
    if (key === 'trackpad') { if (N.trackpad) N.trackpad.toggle(); return; }
    t[key] = !t[key];
    if (key === 'airplane' && t.airplane) { t.wifi = false; t.bluetooth = false; }
    if ((key === 'wifi' || key === 'bluetooth') && t[key]) t.airplane = false;
    N.store.save();
    renderQuickTiles();
    if (key === 'wifi') notify('NovaNet', t.wifi ? 'Connected to NovaNet-5G.' : 'Wi-Fi turned off.', { icon: 'wifi', timeout: 2400 });
    if (key === 'bluetooth') notify('Bluetooth', t.bluetooth ? 'Ready to pair with nearby devices.' : 'Bluetooth turned off.', { icon: 'globe', timeout: 2400 });
    if (key === 'airplane') notify('Airplane mode', t.airplane ? 'Wireless radios are off.' : 'Airplane mode turned off.', { icon: 'arrowUpRight', timeout: 2400 });
  }

  let calView = new Date();
  function renderCalendar() {
    const y = calView.getFullYear(), m = calView.getMonth();
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const today = new Date();
    $('#calMonth').textContent = calView.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    let html = '';
    for (let i = 0; i < first; i++) html += '<span class="cal-empty"></span>';
    for (let d = 1; d <= days; d++) {
      const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
      html += `<button type="button" class="cal-day ${isToday ? 'today' : ''}">${d}</button>`;
    }
    $('#calDays').innerHTML = html;
    renderNotifications();
  }

  function openQuick() {
    closeStart();
    $('#calendarPanel').classList.add('hidden');
    renderQuickTiles();
    $('#quickPanel').classList.toggle('hidden');
  }
  function openCalendar() {
    closeStart();
    $('#quickPanel').classList.add('hidden');
    const panel = $('#calendarPanel');
    if (panel.classList.contains('hidden')) {
      calView = new Date();
      renderCalendar();
      panel.classList.remove('hidden');
      state.notifications.forEach((n) => { n.read = true; });
      N.store.save();
      setTimeout(renderNotifications, 600);
    } else panel.classList.add('hidden');
  }
  N.openCalendar = openCalendar;

  /* ────────────────────────── clock ────────────────────────── */
  function tickClock() {
    const d = new Date();
    const hhmm = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    const dateLong = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const mdY = d.toLocaleDateString('en-US');
    const set = (id, text) => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
    set('lockClock', hhmm); set('lockDate', dateLong);
    set('trayTime', timeStr); set('trayDate', mdY);
    set('calTime', timeStr); set('calDate', dateLong);
  }

  /* ────────────────────────── power ────────────────────────── */
  function powerAction(action) {
    closeStart(); closeFlyouts(); hideContext();
    if (!N.os) return;
    if (action === 'sleep') N.os.lock();
    else if (action === 'restart') N.os.restart();
    else if (action === 'shutdown') N.os.shutdown();
  }

  /* ────────────────────────── global bindings ────────────────────────── */
  function bindEvents() {
    // Start + taskbar
    $('#startBtn').addEventListener('click', () => toggleStart());
    $('#taskSearchBtn').addEventListener('click', () => { closeFlyouts(); openStart(); });
    $('#taskApps').addEventListener('click', (e) => {
      const b = e.target.closest('[data-task-app]');
      if (b) handleTaskApp(b.dataset.taskApp);
    });
    $('#taskApps').addEventListener('contextmenu', (e) => {
      const b = e.target.closest('[data-task-app]');
      if (!b) return;
      e.preventDefault();
      const id = b.dataset.taskApp;
      const def = apps[id];
      const running = wm.records.some((r) => r.appId === id);
      contextMenu(e.clientX, e.clientY, [
        { label: 'Open ' + def.name, icon: 'open', action: () => openApp(id) },
        { label: 'Close window', icon: 'close', disabled: !running, action: () => wm.records.filter((r) => r.appId === id).forEach((r) => closeWindow(r.id)) }
      ]);
    });
    $('#startSearch').addEventListener('input', (e) => renderStartSearch(e.target.value));
    $('#startSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = $('#startResults .res-row') || $('#startPinned .pin-app');
        if (first) first.click();
      }
    });
    $('#startMenu').addEventListener('click', (e) => {
      const appBtn = e.target.closest('[data-open-app]');
      if (appBtn) { closeStart(); openApp(appBtn.dataset.openApp); return; }
      const fileBtn = e.target.closest('[data-open-file]');
      if (fileBtn) { closeStart(); openFile(fileBtn.dataset.openFile); return; }
      if (e.target.closest('#startAllApps')) { renderAllApps(); return; }
      if (e.target.closest('#startMoreRec')) { closeStart(); openApp('explorer', { cwd: '/Documents' }); return; }
    });
    $('#startPower').addEventListener('click', (e) => { e.stopPropagation(); $('#powerMenu').classList.toggle('hidden'); });
    $('#powerMenu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-power]');
      if (b) powerAction(b.dataset.power);
    });
    $('#startUser').addEventListener('click', () => { closeStart(); openApp('settings'); });

    // Tray
    $('#trayQuick').addEventListener('click', openQuick);
    $('#trayClock').addEventListener('click', openCalendar);
    $('#trayTrackpad').addEventListener('click', () => { if (N.trackpad) N.trackpad.toggle(); });
    $('#showDesktopBtn').addEventListener('click', () => {
      const visible = wm.records.filter((r) => !r.minimized);
      if (visible.length) visible.forEach((r) => { r.minimized = true; r.el.classList.add('minimized'); r.el.classList.remove('focused'); });
      else wm.records.forEach((r) => { r.minimized = false; r.el.classList.remove('minimized'); });
      if (wm.records[0]) wm.focusedId = wm.records.find((r) => !r.minimized)?.id || null;
      N.store.save();
      renderTaskbarApps();
    });

    // Quick settings
    $('#quickPanel').addEventListener('click', (e) => {
      const tile = e.target.closest('.quick-tile');
      if (tile) { setToggle(tile.dataset.quick); return; }
      if (e.target.closest('#quickSettingsBtn')) { closeFlyouts(); openApp('settings'); }
    });
    $('#brightnessSlider').addEventListener('input', (e) => N.updateSetting('brightness', Number(e.target.value)));
    $('#volumeSlider').addEventListener('input', (e) => N.updateSetting('volume', Number(e.target.value)));

    // Calendar
    $('#calPrev').addEventListener('click', () => { calView = new Date(calView.getFullYear(), calView.getMonth() - 1, 1); renderCalendar(); });
    $('#calNext').addEventListener('click', () => { calView = new Date(calView.getFullYear(), calView.getMonth() + 1, 1); renderCalendar(); });
    $('#clearNotifs').addEventListener('click', () => { state.notifications = []; N.store.save(); renderNotifications(); });
    $('#notifList').addEventListener('click', (e) => {
      const item = e.target.closest('.notif-item'); if (!item) return;
      item.classList.remove('unread');
    });

    // Desktop background
    $('#desktop').addEventListener('pointerdown', (e) => {
      if (e.target === $('#desktop') || e.target === $('#wallpaper') || e.target === $('.desktop-vignette') || e.target === $('#desktopIcons') || e.target === $('#windowsLayer')) {
        $$('.desk-icon').forEach((n) => n.classList.remove('selected'));
      }
    });
    $('#desktop').addEventListener('contextmenu', (e) => {
      const onDesktop = e.target === $('#desktop') || e.target === $('#wallpaper') || e.target.closest('#desktopIcons') && !e.target.closest('.desk-icon');
      if (!onDesktop) return;
      e.preventDefault();
      contextMenu(e.clientX, e.clientY, [
        { label: 'New folder', icon: 'folderPlus', action: async () => { const name = await prompt('New folder', { label: 'Folder name', value: 'New folder', okText: 'Create' }); if (name) { fs.createFolder('/Desktop', name); N.ui.openApp('explorer', { cwd: '/Desktop' }); notify('Folder created', name + ' was added to your Desktop.', { app: 'explorer' }); } } },
        { label: 'New text document', icon: 'filePlus', action: async () => { const name = await prompt('New text document', { label: 'File name', value: 'New document.txt', okText: 'Create' }); if (name) { const p = fs.createFile('/Desktop', /\\./.test(name) ? name : name + '.txt', 'text', ''); openApp('notepad', { path: p }); } } },
        { separator: true },
        { label: 'Sort desktop icons', icon: 'list', disabled: true },
        { label: 'Refresh', icon: 'reload', action: () => { renderDesktopIcons(); notify('Desktop refreshed', 'Your icons are up to date.', { icon: 'reload', timeout: 2000 }); } },
        { separator: true },
        { label: 'Next wallpaper', icon: 'image', action: () => { const ids = Object.keys(N.wallpapers); const i = ids.indexOf(state.settings.wallpaper); N.updateSetting('wallpaper', ids[(i + 1) % ids.length]); notify('Wallpaper changed', N.wallpapers[state.settings.wallpaper].name, { icon: 'image', timeout: 2400 }); } },
        { label: 'Personalize', icon: 'palette', action: () => openApp('settings') }
      ]);
    });

    // Global outside-click handling (capture so drags don't leave menus open)
    document.addEventListener('pointerdown', (e) => {
      if (!$('#startMenu').classList.contains('hidden') && !e.target.closest('#startMenu, #startBtn, #taskSearchBtn')) closeStart();
      if (!$('#quickPanel').classList.contains('hidden') && !e.target.closest('#quickPanel, #trayQuick')) $('#quickPanel').classList.add('hidden');
      if (!$('#calendarPanel').classList.contains('hidden') && !e.target.closest('#calendarPanel, #trayClock')) $('#calendarPanel').classList.add('hidden');
      if (!$('#contextMenu').classList.contains('hidden') && !e.target.closest('#contextMenu')) hideContext();
    }, true);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (document.body.dataset.os !== 'desktop') return;
      if (e.key === 'F2') { e.preventDefault(); if (N.trackpad) N.trackpad.toggle(); }
      else if (e.key === 'Escape') {
        if (!$('#contextMenu').classList.contains('hidden')) { hideContext(); return; }
        if (!$('#startMenu').classList.contains('hidden')) { closeStart(); return; }
        if (!$('#quickPanel').classList.contains('hidden') || !$('#calendarPanel').classList.contains('hidden')) { closeFlyouts(); return; }
      } else if ((e.ctrlKey && e.altKey && e.key === 'Delete') || (e.metaKey && e.key.toLowerCase() === 'l')) {
        e.preventDefault(); if (N.os) N.os.lock();
      } else if (e.metaKey && !e.ctrlKey && !e.altKey && e.key === 'Meta') {
        // handled by browser/OS; skip
      }
    });

    window.addEventListener('resize', () => {
      const lr = layerRect();
      wm.records.forEach((r) => {
        if (r.maximized) return;
        const l = parseFloat(r.el.style.left) || 0, t = parseFloat(r.el.style.top) || 0;
        if (l > lr.width - 80) r.el.style.left = Math.max(0, lr.width - 100) + 'px';
        if (t > lr.height - 40) r.el.style.top = Math.max(0, lr.height - 50) + 'px';
        if (window.innerWidth < 700 && lr.width > 0) {
          r.el.style.left = '4px'; r.el.style.top = '4px'; r.el.style.width = (lr.width - 8) + 'px'; r.el.style.height = (lr.height - 8) + 'px';
          if (r.onResize) r.onResize();
        }
      });
    });
  }

  /* ────────────────────────── init ────────────────────────── */
  function init() {
    // Hydrate declarative icon glyphs
    $$('[data-glyph]').forEach((el) => { el.innerHTML = N.icon(el.dataset.glyph, 18); });
    $$('[data-glyph-btn]').forEach((el) => { el.innerHTML = N.icon(el.dataset.glyphBtn, 18); });
    // Custom logo + taskbar icons
    $('#startBtn').innerHTML = `<span class="win-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
    $('#taskSearchBtn').innerHTML = N.icon('search', 19);
    $('#trayTrackpad').innerHTML = N.icon('trackpad', 18);
    $('#trayQuick').innerHTML = `<span class="tray-ic">${N.icon('wifi', 15)}</span><span class="tray-ic">${N.icon('volume', 15)}</span><span class="tray-ic">${N.icon('battery', 16)}</span>`;
    $('#lockRestart').innerHTML = N.icon('reload', 19);
    $('#lockPower').innerHTML = N.icon('power', 19);
    $('#startSearchIcon').innerHTML = N.icon('search', 18);
    $('#startPower').innerHTML = N.icon('power', 18);
    $('#calBell').innerHTML = N.icon('bell', 18);
    renderQuickTiles();
    applySettings();
    renderDesktopIcons();
    renderTaskbarApps();
    bindEvents();
    tickClock();
    setInterval(tickClock, 1000);
    if (N.trackpad) N.trackpad.init();
  }

  N.wm = { open: openApp, focus: focusWindow, minimize: minimizeWindow, maximize: toggleMaximize, close: closeWindow, isFocused: (id) => wm.focusedId === id, records: wm.records, top: () => wm.records.find((r) => r.id === wm.focusedId) };
  N.addToast = function (title, body, opts) { return notify(title, body, Object.assign({ persist: false }, opts || {})); };
  N.ui = {
    notify, prompt, confirm: confirmBox, alert: alertBox, contextMenu, hideContext, dialog,
    openApp, openFile, closeStart, closeFlyouts, powerAction, renderQuickTiles, renderNotifications,
    openStart, toggleStart, applySettings
  };
  N.openApp = openApp;
  N.openFile = openFile;
  N.core = { init, applySettings, renderTaskbarApps, renderDesktopIcons, renderStart, closeStart, closeFlyouts, recentFiles };
})();
