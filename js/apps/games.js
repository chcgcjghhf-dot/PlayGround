/* Games: Minesweeper + 2048, both fully playable and persistent. */
(function () {
  'use strict';
  const N = window.Nova;
  const { $, esc } = N;
  const state = N.store.state;

  const FLAG_SVG = `<svg class="ms-flag" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.2h2v17.6H7z" fill="#475569"/><path d="M6 4h2.2v10H6z" fill="#334155"/><path d="M9.5 4.2l9.5 3.9-9.5 3.9z" fill="#ef4444"/><path d="M9.5 4.2l9.5 3.9-4.4 1.8z" fill="#f87171"/><path d="M5 20.2h9v1.7H5z" rx="1" fill="#334155"/></svg>`;
  const MINE_SVG = `<svg class="ms-mine" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#0f172a" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></g><circle cx="12" cy="12" r="6.2" fill="#111827"/><circle cx="9.8" cy="9.8" r="1.8" fill="#fff" opacity=".65"/></svg>`;

  /* ────────────────────────── Minesweeper ────────────────────────── */
  const MS_LEVELS = {
    easy: { label: 'Easy', cols: 9, rows: 9, mines: 10 },
    medium: { label: 'Medium', cols: 12, rows: 12, mines: 24 },
    hard: { label: 'Hard', cols: 16, rows: 14, mines: 42 }
  };
  const pad3 = (n) => (n < 0 ? '-' + String(Math.min(99, Math.abs(n))).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0'));
  const fmtClock = (s) => String(Math.min(999, s)).padStart(3, '0');

  N.registerApp({
    id: 'minesweeper',
    name: 'Minesweeper',
    icon: 'minesweeper',
    desc: 'Clear the field without hitting a mine',
    keywords: 'game puzzle mines flags classic',
    width: 720, height: 660, minW: 420, minH: 500,
    mount(api) {
      let level = 'easy', cols = 9, rows = 9, mineCount = 10;
      let board = [], started = false, over = false, won = false, firstClick = true;
      let flags = 0, revealed = 0, seconds = 0, timerId = null, flagMode = false;
      const bests = (state.games.minesweeper.best = state.games.minesweeper.best || {});

      api.content.innerHTML = `
        <div class="ms-app">
          <div class="ms-top">
            <div class="ms-brand"><span class="ms-brand-icon">${N.appIcon('minesweeper', 30)}</span><div><strong>Minesweeper</strong><small>Clear every safe square</small></div></div>
            <div class="ms-levels" role="tablist" aria-label="Difficulty">
              ${Object.entries(MS_LEVELS).map(([k, v]) => `<button class="ms-level ${k === level ? 'active' : ''}" data-ms-level="${k}" type="button">${v.label}</button>`).join('')}
            </div>
          </div>
          <div class="ms-hud">
            <div class="ms-counter" title="Mines remaining"><span class="ms-counter-ic">${MINE_SVG}</span><span id="msMines">${pad3(mineCount)}</span></div>
            <button class="ms-face" id="msReset" type="button" title="New game" aria-label="New game">🙂</button>
            <div class="ms-hud-right">
              <button class="ms-mode ${flagMode ? 'active' : ''}" id="msMode" type="button" title="Toggle flag mode for touch input">${FLAG_SVG}<span>Flag mode</span></button>
              <div class="ms-counter" title="Elapsed time"><span class="ms-clock-ic">${N.icon('clock', 16)}</span><span id="msTimer">000</span></div>
            </div>
          </div>
          <div class="ms-stage">
            <div class="ms-board-wrap"><div class="ms-board" id="msBoard" role="grid" aria-label="Minesweeper board"></div></div>
            <div class="ms-winbar" id="msWinbar" hidden></div>
          </div>
          <div class="ms-foot"><span><b>Left-click</b> reveal</span><span><b>Right-click</b> or <b>Flag mode</b> to flag</span><span><b>Double-click</b> a number to clear around it</span><span class="ms-best" id="msBest"></span></div>
        </div>`;

      const root = $('.ms-app', api.content);
      const boardEl = $('#msBoard', root);
      const wrapEl = $('.ms-board-wrap', root);

      function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
      function startTimer() {
        stopTimer();
        timerId = setInterval(() => {
          if (over) { stopTimer(); return; }
          seconds = Math.min(999, seconds + 1);
          const el = $('#msTimer', root); if (el) el.textContent = fmtClock(seconds);
        }, 1000);
      }
      function resetTimerDisplay() { const el = $('#msTimer', root); if (el) el.textContent = fmtClock(seconds); }
      function updateBestLabel() {
        const b = bests[level];
        const el = $('#msBest', root); if (el) el.textContent = b ? `Best · ${b}s` : 'No best time yet';
      }

      function newGame(lv) {
        if (lv && MS_LEVELS[lv]) level = lv;
        const cfg = MS_LEVELS[level];
        cols = cfg.cols; rows = cfg.rows; mineCount = cfg.mines;
        board = Array.from({ length: rows * cols }, () => ({ mine: false, adj: 0, revealed: false, flagged: false, wrong: false, exploded: false }));
        started = false; over = false; won = false; firstClick = true; flags = 0; revealed = 0; seconds = 0;
        stopTimer();
        root.querySelectorAll('.ms-level').forEach((b) => b.classList.toggle('active', b.dataset.msLevel === level));
        layout();
        render();
      }

      function neighbors(i) {
        const r = Math.floor(i / cols), c = i % cols, out = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
        }
        return out;
      }

      function placeMines(safeIndex) {
        const safe = new Set([safeIndex, ...neighbors(safeIndex)]);
        const pool = [];
        for (let i = 0; i < board.length; i++) if (!safe.has(i)) pool.push(i);
        // Fisher–Yates
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        const total = Math.min(mineCount, pool.length);
        for (let k = 0; k < total; k++) board[pool[k]].mine = true;
        for (let i = 0; i < board.length; i++) board[i].adj = neighbors(i).filter((n) => board[n].mine).length;
      }

      function floodReveal(start) {
        const stack = [start];
        while (stack.length) {
          const i = stack.pop(); const cell = board[i];
          if (cell.revealed || cell.flagged || cell.mine) continue;
          cell.revealed = true; revealed++;
          if (cell.adj === 0) neighbors(i).forEach((n) => { if (!board[n].revealed && !board[n].flagged) stack.push(n); });
        }
      }

      function revealCell(i) {
        const cell = board[i];
        if (over || cell.flagged || cell.revealed) return;
        if (firstClick) {
          firstClick = false; started = true;
          placeMines(i);
          startTimer();
        }
        if (cell.mine) {
          cell.revealed = true; cell.exploded = true; over = true; won = false;
          board.forEach((c) => { if (c.mine) { c.revealed = true; if (c.flagged) c.flagged = false; } if (c.flagged && !c.mine) c.wrong = true; });
          stopTimer(); render();
          N.addToast('Boom! Mine hit', 'Don’t worry — press the smiley to start a fresh field.', { timeout: 3200 });
          return;
        }
        floodReveal(i);
        if (revealed >= cols * rows - mineCount) {
          over = true; won = true;
          board.forEach((c) => { if (c.mine && !c.flagged) { c.flagged = true; flags++; } });
          stopTimer();
          const prev = bests[level];
          const isBest = !prev || seconds < prev;
          if (isBest) { bests[level] = seconds; N.store.save(); }
          render();
          N.ui.notify('You cleared the field! 🏆', `${MS_LEVELS[level].label} · ${seconds}s${isBest ? ' · new best time!' : ''}`, { app: 'minesweeper', icon: 'star', timeout: 4600 });
          return;
        }
        render();
      }

      function toggleFlag(i) {
        const cell = board[i];
        if (over || cell.revealed) return;
        cell.flagged = !cell.flagged;
        flags += cell.flagged ? 1 : -1;
        render();
      }

      function chord(i) {
        const cell = board[i];
        if (over || !cell.revealed || !cell.adj) return;
        const ns = neighbors(i);
        if (ns.filter((n) => board[n].flagged).length !== cell.adj) return;
        let boom = false;
        ns.forEach((n) => { if (!board[n].flagged && !board[n].revealed && board[n].mine) boom = true; });
        if (boom) { const m = ns.find((n) => board[n].mine && !board[n].flagged && !board[n].revealed); revealCell(m); }
        else ns.forEach((n) => { if (!board[n].flagged && !board[n].revealed) revealCell(n); });
      }

      function render() {
        if (!root.isConnected) return;
        boardEl.style.setProperty('--cols', cols);
        boardEl.style.setProperty('--rows', rows);
        let html = '';
        for (let i = 0; i < board.length; i++) {
          const c = board[i];
          let cls = 'ms-cell', inner = '';
          if (c.revealed) {
            cls += ' revealed';
            if (c.mine) { cls += c.exploded ? ' exploded' : ' mine-cell'; inner = MINE_SVG; }
            else if (c.adj > 0) { cls += ' n' + c.adj; inner = String(c.adj); }
          } else {
            cls += ' covered';
            if (c.flagged) { cls += c.wrong ? ' wrong' : ' flagged'; inner = FLAG_SVG; }
          }
          html += `<button class="${cls}" data-ms-cell="${i}" type="button" role="gridcell" aria-label="Row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}${c.revealed ? ' revealed' : c.flagged ? ' flagged' : ' hidden'}">${inner}</button>`;
        }
        boardEl.innerHTML = html;
        const mEl = $('#msMines', root); if (mEl) mEl.textContent = pad3(mineCount - flags);
        resetTimerDisplay();
        const face = $('#msReset', root);
        if (face) { face.textContent = over ? (won ? '😎' : '😵') : '🙂'; face.title = over ? 'Play again' : 'New game'; }
        const mode = $('#msMode', root); if (mode) mode.classList.toggle('active', flagMode);
        const bar = $('#msWinbar', root);
        if (bar) {
          if (won) { bar.hidden = false; bar.className = 'ms-winbar win'; bar.innerHTML = `<strong>Field cleared in ${seconds}s!</strong><span>${bests[level] === seconds ? 'New personal best ✨' : 'Great sweeping!'}</span><button type="button" data-ms="new">Play again</button>`; }
          else if (over) { bar.hidden = false; bar.className = 'ms-winbar lose'; bar.innerHTML = `<strong>Mine hit!</strong><span>Take a breath and try again.</span><button type="button" data-ms="new">New game</button>`; }
          else { bar.hidden = true; bar.innerHTML = ''; }
        }
        updateBestLabel();
        layout();
      }

      function layout() {
        if (!wrapEl || !wrapEl.clientWidth || !cols) return;
        const availW = wrapEl.clientWidth - 12, availH = wrapEl.clientHeight - 12;
        const gap = 4;
        const cell = Math.max(16, Math.floor(Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows, 42)));
        boardEl.style.setProperty('--cell', cell + 'px');
        boardEl.style.setProperty('--gap', gap + 'px');
        boardEl.style.setProperty('--font', Math.max(11, Math.round(cell * 0.48)) + 'px');
      }

      boardEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ms-cell]'); if (!b) return;
        const i = Number(b.dataset.msCell);
        if (flagMode) toggleFlag(i); else revealCell(i);
      });
      boardEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const b = e.target.closest('[data-ms-cell]'); if (!b) return;
        toggleFlag(Number(b.dataset.msCell));
      });
      boardEl.addEventListener('dblclick', (e) => {
        const b = e.target.closest('[data-ms-cell]'); if (!b) return;
        chord(Number(b.dataset.msCell));
      });
      root.addEventListener('click', (e) => {
        const lv = e.target.closest('[data-ms-level]');
        if (lv) { newGame(lv.dataset.msLevel); return; }
        if (e.target.closest('#msReset')) { newGame(); return; }
        if (e.target.closest('#msMode')) { flagMode = !flagMode; render(); return; }
        if (e.target.closest('[data-ms="new"]')) { newGame(); return; }
      });
      api.onResize(layout);
      api.onClose(stopTimer);
      newGame(level);
    }
  });

  /* ────────────────────────── 2048 ────────────────────────── */
  N.registerApp({
    id: 'game2048',
    name: '2048',
    icon: 'game2048',
    desc: 'Slide, merge and reach the 2048 tile',
    keywords: 'game puzzle numbers tiles 2048',
    width: 560, height: 660, minW: 360, minH: 540,
    mount(api) {
      const SIZE = 4;
      let grid = [], score = 0, best = (state.games.game2048 && state.games.game2048.best) || 0;
      let won = false, keepGoing = false, over = false, history = [], news = new Set(), merges = new Set();
      let bonus2048 = false;

      api.content.innerHTML = `
        <div class="g2048-app">
          <div class="g2048-head">
            <div class="g2048-title"><span class="g2048-badge">2048</span><div><strong>2048</strong><small>Join the numbers, reach <b>2048</b>!</small></div></div>
            <div class="g2048-scores">
              <div class="g2048-score"><span>Score</span><strong id="gScore">0</strong></div>
              <div class="g2048-score"><span>Best</span><strong id="gBest">0</strong></div>
            </div>
          </div>
          <div class="g2048-bar">
            <p>Use <b>arrow keys</b>, <b>WASD</b>, swipe, or the pad below.</p>
            <div class="g2048-btns"><button class="soft-btn" id="gUndo" type="button">${N.icon('undo', 14)} Undo</button><button class="btn-primary g-new" id="gNew" type="button">New Game</button></div>
          </div>
          <div class="g2048-play">
            <div class="g2048-board" id="gBoard" aria-label="2048 board">
              <div class="g2048-bg">${'<i></i>'.repeat(16)}</div>
              <div class="g2048-tiles" id="gTiles"></div>
              <div class="g2048-overlay" id="gOverlay" hidden></div>
            </div>
            <div class="g2048-pad" aria-label="Move tiles">
              <button data-dir="up" type="button" aria-label="Move up">▲</button>
              <div><button data-dir="left" type="button" aria-label="Move left">◀</button><button data-dir="down" type="button" aria-label="Move down">▼</button><button data-dir="right" type="button" aria-label="Move right">▶</button></div>
            </div>
          </div>
        </div>`;

      const root = $('.g2048-app', api.content);
      const tilesEl = $('#gTiles', root), overlay = $('#gOverlay', root), boardEl = $('#gBoard', root);

      const emptyGrid = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      const copyGrid = (g) => g.map((r) => r.slice());

      function addRandomTile(mark) {
        const open = [];
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!grid[r][c]) open.push([r, c]);
        if (!open.length) return;
        const [r, c] = open[Math.floor(Math.random() * open.length)];
        grid[r][c] = Math.random() < 0.9 ? 2 : 4;
        if (mark) news.add(r * SIZE + c);
      }

      function newGame(silent) {
        grid = emptyGrid(); score = 0; won = false; keepGoing = false; over = false; history = []; news = new Set(); merges = new Set(); bonus2048 = false;
        addRandomTile(true); addRandomTile(true);
        render();
        if (!silent) N.addToast('New game started', 'Slide the tiles to combine matching numbers.', { timeout: 2200 });
      }

      function tileClass(v) {
        if (v <= 2048) return 'v' + v;
        if (v <= 16384) return 'v-super';
        return 'v-mega';
      }

      function render() {
        if (!root.isConnected) return;
        let html = '';
        const flat = [];
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) flat.push(grid[r][c]);
        flat.forEach((v, idx) => {
          if (!v) { html += `<div class="g-cell"></div>`; return; }
          const cls = ['g-tile', tileClass(v)];
          if (news.has(idx)) cls.push('new');
          if (merges.has(idx)) cls.push('merged');
          html += `<div class="${cls.join(' ')}">${v}</div>`;
        });
        tilesEl.innerHTML = html;
        $('#gScore', root).textContent = score.toLocaleString();
        $('#gBest', root).textContent = best.toLocaleString();
        const undo = $('#gUndo', root); undo.disabled = !history.length;
        if (won && !keepGoing && !over) {
          overlay.hidden = false;
          overlay.innerHTML = `<div class="g-overlay-card win"><span class="g-overlay-emoji">🏆</span><h2>You made 2048!</h2><p>Nicely played. Keep going for 4096 — or start fresh.</p><div><button class="btn-primary" data-g="keep" type="button">Keep going</button><button class="btn-ghost-dark" data-g="new" type="button">New game</button></div></div>`;
        } else if (over) {
          overlay.hidden = false;
          overlay.innerHTML = `<div class="g-overlay-card lose"><span class="g-overlay-emoji">🧩</span><h2>No moves left</h2><p>You scored <strong>${score.toLocaleString()}</strong> points. So close — one more try?</p><div><button class="btn-primary" data-g="new" type="button">Try again</button><button class="btn-ghost-dark" data-g="undo" type="button" ${history.length ? '' : 'disabled'}>Undo last move</button></div></div>`;
        } else { overlay.hidden = true; overlay.innerHTML = ''; }
      }

      function canMove() {
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
          if (!grid[r][c]) return true;
          if (r + 1 < SIZE && grid[r][c] === grid[r + 1][c]) return true;
          if (c + 1 < SIZE && grid[r][c] === grid[r][c + 1]) return true;
        }
        return false;
      }

      function move(dir) {
        if (over || (won && !keepGoing)) return;
        const prev = { grid: copyGrid(grid), score, won, keepGoing, bonus2048 };
        const before = JSON.stringify(grid);
        news = new Set(); merges = new Set();
        let gained = 0, got2048 = false;
        const coords = (line, i) => {
          // i is row index, line is position index along the line
          if (dir === 'left' || dir === 'right') {
            const c = dir === 'left' ? line : SIZE - 1 - line;
            return [i, c];
          }
          const r = dir === 'up' ? line : SIZE - 1 - line;
          return [r, i];
        };
        for (let i = 0; i < SIZE; i++) {
          const vals = [];
          for (let l = 0; l < SIZE; l++) { const [r, c] = coords(l, i); vals.push(grid[r][c]); }
          const arr = vals.filter((v) => v);
          const out = [], mergedFrom = [];
          for (let k = 0; k < arr.length; k++) {
            if (k + 1 < arr.length && arr[k] === arr[k + 1]) {
              const nv = arr[k] * 2; out.push(nv); mergedFrom.push(nv); gained += nv;
              if (nv === 2048) got2048 = true;
              k++;
            } else out.push(arr[k]);
          }
          while (out.length < SIZE) out.push(0);
          for (let l = 0; l < SIZE; l++) {
            const [r, c] = coords(l, i);
            grid[r][c] = out[l];
            if (out[l] && mergedFrom.includes(out[l])) merges.add(r * SIZE + c);
          }
        }
        if (JSON.stringify(grid) === before) { news = new Set(); merges = new Set(); return; }
        history.push(prev);
        if (history.length > 12) history.shift();
        score += gained;
        if (score > best) { best = score; state.games.game2048.best = best; N.store.save(); }
        addRandomTile(true);
        if (got2048 && !bonus2048) { bonus2048 = true; won = true; keepGoing = false; }
        if (!canMove()) over = true;
        render();
        if (won && !keepGoing && !over) N.addToast('2048 achieved! 🏆', 'Choose “Keep going” to chase a higher tile.', { timeout: 3600 });
      }

      function undo() {
        if (!history.length) return;
        const prev = history.pop();
        grid = copyGrid(prev.grid); score = prev.score; won = prev.won; keepGoing = prev.keepGoing; bonus2048 = prev.bonus2048; over = false; news = new Set(); merges = new Set();
        render();
      }

      root.addEventListener('click', (e) => {
        const dir = e.target.closest('[data-dir]');
        if (dir) { move(dir.dataset.dir); return; }
        if (e.target.closest('#gNew')) { newGame(); return; }
        if (e.target.closest('#gUndo')) { undo(); return; }
        const g = e.target.closest('[data-g]');
        if (g) {
          if (g.dataset.g === 'keep') { keepGoing = true; render(); }
          else if (g.dataset.g === 'new') newGame();
          else if (g.dataset.g === 'undo') undo();
        }
      });

      // keyboard control applies only while this window is focused and the user isn't typing elsewhere
      const keyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
      const onKey = (e) => {
        if (!N.wm.isFocused(api.id)) return;
        if (document.body.dataset.os !== 'desktop') return;
        if (!$('#modalRoot').classList.contains('hidden') || !$('#startMenu').classList.contains('hidden') || !$('#contextMenu').classList.contains('hidden')) return;
        const t = e.target;
        if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
        const dir = keyMap[e.key];
        if (!dir) return;
        e.preventDefault();
        move(dir);
      };
      window.addEventListener('keydown', onKey);
      api.onClose(() => window.removeEventListener('keydown', onKey));

      // touch / trackpad swipe
      let swipe = null;
      boardEl.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
      boardEl.addEventListener('pointerup', (e) => {
        if (!swipe || swipe.id !== e.pointerId) return;
        const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      });
      boardEl.addEventListener('pointercancel', () => { swipe = null; });

      newGame(true);
    }
  });
})();
