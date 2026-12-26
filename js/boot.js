/* NovaOS boot & power orchestration: POST, NovaBoot manager, memory test, splash, lock, sign-in, restart, shutdown. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});
  const $ = N.$;
  const $$ = N.$$;
  const esc = N.esc;

  const bootScreen = $('#bootScreen');
  const lockScreen = $('#lockScreen');
  const shutdownScreen = $('#shutdownScreen');
  const desktop = $('#desktop');
  const bootOptions = $$('.boot-option');

  const BOOT_COUNTDOWN = 6;
  const POST_LINES = [
    { time: '[0.000]', text: 'NovaCore UEFI 4.2.1 · NovaBook Pro 14' },
    { time: '[0.014]', text: 'CPU  NovaCore i9-12900N · 12 cores @ 3.60 GHz' },
    { time: '[0.031]', text: 'Memory test  16384 MB', ok: 'OK' },
    { time: '[0.052]', text: 'Storage  NVMe0 NovaSSD 512 GB · SMART healthy', ok: 'OK' },
    { time: '[0.078]', text: 'Graphics  NovaGraphics Iris Xe · 128 MB UMA' },
    { time: '[0.094]', text: 'Network  NovaNet Wi-Fi 6E · PXE disabled' },
    { time: '[0.112]', text: 'Secure Boot  enabled · NovaShield signature verified', ok: 'OK' },
    { time: '[0.128]', text: 'Boot device  UEFI NVMe0.1 → \\EFI\\NOVA\\bootx64.efi' },
    { time: '[0.146]', text: 'NovaBoot 2.4 — scanning boot entries…', cls: 'accent' }
  ];
  const MEMTEST_LINES = [
    { time: '[0.000]', text: 'NovaCore Extended Memory Test v2.4' },
    { time: '[0.180]', text: 'Memory range  0x00000000 – 0x400000000 · 16384 MB' },
    { time: '[0.420]', text: 'Channel A · 8192 MB · testing patterns…', ok: 'PASS' },
    { time: '[0.680]', text: 'Channel B · 8192 MB · testing patterns…', ok: 'PASS' },
    { time: '[0.940]', text: 'Row hammer & ECC scrub · 0 errors', ok: 'PASS' },
    { time: '[1.160]', text: 'Memory diagnostic complete · 16384 MB usable', cls: 'accent', ok: 'PASS' }
  ];

  let session = 0;
  let intervals = new Set();
  let bootView = 'post';
  let bootIndex = 0;
  let countdownId = null;
  let signingIn = false;
  let lockTimer = null;
  let restartTimer = null;

  function newSession() {
    session += 1;
    intervals.forEach((id) => clearInterval(id));
    intervals.clear();
    countdownId = null;
  }
  function after(fn, ms) {
    const s = session;
    return setTimeout(() => { if (s === session) fn(); }, ms);
  }
  function every(fn, ms) {
    const id = setInterval(fn, ms);
    intervals.add(id);
    return id;
  }
  function stopCountdown() {
    if (countdownId) { clearInterval(countdownId); intervals.delete(countdownId); countdownId = null; }
  }
  function showView(name) {
    $$('.boot-view', bootScreen).forEach((view) => {
      view.classList.toggle('hidden', view.dataset.bootView !== name);
    });
  }
  function setPostHeading(title, eyebrow) {
    const post = $('.post-view', bootScreen);
    const h1 = $('h1', post), eye = $('.eyebrow', post);
    if (h1) h1.textContent = title;
    if (eye) eye.textContent = eyebrow;
  }
  function appendLog(log, line) {
    log.insertAdjacentHTML('beforeend',
      `<div class="pl ${line.cls || ''}"><span>${esc(line.time)}</span>${esc(line.text)}${line.ok ? `<b>${esc(line.ok)}</b>` : ''}</div>`);
    log.scrollTop = log.scrollHeight;
  }
  function setLockModeLabel() {
    const label = $('#lockModeLabel');
    if (label) label.textContent = N.os && N.os.safeBoot ? 'NovaOS 11 · Safe Mode' : 'NovaOS 11 Home';
  }

  /* ────────────────────────── POST ────────────────────────── */
  function showPost() {
    newSession();
    bootView = 'post';
    document.body.dataset.os = 'boot';
    bootScreen.classList.remove('hidden');
    lockScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.add('hidden');
    showView('post');
    setPostHeading('Initializing system firmware', 'NovaBook Pro 14 · Serial NV14-0826-AX');
    const log = $('#postLog');
    log.innerHTML = '';
    log.scrollTop = 0;
    let i = 0;
    const next = () => {
      if (i >= POST_LINES.length) { after(showBootMenu, 520); return; }
      appendLog(log, POST_LINES[i++]);
      after(next, i === 1 ? 260 : 118);
    };
    after(next, 200);
  }

  /* ────────────────────────── Boot Manager ────────────────────────── */
  function selectBoot(index, resetCountdown) {
    bootIndex = (index + bootOptions.length) % bootOptions.length;
    bootOptions.forEach((el, i) => {
      const on = i === bootIndex;
      el.classList.toggle('selected', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const btn = $('#bootNow');
    if (btn) {
      const label = bootIndex === 1 ? 'Boot in Safe Mode' : bootIndex === 2 ? 'Run memory diagnostic' : 'Boot NovaOS';
      btn.innerHTML = `${label} <span aria-hidden="true">→</span>`;
    }
    if (resetCountdown) startCountdown(BOOT_COUNTDOWN);
  }
  function startCountdown(seconds) {
    stopCountdown();
    let left = seconds;
    const out = $('#bootCountdown');
    if (out) out.textContent = String(left);
    countdownId = every(() => {
      left -= 1;
      if (out) out.textContent = String(Math.max(0, left));
      if (left <= 0) { stopCountdown(); bootSelected(); }
    }, 1000);
  }
  function showBootMenu() {
    newSession();
    bootView = 'menu';
    document.body.dataset.os = 'boot';
    bootScreen.classList.remove('hidden');
    lockScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.add('hidden');
    showView('menu');
    selectBoot(bootIndex, false);
    startCountdown(BOOT_COUNTDOWN);
  }
  function bootSelected() {
    stopCountdown();
    const mode = bootIndex === 1 ? 'safe' : bootIndex === 2 ? 'mem' : 'normal';
    if (mode === 'mem') { runMemtest(); return; }
    N.os.safeBoot = (mode === 'safe');
    N.applySettings();
    showSplash(mode);
  }
  function cancelBootMenu() {
    newSession();
    bootView = 'canceled';
    showView('post');
    setPostHeading('Boot cancelled', 'NovaBoot 2.4 · Boot Manager');
    const log = $('#postLog');
    log.innerHTML = '';
    appendLog(log, { time: '[ -- ]', text: 'Boot was cancelled by the user.', cls: 'warn' });
    appendLog(log, { time: '[ -- ]', text: 'Press Enter to restart · F12 for Boot Manager', cls: 'accent' });
  }

  /* ────────────────────────── Memory diagnostic ────────────────────────── */
  function runMemtest() {
    newSession();
    bootView = 'mem';
    showView('post');
    setPostHeading('Running memory diagnostic', 'NovaCore Extended Memory Test');
    const log = $('#postLog');
    log.innerHTML = '';
    log.scrollTop = 0;
    let i = 0;
    const next = () => {
      if (i >= MEMTEST_LINES.length) {
        after(() => { bootIndex = 0; showBootMenu(); }, 950);
        return;
      }
      appendLog(log, MEMTEST_LINES[i++]);
      after(next, i === 1 ? 260 : 235);
    };
    after(next, 200);
  }

  /* ────────────────────────── Splash ────────────────────────── */
  function showSplash(mode) {
    newSession();
    bootView = 'splash';
    document.body.dataset.os = 'boot';
    bootScreen.classList.remove('hidden');
    lockScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.add('hidden');
    showView('splash');
    const tag = $('#splashTagline');
    const fast = !!(N.store.state.settings && N.store.state.settings.reduceMotion);
    if (tag) tag.textContent = mode === 'safe' ? 'Starting in Safe Mode…' : 'Starting your desktop…';
    after(() => { if (tag) tag.textContent = 'Loading files, apps and settings…'; }, fast ? 240 : 720);
    after(() => { if (tag) tag.textContent = 'Welcome back, Alex'; }, fast ? 360 : 1250);
    after(showLock, fast ? 520 : 1950);
  }

  /* ────────────────────────── Lock / sign-in ────────────────────────── */
  function showLock() {
    newSession();
    bootView = null;
    document.body.dataset.os = 'lock';
    bootScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.add('hidden');
    lockScreen.classList.remove('signing');
    lockScreen.classList.remove('hidden');
    signingIn = false;
    setLockModeLabel();
    N.applySettings();
  }
  function signIn() {
    if (signingIn || document.body.dataset.os !== 'lock') return;
    signingIn = true;
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
    const fast = !!(N.store.state.settings && N.store.state.settings.reduceMotion);
    lockScreen.classList.add('signing');
    lockTimer = setTimeout(() => {
      lockTimer = null;
      lockScreen.classList.remove('signing');
      lockScreen.classList.add('hidden');
      desktop.classList.remove('hidden');
      document.body.dataset.os = 'desktop';
      signingIn = false;
      N.store.save();
      N.applySettings();
      if (N.core) {
        N.core.renderDesktopIcons();
        N.core.renderTaskbarApps();
      }
      const safe = !!(N.os.safeBoot || (N.store.state.settings && N.store.state.settings.safeMode));
      N.addToast('Welcome back, Alex',
        safe ? 'NovaOS 11 is running in Safe Mode.' : 'NovaOS 11 is ready.',
        { icon: safe ? 'shield' : 'check', timeout: 2600 });
    }, fast ? 60 : 480);
  }

  /* ────────────────────────── Power actions ────────────────────────── */
  function closeOverlays() {
    if (N.ui) {
      N.ui.closeStart();
      N.ui.closeFlyouts();
      N.ui.hideContext();
    }
    if (N.trackpad && N.trackpad.isActive && N.trackpad.isActive()) N.trackpad.close(true);
  }
  function lock() {
    N.store.saveNow();
    closeOverlays();
    showLock();
  }
  function shutdown() {
    newSession();
    N.store.saveNow();
    closeOverlays();
    document.body.dataset.os = 'shutdown';
    bootScreen.classList.add('hidden');
    lockScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.remove('hidden');
  }
  function restart() {
    N.store.saveNow();
    closeOverlays();
    newSession();
    document.body.dataset.os = 'boot';
    bootView = 'post';
    lockScreen.classList.add('hidden');
    desktop.classList.add('hidden');
    shutdownScreen.classList.add('hidden');
    bootScreen.classList.remove('hidden');
    showView('post');
    setPostHeading('Restarting NovaOS', 'NovaCore UEFI · preserving your session');
    const log = $('#postLog');
    log.innerHTML = '';
    appendLog(log, { time: '[ -- ]', text: 'Shutting down services and restarting…', cls: 'accent' });
    if (restartTimer) clearTimeout(restartTimer);
    restartTimer = setTimeout(() => { restartTimer = null; window.location.reload(); }, 480);
  }
  function powerOn() {
    N.store.saveNow();
    window.location.reload();
  }

  N.os = { lock, restart, shutdown, signIn, boot: showPost, openBootMenu: showBootMenu, safeBoot: false };

  /* ────────────────────────── bindings ────────────────────────── */
  bootOptions.forEach((el, i) => {
    el.addEventListener('click', () => selectBoot(i, true));
    el.addEventListener('dblclick', () => { selectBoot(i, false); bootSelected(); });
  });
  $('#bootNow').addEventListener('click', bootSelected);
  $('#skipPost').addEventListener('click', () => { if (bootView === 'post' || bootView === 'canceled') showBootMenu(); });
  $('#signInBtn').addEventListener('click', signIn);
  $('#lockRestart').addEventListener('click', () => N.os.restart());
  $('#lockPower').addEventListener('click', () => N.os.shutdown());
  $('#powerOnBtn').addEventListener('click', powerOn);

  document.addEventListener('keydown', (e) => {
    const os = document.body.dataset.os;
    if (os === 'lock') {
      if (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button'))) {
        e.preventDefault();
        signIn();
      }
      return;
    }
    if (os !== 'boot' || !bootScreen || bootScreen.classList.contains('hidden')) return;
    if (e.key === 'F12') {
      if (bootView === 'post' || bootView === 'canceled') { e.preventDefault(); showBootMenu(); }
      return;
    }
    if (e.key === 'Delete' && (bootView === 'post' || bootView === 'canceled')) {
      e.preventDefault();
      N.addToast('NovaCore Firmware', 'Firmware settings are locked by NovaShield. Secure Boot is enabled.', { icon: 'shield', timeout: 2600 });
      return;
    }
    if (bootView === 'menu') {
      if (e.key === 'ArrowDown') { e.preventDefault(); selectBoot(bootIndex + 1, true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selectBoot(bootIndex - 1, true); }
      else if (e.key === 'Enter') { e.preventDefault(); bootSelected(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancelBootMenu(); }
    } else if (bootView === 'canceled' && e.key === 'Enter') {
      e.preventDefault();
      showPost();
    }
  });

  // Allow clicking the lock screen background to reveal focus on sign in? Keep it explicit.
  /* ────────────────────────── start ────────────────────────── */
  N.core.init();
  showPost();
})();
