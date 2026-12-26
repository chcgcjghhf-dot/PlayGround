/* Productivity & utility apps: Notepad, Calculator, Paint, Terminal, Settings. */
(function () {
  'use strict';
  const N = window.Nova;
  const { $, esc, path: P, fs } = N;
  const state = N.store.state;

  /* ────────────────────────── Notepad ────────────────────────── */
  N.registerApp({
    id: 'notepad', name: 'Notepad', icon: 'notepad', desc: 'Write and save plain text or Markdown notes',
    keywords: 'text editor write notes word pad', width: 840, height: 600, minW: 460, minH: 360, singleton: true,
    mount(api) {
      let path = null, dirty = false, saveTimer = null;
      api.content.innerHTML = `
        <div class="notepad-app">
          <div class="np-bar">
            <div class="np-file"><span class="np-file-ic" id="npFileIc"></span><span class="np-name" id="npName">Untitled.txt</span><span class="np-dot" id="npDot" title="Unsaved changes"></span></div>
            <div class="np-actions">
              <button class="np-btn" data-np="new" type="button">${N.icon('filePlus', 15)}<span>New</span></button>
              <button class="np-btn" data-np="open" type="button">${N.icon('open', 15)}<span>Open</span></button>
              <button class="np-btn" data-np="saveas" type="button">${N.icon('save', 15)}<span>Save as</span></button>
              <button class="btn-primary np-save" data-np="save" type="button">${N.icon('check', 14)}<span>Save</span></button>
            </div>
          </div>
          <textarea id="npEditor" class="np-editor" spellcheck="false" placeholder="Start typing your thoughts…" aria-label="Text editor"></textarea>
          <div class="np-status">
            <span id="npWords">0 words</span><span id="npChars">0 characters</span><span id="npPath">Not saved yet</span><span class="np-saved" id="npSaved">${N.icon('check', 12)} Saved</span>
          </div>
        </div>`;
      const root = $('.notepad-app', api.content);
      const editor = $('#npEditor', root);
      const nameEl = $('#npName', root), icEl = $('#npFileIc', root), dotEl = $('#npDot', root);
      const wordsEl = $('#npWords', root), charsEl = $('#npChars', root), pathEl = $('#npPath', root), savedEl = $('#npSaved', root);

      const fileName = () => (path ? P.base(path) : 'Untitled.txt');
      const nodeObj = () => (path ? fs.get(path) : null) || { type: 'file', kind: 'text' };

      function updateCounts() {
        const v = editor.value;
        const words = v.trim() ? v.trim().split(/\s+/).length : 0;
        wordsEl.textContent = `${words.toLocaleString()} word${words === 1 ? '' : 's'}`;
        charsEl.textContent = `${v.length.toLocaleString()} character${v.length === 1 ? '' : 's'}`;
      }
      function updateChrome() {
        nameEl.textContent = fileName();
        icEl.innerHTML = N.fileIcon(nodeObj(), 20);
        dotEl.classList.toggle('show', dirty);
        pathEl.textContent = path || 'Not saved yet';
        pathEl.title = path || '';
        savedEl.classList.toggle('unsaved', dirty);
        savedEl.innerHTML = dirty ? '● Unsaved changes' : `${N.icon('check', 12)} Saved`;
        api.setTitle(`${fileName()}${dirty ? ' •' : ''} — Notepad`);
      }
      function loadPath(p) {
        if (!p) return false;
        const node = fs.get(p);
        if (!node || node.type !== 'file') { N.addToast('Can’t open file', 'That file no longer exists.', { icon: 'info' }); return false; }
        clearTimeout(saveTimer);
        path = P.norm(p); dirty = false;
        editor.value = node.content || '';
        editor.className = 'np-editor' + (node.kind === 'markdown' ? ' prose' : '');
        updateCounts(); updateChrome();
        editor.scrollTop = 0;
        try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); }
        return true;
      }
      function loadNew() {
        clearTimeout(saveTimer);
        path = null; dirty = false; editor.value = ''; editor.className = 'np-editor';
        updateCounts(); updateChrome();
        try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); }
      }
      function markDirty() {
        dirty = true; updateCounts(); updateChrome();
        clearTimeout(saveTimer);
        if (path) saveTimer = setTimeout(() => { if (dirty && path) save(true); }, 1100);
      }
      function finishSave(replace) {
        clearTimeout(saveTimer);
        const node = fs.get(path);
        if (node) { node.kind = P.kindFromName(P.base(path)); node.modified = Date.now(); }
        fs.writeFile(path, editor.value, true);
        dirty = false;
        editor.className = 'np-editor' + (P.kindFromName(P.base(path)) === 'markdown' ? ' prose' : '');
        updateChrome();
        if (!replace) N.addToast('Note saved', path, { app: 'notepad', timeout: 2400 });
      }
      function save(silent) { if (!path) return saveAs(); finishSave(silent); return true; }
      async function saveAs() {
        const current = fileName();
        const suggested = /\.[a-z0-9]+$/i.test(current) ? current : current + '.txt';
        const input = await N.ui.prompt('Save as', { label: 'File name', value: suggested, placeholder: 'My notes.txt', okText: 'Save to Documents' });
        if (!input) return;
        const clean = input.replace(/[\\/:*?"<>|]/g, '').trim() || 'Untitled.txt';
        const finalName = /\.[a-z0-9]+$/i.test(clean) ? clean : clean + '.txt';
        let dir = path ? P.parent(path) : '/Documents';
        if (!fs.exists(dir)) dir = '/Documents';
        fs.ensureFolder(dir);
        const target = P.join(dir, finalName);
        const existing = fs.get(target);
        let finalPath;
        if (existing && existing.type === 'folder') {
          finalPath = fs.createFile(dir, finalName, P.kindFromName(finalName), editor.value);
        } else if (existing && target !== path) {
          const replace = await N.ui.confirm('Replace existing file?', `“${finalName}” already exists in ${dir}. Do you want to replace it?`, { okText: 'Replace', icon: 'save' });
          if (!replace) return;
          finalPath = target;
        } else if (existing) {
          finalPath = target;
        } else {
          finalPath = fs.createFile(dir, finalName, P.kindFromName(finalName), editor.value);
        }
        path = finalPath;
        finishSave(false);
        return true;
      }

      editor.addEventListener('input', markDirty);
      editor.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
        else if (e.key === 'Tab') {
          e.preventDefault();
          const s = editor.selectionStart, t = editor.selectionEnd;
          editor.setRangeText('  ', s, t, 'end');
          markDirty();
        }
      });
      root.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-np]'); if (!b) return;
        const act = b.dataset.np;
        if (act === 'save') save();
        else if (act === 'saveas') saveAs();
        else if (act === 'open') N.openApp('explorer', { cwd: path ? P.parent(path) : '/Documents' });
        else if (act === 'new') {
          if (dirty) {
            const ok = await N.ui.confirm('Discard unsaved changes?', 'Your edits since the last save will be lost.', { okText: 'Discard', danger: true, icon: 'trash' });
            if (!ok) return;
          }
          loadNew();
        }
      });
      api.onPayload(async (p) => {
        if (!p || !p.path || p.path === path) return;
        if (dirty) {
          const ok = await N.ui.confirm('Switch files?', 'Your unsaved edits in the current note will be lost.', { okText: 'Open other file', danger: true });
          if (!ok) return;
        }
        loadPath(p.path);
      });
      api.onClose(() => {
        clearTimeout(saveTimer);
        if (dirty && path) finishSave(true);
        else if (dirty && !path && editor.value.trim()) {
          try { fs.createFile('/Documents', 'Untitled.txt', 'text', editor.value); } catch (e) {}
        }
      });

      if (api.payload && api.payload.path) loadPath(api.payload.path); else loadNew();
      setTimeout(() => { try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); } }, 80);
    }
  });

  /* ────────────────────────── Calculator ────────────────────────── */
  N.registerApp({
    id: 'calculator', name: 'Calculator', icon: 'calculator', desc: 'A fast standard calculator with keyboard support',
    keywords: 'math add subtract multiply divide', width: 372, height: 604, minW: 320, minH: 520, singleton: true,
    mount(api) {
      let cur = '0', prev = null, op = null, overwrite = false, expr = '';
      api.content.innerHTML = `
        <div class="calc-app" tabindex="0" aria-label="Calculator">
          <div class="calc-head"><span>Standard</span><span class="calc-mode">DEG</span></div>
          <div class="calc-display"><div class="calc-expr" id="calcExpr"></div><div class="calc-value" id="calcValue">0</div></div>
          <div class="calc-keys">
            <button class="ck ck-fn" data-k="percent" type="button">%</button>
            <button class="ck ck-fn" data-k="ce" type="button">CE</button>
            <button class="ck ck-fn" data-k="clear" type="button">C</button>
            <button class="ck ck-fn" data-k="back" type="button" aria-label="Backspace">⌫</button>
            <button class="ck ck-fn" data-k="recip" type="button">¹⁄ₓ</button>
            <button class="ck ck-fn" data-k="sq" type="button">x²</button>
            <button class="ck ck-fn" data-k="sqrt" type="button">²√x</button>
            <button class="ck ck-op" data-k="div" type="button">÷</button>
            <button class="ck" data-k="7" type="button">7</button>
            <button class="ck" data-k="8" type="button">8</button>
            <button class="ck" data-k="9" type="button">9</button>
            <button class="ck ck-op" data-k="mul" type="button">×</button>
            <button class="ck" data-k="4" type="button">4</button>
            <button class="ck" data-k="5" type="button">5</button>
            <button class="ck" data-k="6" type="button">6</button>
            <button class="ck ck-op" data-k="sub" type="button">−</button>
            <button class="ck" data-k="1" type="button">1</button>
            <button class="ck" data-k="2" type="button">2</button>
            <button class="ck" data-k="3" type="button">3</button>
            <button class="ck ck-op" data-k="add" type="button">+</button>
            <button class="ck" data-k="sign" type="button">±</button>
            <button class="ck" data-k="0" type="button">0</button>
            <button class="ck" data-k="dot" type="button">.</button>
            <button class="ck ck-eq" data-k="eq" type="button">=</button>
          </div>
        </div>`;
      const root = $('.calc-app', api.content);
      const valueEl = $('#calcValue', root), exprEl = $('#calcExpr', root);

      const OP_LABEL = { add: '+', sub: '−', mul: '×', div: '÷' };
      const OP_SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
      function fmtNum(n) { if (!Number.isFinite(n)) return 'Error'; const s = String(parseFloat(n.toPrecision(12))); return s === '-0' ? '0' : s; }
      function group(raw) {
        if (raw === 'Error' || /[a-zA-Z]/.test(raw) || /e/i.test(raw)) return raw;
        const neg = raw.startsWith('-'); let s = neg ? raw.slice(1) : raw;
        const parts = s.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (neg ? '-' : '') + parts.join('.');
      }
      function compute(a, b, o) {
        let r;
        if (o === '+') r = a + b; else if (o === '-') r = a - b; else if (o === '*') r = a * b;
        else if (o === '/') { if (b === 0) return 'Error'; r = a / b; }
        else return b;
        if (!Number.isFinite(r)) return 'Error';
        return fmtNum(r);
      }
      function update() {
        valueEl.textContent = group(cur);
        valueEl.classList.toggle('long', valueEl.textContent.length > 11);
        valueEl.classList.toggle('xlong', valueEl.textContent.length > 15);
        exprEl.textContent = expr;
        root.dataset.op = op ? OP_LABEL[op] : '';
      }
      function resetAll() { cur = '0'; prev = null; op = null; overwrite = false; expr = ''; }
      function resetIfError() { if (cur === 'Error') resetAll(); }
      function digit(d) {
        resetIfError();
        if (overwrite) { cur = d; overwrite = false; if (op === null) expr = ''; }
        else if (cur === '0') cur = d;
        else if (cur.replace('-', '').replace('.', '').length < 15) cur += d;
        update();
      }
      function dot() {
        resetIfError();
        if (overwrite) { cur = '0.'; overwrite = false; if (op === null) expr = ''; }
        else if (!cur.includes('.')) cur += '.';
        update();
      }
      function chooseOp(nextKey) {
        resetIfError();
        const sym = nextKey === 'add' ? '+' : nextKey === 'sub' ? '-' : nextKey === 'mul' ? '*' : '/';
        if (op !== null && !overwrite) {
          const r = compute(prev, parseFloat(cur), op);
          if (r === 'Error') { cur = 'Error'; prev = null; op = null; overwrite = true; expr = `${group(fmtStr(prev))} ${OP_SYM[op] || ''}`; expr = ''; update(); return; }
          prev = parseFloat(r); cur = r;
        } else if (prev === null || op === null) prev = parseFloat(cur);
        op = sym; overwrite = true; expr = `${group(fmtNum(prev))} ${OP_SYM[sym]}`; update();
      }
      function fmtStr(n) { return n == null ? '' : String(n); }
      function equals() {
        if (op === null || prev === null) return;
        const a = prev, b = parseFloat(cur);
        expr = `${group(fmtNum(a))} ${OP_SYM[op]} ${group(cur)} =`;
        const r = compute(a, b, op);
        cur = r === 'Error' ? 'Error' : r; prev = null; op = null; overwrite = true; update();
      }
      function percent() {
        resetIfError();
        const n = parseFloat(cur);
        if (op !== null && prev !== null) cur = fmtNum(prev * n / 100); else cur = fmtNum(n / 100);
        overwrite = false; update();
      }
      function sign() {
        resetIfError();
        if (cur === '0') return;
        cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur; update();
      }
      function back() {
        if (overwrite) { cur = '0'; overwrite = false; update(); return; }
        if (cur === 'Error') { resetAll(); update(); return; }
        cur = cur.length > 1 ? cur.slice(0, -1) : '0';
        if (cur === '-') cur = '0';
        update();
      }
      function unary(kind) {
        resetIfError();
        const n = parseFloat(cur); let r, label;
        if (kind === 'recip') { label = `1/(${group(cur)})`; r = n === 0 ? 'Error' : fmtNum(1 / n); }
        else if (kind === 'sq') { label = `sqr(${group(cur)})`; r = fmtNum(n * n); }
        else { label = `√(${group(cur)})`; r = n < 0 ? 'Error' : fmtNum(Math.sqrt(n)); }
        cur = r; expr = label + (op === null ? ' =' : ''); overwrite = op === null; update();
      }
      function press(k) {
        if (/^[0-9]$/.test(k)) return digit(k);
        if (k === 'dot') return dot();
        if (k === 'add' || k === 'sub' || k === 'mul' || k === 'div') return chooseOp(k);
        if (k === 'eq') return equals();
        if (k === 'percent') return percent();
        if (k === 'sign') return sign();
        if (k === 'back') return back();
        if (k === 'ce') { resetIfError(); cur = '0'; overwrite = false; update(); return; }
        if (k === 'clear') { resetAll(); update(); return; }
        if (k === 'recip' || k === 'sq' || k === 'sqrt') return unary(k);
      }
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        press(b.dataset.k);
        try { root.focus({ preventScroll: true }); } catch (err) { root.focus(); }
      });
      root.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key; let mapped = null;
        if (/^[0-9]$/.test(k)) mapped = k;
        else if (k === '.' || k === ',') mapped = 'dot';
        else if (k === '+') mapped = 'add';
        else if (k === '-') mapped = 'sub';
        else if (k === '*' || k === 'x' || k === 'X') mapped = 'mul';
        else if (k === '/') mapped = 'div';
        else if (k === 'Enter' || k === '=') mapped = 'eq';
        else if (k === 'Backspace') mapped = 'back';
        else if (k === 'Escape' || k === 'Delete') mapped = 'clear';
        else if (k === '%') mapped = 'percent';
        if (mapped) { e.preventDefault(); press(mapped); }
        e.stopPropagation();
      });
      root.addEventListener('pointerdown', () => { if (document.activeElement !== root) setTimeout(() => { try { root.focus({ preventScroll: true }); } catch (err) { root.focus(); } }, 0); });
      update();
      setTimeout(() => { try { root.focus({ preventScroll: true }); } catch (err) { root.focus(); } }, 80);
    }
  });

  /* ────────────────────────── Paint ────────────────────────── */
  N.registerApp({
    id: 'paint', name: 'Paint', icon: 'paint', desc: 'Draw, erase and save pictures to your Pictures folder',
    keywords: 'drawing art canvas brush colors', width: 1000, height: 680, minW: 620, minH: 480, singleton: true,
    mount(api) {
      const palette = ['#111827', '#ffffff', '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#92400e', '#9ca3af'];
      let tool = 'pen', color = '#3b82f6', size = 6, drawing = false, last = null, undoStack = [];
      api.content.innerHTML = `
        <div class="paint-app">
          <div class="paint-bar">
            <div class="paint-group">
              <button class="paint-tool active" data-tool="pen" type="button" title="Brush">${N.icon('pencil', 16)}<span>Brush</span></button>
              <button class="paint-tool" data-tool="eraser" type="button" title="Eraser">${N.icon('eraser', 16)}<span>Eraser</span></button>
              <span class="paint-sep"></span>
              <div class="paint-sizes" aria-label="Brush size">
                ${[3, 6, 12, 24].map((s) => `<button class="paint-size ${s === size ? 'active' : ''}" data-size="${s}" type="button" title="${s}px" aria-label="${s} pixel brush"><i style="width:${Math.max(4, Math.round(s * 0.6))}px;height:${Math.max(4, Math.round(s * 0.6))}px"></i></button>`).join('')}
              </div>
            </div>
            <div class="paint-colors" aria-label="Colors">
              ${palette.map((c) => `<button class="paint-swatch ${c === color ? 'active' : ''}" data-color="${c}" type="button" style="--sw:${c}" title="${c}" aria-label="Color ${c}"></button>`).join('')}
              <label class="paint-custom" title="Custom color"><input type="color" id="paintCustom" value="${color}" aria-label="Custom color"><span>+</span></label>
            </div>
            <div class="paint-actions">
              <button class="soft-btn" id="paintUndo" data-paint="undo" type="button" title="Undo (Ctrl+Z)" disabled>${N.icon('undo', 14)} Undo</button>
              <button class="soft-btn" data-paint="clear" type="button">${N.icon('trash', 14)} Clear</button>
              <button class="btn-primary" data-paint="save" type="button">${N.icon('save', 14)} Save</button>
            </div>
          </div>
          <div class="paint-stage"><div class="paint-canvas-wrap"><canvas id="paintCanvas" width="960" height="600"></canvas></div></div>
          <div class="paint-status"><span id="paintInfo">Brush · 6 px</span><span>Artwork saves to <b>Pictures</b> · Ctrl+Z undoes</span></div>
        </div>`;
      const root = $('.paint-app', api.content);
      const canvas = $('#paintCanvas', root), ctx = canvas.getContext('2d');
      const infoEl = $('#paintInfo', root), undoBtn = $('#paintUndo', root);

      function blank() { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      function updateInfo() { infoEl.textContent = `${tool === 'eraser' ? 'Eraser' : 'Brush'} · ${size} px${tool === 'pen' ? ' · ' + color.toUpperCase() : ''}`; }
      function syncUi() {
        root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
        root.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('active', Number(b.dataset.size) === size));
        root.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('active', b.dataset.color === color));
        undoBtn.disabled = !undoStack.length;
        updateInfo();
      }
      function setTool(t) { tool = t; syncUi(); }
      function setColor(c) { color = c; if (tool === 'eraser') tool = 'pen'; const inp = $('#paintCustom', root); if (inp) inp.value = c; syncUi(); }
      function pushUndo() {
        try {
          undoStack.push(canvas.toDataURL('image/png'));
          if (undoStack.length > 14) undoStack.shift();
        } catch (e) {}
        undoBtn.disabled = !undoStack.length;
      }
      function undo() {
        if (!undoStack.length) return;
        const data = undoStack.pop();
        const img = new Image();
        img.onload = () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0); };
        img.src = data;
        syncUi();
      }
      function clearCanvas() { pushUndo(); blank(); syncUi(); }
      function pos(e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
      }
      function strokeStyle() {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = size;
        ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color; ctx.fillStyle = ctx.strokeStyle;
      }
      canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        pushUndo();
        drawing = true; last = pos(e);
        ctx.save(); ctx.beginPath(); ctx.arc(last.x, last.y, size / 2, 0, Math.PI * 2); ctx.fillStyle = tool === 'eraser' ? '#ffffff' : color; ctx.fill(); ctx.restore();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const p = pos(e);
        ctx.save(); strokeStyle(); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
        last = p;
      });
      const endDraw = (e) => { if (!drawing) return; drawing = false; last = null; try { canvas.releasePointerCapture(e.pointerId); } catch (err) {} syncUi(); };
      canvas.addEventListener('pointerup', endDraw);
      canvas.addEventListener('pointercancel', endDraw);
      canvas.addEventListener('pointerleave', (e) => { if (drawing && e.pointerType === 'mouse' && e.buttons === 0) endDraw(e); });

      async function saveArt() {
        const input = await N.ui.prompt('Save painting', { label: 'File name', value: 'My Artwork.png', placeholder: 'My Artwork.png', okText: 'Save to Pictures' });
        if (!input) return;
        const clean = input.replace(/[\\/:*?"<>|]/g, '').trim() || 'My Artwork.png';
        const finalName = /\.[a-z0-9]+$/i.test(clean) ? clean.replace(/\.[a-z0-9]+$/i, '.png') : clean + '.png';
        fs.ensureFolder('/Pictures');
        const target = P.join('/Pictures', finalName);
        const existing = fs.get(target);
        let data;
        try { data = canvas.toDataURL('image/png'); } catch (e) { N.addToast('Couldn’t save painting', 'The image is too large for browser storage.', { icon: 'info' }); return; }
        let savedPath;
        if (existing && existing.type === 'folder') { savedPath = fs.createFile('/Pictures', finalName, 'image', data); }
        else if (existing) {
          const ok = await N.ui.confirm('Replace painting?', `“${finalName}” already exists in Pictures. Replace it with this painting?`, { okText: 'Replace', icon: 'save' });
          if (!ok) return;
          existing.kind = 'image'; fs.writeFile(target, data, true); savedPath = target;
        } else savedPath = fs.createFile('/Pictures', finalName, 'image', data);
        N.addToast('Painting saved 🎨', `${P.base(savedPath)} was saved to Pictures. Open Photos to see it.`, { app: 'paint', timeout: 3800 });
        if (N.ui.notify) { /* keep the toast as the confirmation */ }
      }

      root.addEventListener('click', (e) => {
        const t = e.target.closest('[data-tool]'); if (t) { setTool(t.dataset.tool); return; }
        const s = e.target.closest('[data-size]'); if (s) { size = Number(s.dataset.size); syncUi(); return; }
        const c = e.target.closest('[data-color]'); if (c) { setColor(c.dataset.color); return; }
        const a = e.target.closest('[data-paint]'); if (!a) return;
        if (a.dataset.paint === 'undo') undo();
        else if (a.dataset.paint === 'clear') clearCanvas();
        else if (a.dataset.paint === 'save') saveArt();
      });
      $('#paintCustom', root).addEventListener('input', (e) => setColor(e.target.value));
      const onKey = (e) => {
        if (!N.wm.isFocused(api.id) || document.body.dataset.os !== 'desktop') return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
          if (e.target.closest && e.target.closest('input, textarea')) return;
          e.preventDefault(); undo();
        }
      };
      window.addEventListener('keydown', onKey);
      api.onClose(() => window.removeEventListener('keydown', onKey));
      blank(); syncUi();
    }
  });

  /* ────────────────────────── Terminal ────────────────────────── */
  N.registerApp({
    id: 'terminal', name: 'Terminal', icon: 'terminal', desc: 'Powerful command line for files, apps and system info',
    keywords: 'command prompt shell console cli', width: 800, height: 520, minW: 440, minH: 320, singleton: true,
    mount(api) {
      let cwd = '/';
      const history = []; let histIdx = 0;
      api.content.innerHTML = `
        <div class="terminal-app">
          <div class="terminal-chrome"><span class="tc-dots"><i></i><i></i><i></i></span><span class="tc-title">alex@nova — NovaShell</span><span class="tc-badge">bash 5.2</span></div>
          <div class="term-output" id="termOut" aria-live="polite"></div>
          <form class="term-form" id="termForm" autocomplete="off">
            <span class="term-prompt" id="termPrompt"></span>
            <input id="termInput" class="term-input" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Terminal command">
          </form>
        </div>`;
      const root = $('.terminal-app', api.content);
      const out = $('#termOut', root), input = $('#termInput', root), form = $('#termForm', root), promptEl = $('#termPrompt', root);

      function print(html, cls) { const d = document.createElement('div'); d.className = 'term-line' + (cls ? ' ' + cls : ''); d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; }
      function promptHtml() { return `<span class="term-user">alex@nova</span><span class="term-colon">:</span><span class="term-path">${esc(cwd)}</span><span class="term-sig">$</span>`; }
      function updatePrompt() { promptEl.innerHTML = promptHtml(); }
      function resolve(arg) {
        if (!arg) return cwd;
        if (arg === '~') return '/';
        if (arg === '..') return P.parent(cwd);
        if (arg === '.') return cwd;
        if (arg.startsWith('~/')) return P.norm(arg.slice(1));
        if (arg.startsWith('/')) return P.norm(arg);
        return P.norm(P.join(cwd, arg));
      }
      const err = (msg) => print(`<span class="term-err">${esc(msg)}</span>`);

      function run(raw) {
        const line = raw.trim();
        if (!line) return;
        const tokens = (line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || []).map((t) => t.replace(/^["']|["']$/g, ''));
        const cmd = (tokens.shift() || '').toLowerCase();
        const args = tokens;
        switch (cmd) {
          case 'help':
            print(`<span class="term-accent">NovaShell commands</span>`);
            print(`<div class="term-help"><b>ls</b> list files <b>cd</b> change folder <b>pwd</b> current folder <b>cat</b> show a file <b>mkdir</b> new folder <b>touch</b> new file <b>echo</b> print or write text <b>rm</b> move to Recycle Bin <b>open</b> open an app or file <b>history</b> command history <b>date</b> current date <b>whoami</b> user name <b>neofetch</b> system info <b>clear</b> clear screen <b>reboot</b> restart PC <b>shutdown</b> power off <b>exit</b> close terminal</div>`);
            break;
          case 'ls': {
            const target = resolve(args[0]); const node = fs.get(target);
            if (!node) { err(`ls: cannot access '${args[0]}': No such file or directory`); break; }
            if (node.type === 'file') { print(`<span class="term-file">${esc(P.base(target))}</span>`); break; }
            const items = fs.children(target).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1));
            if (!items.length) { print(`<span class="term-dim">(empty folder)</span>`); break; }
            print(items.map((i) => i.type === 'folder' ? `<span class="term-dir">${esc(i.name)}/</span>` : `<span class="term-file">${esc(i.name)}</span>`).join(''));
            break;
          }
          case 'cd': {
            const target = args[0] ? resolve(args[0]) : '/';
            const node = fs.get(target);
            if (!node) { err(`cd: no such file or directory: ${args[0]}`); break; }
            if (node.type !== 'folder') { err(`cd: not a directory: ${args[0]}`); break; }
            cwd = target; updatePrompt();
            break;
          }
          case 'pwd': print(esc(cwd)); break;
          case 'cat': {
            if (!args[0]) { err('usage: cat <file>'); break; }
            const target = resolve(args[0]); const node = fs.get(target);
            if (!node) { err(`cat: ${args[0]}: No such file or directory`); break; }
            if (node.type === 'folder') { err(`cat: ${args[0]}: Is a directory`); break; }
            if (node.kind === 'image') { print(`<span class="term-dim">[image · ${esc(P.base(target))} · ${N.fmtBytes((node.content || '').length)}] Use "open ${esc(P.base(target))}" to view it.</span>`); break; }
            print(`<pre class="term-pre">${esc(node.content || '')}</pre>`);
            break;
          }
          case 'mkdir': {
            if (!args[0]) { err('usage: mkdir <folder>'); break; }
            const target = resolve(args[0]); const parent = P.parent(target);
            if (!fs.get(parent) || fs.get(parent).type !== 'folder') { err(`mkdir: cannot create '${args[0]}': parent folder does not exist`); break; }
            if (fs.get(target)) { err(`mkdir: cannot create '${args[0]}': File exists`); break; }
            fs.createFolder(parent, P.base(target)); print(`<span class="term-dim">Created folder ${esc(target)}</span>`);
            break;
          }
          case 'touch': {
            if (!args[0]) { err('usage: touch <file>'); break; }
            const target = resolve(args[0]); const parent = P.parent(target);
            if (fs.get(target)) { const n = fs.get(target); if (n.type === 'file') { n.modified = Date.now(); N.store.save(); } print(`<span class="term-dim">Updated ${esc(P.base(target))}</span>`); break; }
            if (!fs.get(parent) || fs.get(parent).type !== 'folder') { err(`touch: cannot create '${args[0]}': parent folder does not exist`); break; }
            fs.createFile(parent, P.base(target), P.kindFromName(P.base(target)), '');
            print(`<span class="term-dim">Created ${esc(target)}</span>`);
            break;
          }
          case 'rm': {
            if (!args[0]) { err('usage: rm <path>'); break; }
            const target = resolve(args[0]);
            if (!fs.get(target)) { err(`rm: cannot remove '${args[0]}': No such file or directory`); break; }
            if (target === '/') { err('rm: refusing to remove This PC'); break; }
            fs.trash(target);
            print(`<span class="term-dim">Moved to Recycle Bin: ${esc(target)}</span>`);
            break;
          }
          case 'echo': {
            const gt = tokens.indexOf('>'), ggt = tokens.indexOf('>>');
            const redirAt = ggt >= 0 ? ggt : gt;
            if (redirAt < 0) { print(esc(tokens.join(' '))); break; }
            const append = ggt >= 0; const text = tokens.slice(0, redirAt).join(' ') + '\n';
            const destArg = tokens[redirAt + 1];
            if (!destArg) { err('usage: echo <text> > <file>'); break; }
            const target = resolve(destArg); const parent = P.parent(target); const existing = fs.get(target);
            if (existing && existing.type === 'folder') { err(`echo: ${destArg}: Is a directory`); break; }
            if (!existing) {
              if (!fs.get(parent) || fs.get(parent).type !== 'folder') { err(`echo: ${destArg}: No such directory`); break; }
              fs.createFile(parent, P.base(target), P.kindFromName(P.base(target)), text);
            } else {
              const next = (append ? (existing.content || '') : '') + text;
              fs.writeFile(target, next);
            }
            break;
          }
          case 'open': {
            if (!args[0]) { err('usage: open <app|file>'); break; }
            const key = args[0].toLowerCase();
            if (N.orderedApps().some((a) => a.id === key)) { N.openApp(key); print(`<span class="term-dim">Opening ${esc(key)}…</span>`); break; }
            const target = resolve(args[0]);
            if (fs.get(target)) { N.openFile(target); print(`<span class="term-dim">Opening ${esc(target)}…</span>`); break; }
            err(`open: '${args[0]}' is not an installed app or a file`);
            break;
          }
          case 'clear': out.innerHTML = ''; break;
          case 'date': print(esc(new Date().toString())); break;
          case 'whoami': print('alex'); break;
          case 'history': history.forEach((h, i) => print(`<span class="term-dim">${String(i + 1).padStart(3, ' ')}</span>  ${esc(h)}`)); break;
          case 'neofetch': {
            const logo = [
              '        ▄▄▄▄▄▄▄▄        ',
              '     ▄████████████▄     ',
              '   ▄████▀▀    ▀▀████▄   ',
              '  ████▀  ▄▄▄▄▄▄  ▀████  ',
              ' ████   ████████   ████ ',
              ' ████   ███  ███   ████ ',
              ' ████   ███  ███   ████ ',
              '  ████▄  ▀▀▀▀▀▀  ▄████  ',
              '   ▀████▄▄    ▄▄████▀   ',
              '     ▀████████████▀     ',
              '        ▀▀▀▀▀▀▀▀        '
            ].join('\n');
            print(`<div class="term-fetch"><pre class="term-logo">${esc(logo)}</pre><div class="term-specs"><div><b>alex</b>@<b>nova</b></div><div class="term-dim">──────────────────</div><div><span>OS</span>NovaOS 11 Pro · x86_64</div><div><span>Host</span>NovaBook Pro 14</div><div><span>Kernel</span>7.4.2-nova</div><div><span>Shell</span>NovaShell 5.2</div><div><span>DE</span>Nova Desktop 11</div><div><span>Resolution</span>${window.innerWidth}×${window.innerHeight}</div><div><span>Memory</span>6.2 GB / 16 GB</div><div><span>Storage</span>${(fs.stats().bytes / 1024).toFixed(1)} KB used</div></div></div>`);
            break;
          }
          case 'reboot': print(`<span class="term-dim">Restarting NovaOS…</span>`); setTimeout(() => N.os && N.os.restart(), 420); break;
          case 'shutdown': print(`<span class="term-dim">Shutting down…</span>`); setTimeout(() => N.os && N.os.shutdown(), 420); break;
          case 'exit': api.close(); break;
          case 'sudo': err('alex is not in the sudoers file. This incident will be reported. (Just kidding.)'); break;
          default: err(`${cmd}: command not found. Type "help" for available commands.`);
        }
      }

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = input.value;
        print(`${promptHtml()} <span class="term-cmd">${esc(raw)}</span>`);
        input.value = '';
        if (raw.trim()) {
          if (history[history.length - 1] !== raw.trim()) history.push(raw.trim());
          if (history.length > 60) history.shift();
          histIdx = history.length;
          run(raw);
          out.scrollTop = out.scrollHeight;
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { e.preventDefault(); if (histIdx > 0) { histIdx--; input.value = history[histIdx] || ''; setTimeout(() => input.setSelectionRange(input.value.length, input.value.length), 0); } }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (histIdx < history.length - 1) { histIdx++; input.value = history[histIdx] || ''; } else { histIdx = history.length; input.value = ''; } }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
      });
      root.addEventListener('click', () => { if (!String(window.getSelection() || '')) input.focus(); });

      updatePrompt();
      print(`<span class="term-brand">NovaOS Terminal</span> <span class="term-dim">· NovaShell 5.2 · build 26H2</span>`);
      print(`<span class="term-dim">Welcome, Alex. Type <b class="term-accent">help</b> to explore, or try <b class="term-accent">neofetch</b>.</span>`);
      print('');
      setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 80);
    }
  });

  /* ────────────────────────── Settings ────────────────────────── */
  N.registerApp({
    id: 'settings', name: 'Settings', icon: 'settings', desc: 'Personalize wallpapers, colors, touchpad and system',
    keywords: 'control panel personalization wallpaper accent touchpad display about', width: 960, height: 650, minW: 560, minH: 440, singleton: true,
    mount(api) {
      const tabs = [
        { id: 'personalization', label: 'Personalization', icon: 'palette' },
        { id: 'touchpad', label: 'Touchpad', icon: 'trackpad' },
        { id: 'system', label: 'System', icon: 'monitor' },
        { id: 'about', label: 'About', icon: 'info' }
      ];
      let tab = (api.payload && api.payload.tab) || 'personalization';
      api.content.innerHTML = `
        <div class="settings-app">
          <aside class="settings-side">
            <div class="settings-user"><span class="mini-avatar big">AM</span><div><strong>Alex Morgan</strong><small>Local account</small></div></div>
            <nav class="settings-nav" id="setNav"></nav>
            <div class="settings-side-foot"><span>NovaOS 11 Pro</span><small>Build 26H2.2612</small></div>
          </aside>
          <main class="settings-main" id="setMain"></main>
        </div>`;
      const root = $('.settings-app', api.content);
      const nav = $('#setNav', root), main = $('#setMain', root);

      function renderNav() {
        nav.innerHTML = tabs.map((t) => `<button class="set-nav-btn ${t.id === tab ? 'active' : ''}" data-set-tab="${t.id}" type="button">${N.icon(t.icon, 18)}<span>${t.label}</span></button>`).join('');
      }
      function toggleRow(title, desc, on, action, icon) {
        return `<div class="set-row"><div class="set-row-copy">${icon ? `<span class="set-row-ic">${N.icon(icon, 18)}</span>` : ''}<div><strong>${esc(title)}</strong><small>${esc(desc)}</small></div></div><button class="switch ${on ? 'on' : ''}" type="button" role="switch" aria-checked="${on}" ${action}><i></i></button></div>`;
      }

      function panelHtml() {
        const t = tabs.find((x) => x.id === tab) || tabs[0];
        const s = state.settings;
        let body = '';
        if (tab === 'personalization') {
          const cur = N.wallpapers[s.wallpaper] || N.wallpapers.aurora;
          body = `
            <div class="wp-hero" style="background-image:${esc(cur.css)}"><div class="wp-hero-shade"></div><div class="wp-hero-copy"><span>Current wallpaper</span><strong>${esc(cur.name)}</strong></div></div>
            <section class="set-section"><div class="set-section-head"><h2>Choose a wallpaper</h2><p>Five hand-crafted scenes, drawn as vectors so they look sharp at any size.</p></div>
              <div class="wp-grid">${Object.entries(N.wallpapers).map(([k, v]) => `<button class="wp-card ${s.wallpaper === k ? 'active' : ''}" data-wp="${k}" type="button"><span class="wp-thumb" style="background-image:${esc(v.css)}">${s.wallpaper === k ? `<i class="wp-check">${N.icon('check', 12)}</i>` : ''}</span><span class="wp-name">${esc(v.name)}</span></button>`).join('')}</div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Accent color</h2><p>Used for buttons, highlights, the boot loader and the taskbar glow.</p></div>
              <div class="accent-grid">${Object.entries(N.accents).map(([k, v]) => `<button class="accent-card ${s.accent === k ? 'active' : ''}" data-accent="${k}" type="button"><i style="background:linear-gradient(135deg, ${v.a}, ${v.b})"></i><span>${esc(v.name)}</span></button>`).join('')}</div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Effects</h2></div>
              <div class="set-card">${toggleRow('Reduce motion', 'Turn off background animations and window transitions.', !!s.reduceMotion, 'data-toggle="reduceMotion"', 'moon')}</div>
            </section>`;
        } else if (tab === 'touchpad') {
          const active = N.trackpad && N.trackpad.isActive();
          const sens = Number(s.trackpadSensitivity) || 1.4;
          body = `
            <div class="tp-hero"><div class="tp-hero-art"><span class="tp-hero-pad"><i></i></span><span class="tp-hero-cursor">${N.icon('back', 20)}</span></div><div><strong>Turn your screen into a touchpad</strong><p>No mouse? No problem. Touchpad mode places a clickable virtual cursor on screen and gives you a responsive trackpad surface to steer it.</p><button class="${active ? 'btn-ghost-dark' : 'btn-primary'}" data-action="toggle-trackpad" type="button">${active ? 'Turn off Touchpad mode' : 'Turn on Touchpad mode'}</button></div></div>
            <section class="set-section"><div class="set-section-head"><h2>Pointer speed</h2><p>How far the cursor travels for each centimetre of finger movement.</p></div>
              <div class="set-card"><div class="set-slider-row"><span>Slow</span><input type="range" id="tpSens" min="0.8" max="2.4" step="0.1" value="${sens}" aria-label="Touchpad sensitivity"><span>Fast</span><b id="tpSensVal">${sens.toFixed(1)}×</b></div></div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>How it works</h2></div>
              <div class="tp-steps">
                <div><b>1</b><strong>Drag to move</strong><span>Slide one finger across the pad. The virtual arrow follows you.</span></div>
                <div><b>2</b><strong>Tap to click</strong><span>Tap once for a click, twice quickly for a double-click.</span></div>
                <div><b>3</b><strong>Two fingers = right click</strong><span>Tap with two fingers, or use the Right click button on the pad.</span></div>
                <div><b>4</b><strong>Hold & drag</strong><span>Hold Left click on the pad while moving to drag windows or select text.</span></div>
              </div>
            </section>
            <div class="set-note">${N.icon('info', 15)} Press <kbd>F2</kbd> anywhere on the desktop to toggle Touchpad mode. Moving your physical mouse also switches back automatically.</div>`;
        } else if (tab === 'system') {
          body = `
            <section class="set-section"><div class="set-section-head"><h2>Display & sound</h2><p>Adjust brightness and system volume. Changes apply instantly.</p></div>
              <div class="set-card">
                <div class="set-slider-row"><span class="sl-ic">${N.icon('sun', 18)}</span><span>Brightness</span><input type="range" id="setBrightness" min="45" max="100" step="1" value="${s.brightness == null ? 100 : s.brightness}" aria-label="Brightness"><b id="setBrightnessVal">${s.brightness == null ? 100 : s.brightness}%</b></div>
                <div class="set-slider-row"><span class="sl-ic">${N.icon('volume', 18)}</span><span>Volume</span><input type="range" id="setVolume" min="0" max="100" step="1" value="${s.volume == null ? 68 : s.volume}" aria-label="Volume"><b id="setVolumeVal">${s.volume == null ? 68 : s.volume}</b></div>
              </div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Browser</h2><p>Pick the default search engine used by Nova Browser and the search box.</p></div>
              <div class="set-card"><div class="set-row"><div class="set-row-copy"><span class="set-row-ic">${N.icon('search', 18)}</span><div><strong>Default search engine</strong><small>Live results still combine DuckDuckGo Instant Answers with Wikipedia.</small></div></div>
                <select class="set-select" id="setEngine" aria-label="Default search engine">${Object.entries(N.engines).map(([k, v]) => `<option value="${k}" ${k === (s.engine || 'duckduckgo') ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div></div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Preferences</h2></div>
              <div class="set-card">${toggleRow('Reduce motion', 'Minimize animations for a calmer, faster interface.', !!s.reduceMotion, 'data-toggle="reduceMotion"', 'moon')}
              ${toggleRow('Safe mode look', 'Disable wallpaper effects and show the PC in safe mode.', !!s.safeMode, 'data-toggle="safeMode"', 'shield')}</div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Reset preferences</h2><p>Return wallpaper, accent, touchpad, browser and system preferences to their defaults. Your files are kept.</p></div>
              <button class="btn-ghost-dark" data-action="reset-settings" type="button">${N.icon('reload', 15)} Reset settings to defaults</button>
            </section>`;
        } else {
          body = `
            <div class="about-hero"><div class="about-logo">N</div><div class="about-copy"><h2>NovaOS 11 Pro</h2><p>Version 26H2 · Build 2612.1000 · Nova Desktop Experience</p></div><span class="about-pill">${N.icon('check', 12)} Up to date</span></div>
            <section class="set-section"><div class="set-section-head"><h2>Device specifications</h2></div>
              <div class="spec-grid">
                <div><span>Device name</span><strong>NOVA-PC</strong></div>
                <div><span>Processor</span><strong>NovaCore i9 · 12 cores @ 3.8 GHz</strong></div>
                <div><span>Installed RAM</span><strong>16.0 GB LPDDR5</strong></div>
                <div><span>Storage</span><strong>512 GB NVMe SSD</strong></div>
                <div><span>Graphics</span><strong>NovaGraphics Iris Xe</strong></div>
                <div><span>System type</span><strong>64-bit browser OS</strong></div>
                <div><span>Resolution</span><strong>${window.innerWidth} × ${window.innerHeight}</strong></div>
                <div><span>Files</span><strong>${fs.stats().files} files · ${fs.stats().folders} folders</strong></div>
              </div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>Updates</h2><p>NovaOS 11 is current. Security definitions and wallpapers are included in this build.</p></div>
              <div class="about-actions"><button class="btn-primary" data-action="check-updates" type="button">${N.icon('reload', 15)} Check for updates</button><button class="btn-danger-ghost" data-action="reset-pc" type="button">${N.icon('trash', 15)} Reset this PC</button></div>
            </section>
            <section class="set-section"><div class="set-section-head"><h2>About this experience</h2></div>
              <div class="set-card about-credit"><p><strong>NovaOS</strong> is a complete desktop experience built with vanilla HTML, CSS and JavaScript. Everything you create is stored privately in this browser's local storage.</p><p>Live search combines the <b>DuckDuckGo Instant Answer API</b> and <b>Wikipedia's search API</b>. Web pages are read through Jina Reader, and full search results open on the real DuckDuckGo, Google, Bing, Brave or Wikipedia sites. All wallpapers, icons and games are original to this project.</p></div>
            </section>`;
        }
        return `<header class="set-head"><div><h1>${esc(t.label)}</h1><p>${{ personalization: 'Make this PC feel like yours.', touchpad: 'Control the pointer without a mouse.', system: 'Display, sound, browser and preferences.', about: 'Device information, updates and OS details.' }[t.id]}</p></div><span class="set-head-ic">${N.icon(t.icon, 22)}</span></header><div class="set-body">${body}</div>`;
      }
      function renderMain() { main.innerHTML = panelHtml(); main.scrollTop = 0; }
      function render() { renderNav(); renderMain(); }

      root.addEventListener('click', async (e) => {
        const navB = e.target.closest('[data-set-tab]');
        if (navB) { tab = navB.dataset.setTab; render(); return; }
        const wp = e.target.closest('[data-wp]');
        if (wp) { N.updateSetting('wallpaper', wp.dataset.wp); renderMain(); return; }
        const ac = e.target.closest('[data-accent]');
        if (ac) { N.updateSetting('accent', ac.dataset.accent); renderMain(); return; }
        const tg = e.target.closest('[data-toggle]');
        if (tg) {
          const key = tg.dataset.toggle;
          N.updateSetting(key, !state.settings[key]);
          renderMain();
          N.addToast(key === 'reduceMotion' ? 'Reduce motion' : 'Safe mode look', state.settings[key] ? 'Turned on.' : 'Turned off.', { icon: key === 'reduceMotion' ? 'moon' : 'shield', timeout: 1800 });
          return;
        }
        const act = e.target.closest('[data-action]');
        if (!act) return;
        const action = act.dataset.action;
        if (action === 'toggle-trackpad') {
          if (N.trackpad) N.trackpad.toggle();
          setTimeout(() => { if (main.isConnected) renderMain(); }, 30);
        } else if (action === 'reset-settings') {
          const ok = await N.ui.confirm('Reset settings to defaults?', 'Wallpaper, accent color, touchpad sensitivity, browser engine and system preferences will return to their defaults. Your files, photos and game records are kept.', { okText: 'Reset settings', danger: true, icon: 'reload' });
          if (!ok) return;
          const defs = N.store.freshState().settings;
          state.settings = Object.assign(state.settings, defs);
          N.store.save(); N.applySettings();
          if (N.trackpad) N.trackpad.refresh();
          renderMain();
          N.addToast('Settings reset', 'Your preferences are back to their defaults.', { icon: 'check', timeout: 2600 });
        } else if (action === 'check-updates') {
          act.disabled = true; act.innerHTML = `${N.icon('reload', 15)} Checking…`;
          setTimeout(() => {
            if (!main.isConnected) return;
            N.ui.notify('NovaOS is up to date', 'You’re running the latest version, 26H2 (build 2612.1000).', { app: 'settings', timeout: 3400 });
            act.disabled = false; act.innerHTML = `${N.icon('check', 15)} You’re up to date`;
          }, 900);
        } else if (action === 'reset-pc') {
          const ok = await N.ui.confirm('Reset this PC?', 'This permanently removes every file, folder, painting, note, setting and high score stored by NovaOS, then restarts the computer.', { okText: 'Reset and restart', danger: true, icon: 'trash' });
          if (!ok) return;
          N.store.disableSaving();
          try { localStorage.removeItem(N.store.KEY); } catch (err) {}
          N.os.restart();
        }
      });
      root.addEventListener('input', (e) => {
        const el = e.target;
        if (el.id === 'tpSens') {
          const v = Number(el.value); N.updateSetting('trackpadSensitivity', v);
          if (N.trackpad) N.trackpad.refresh();
          const lab = $('#tpSensVal', root); if (lab) lab.textContent = v.toFixed(1) + '×';
        } else if (el.id === 'setBrightness') {
          const v = Number(el.value); N.updateSetting('brightness', v);
          const lab = $('#setBrightnessVal', root); if (lab) lab.textContent = v + '%';
        } else if (el.id === 'setVolume') {
          const v = Number(el.value); N.updateSetting('volume', v);
          const lab = $('#setVolumeVal', root); if (lab) lab.textContent = String(v);
        }
      });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'setEngine') {
          const v = e.target.value; if (!N.engines[v]) return;
          N.updateSetting('engine', v);
          N.addToast('Search engine updated', `${N.engines[v].name} is now the default in Nova Browser.`, { app: 'browser', timeout: 2400 });
        }
      });
      api.onPayload((p) => { if (p && p.tab && tabs.some((t) => t.id === p.tab)) { tab = p.tab; render(); } });
      render();
    }
  });
})();
