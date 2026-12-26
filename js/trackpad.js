/* Virtual touchpad mode: relative pointer movement, tap/double-tap/two-finger gestures and drag. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});
  const $ = N.$;
  let active = false, cx = 0, cy = 0;
  let pointers = new Map();
  let gesture = null;          // { two, moved, start }
  let lastTap = { time: 0, x: 0, y: 0 };
  let leftHeld = false, leftPointerId = null, dragTarget = null, dragMoved = 0;
  let trustedMove = 0;
  let pressTimer = null;

  const settings = () => N.store.state.settings;
  const panel = () => $('#trackpadPanel');
  const surface = () => $('#trackpadSurface');
  const cursor = () => $('#virtualCursor');

  function placeCursor() {
    const c = cursor();
    c.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(cy)}px, 0)`;
  }
  function clampCursor() {
    cx = Math.max(0, Math.min(window.innerWidth - 2, cx));
    cy = Math.max(0, Math.min(window.innerHeight - 2, cy));
    placeCursor();
  }
  function resetCursor() { cx = window.innerWidth * 0.58; cy = window.innerHeight * 0.48; clampCursor(); }

  function hitTest() {
    const p = panel();
    const prev = p.style.pointerEvents;
    p.style.pointerEvents = 'none';
    const el = document.elementFromPoint(cx, cy);
    p.style.pointerEvents = prev;
    if (!el || el.closest('#virtualCursor') || el.closest('#trackpadPanel')) return null;
    return el;
  }
  function firePointer(target, type, button, buttons, id) {
    target.dispatchEvent(new PointerEvent(type, { view: window, bubbles: true, cancelable: true, composed: true, clientX: cx, clientY: cy, screenX: cx, screenY: cy, button, buttons, pointerId: id || 777, pointerType: 'mouse', isPrimary: true }));
  }
  function fireMouse(target, type, button, buttons, detail) {
    target.dispatchEvent(new MouseEvent(type, { view: window, bubbles: true, cancelable: true, composed: true, clientX: cx, clientY: cy, screenX: cx, screenY: cy, button, buttons, detail: detail || 0 }));
  }

  function downAt(target) {
    firePointer(target, 'pointerdown', 0, 1);
    fireMouse(target, 'mousedown', 0, 1, 1);
  }
  function upAt(target, detail) {
    firePointer(target, 'pointerup', 0, 0);
    fireMouse(target, 'mouseup', 0, 0, detail || 1);
  }
  function clickAt(isDoubleTap) {
    const target = hitTest();
    if (!target) return;
    if (isDoubleTap) {
      downAt(target);
      upAt(target, 2);
      const t2 = hitTest() || target;
      fireMouse(t2, 'click', 0, 0, 2);
      fireMouse(t2, 'dblclick', 0, 0, 2);
    } else {
      downAt(target);
      upAt(target, 1);
      const t2 = hitTest() || target;
      fireMouse(t2, 'click', 0, 0, 1);
    }
  }
  function rightClickAt() {
    const target = hitTest();
    if (!target) return;
    firePointer(target, 'pointerdown', 2, 2);
    fireMouse(target, 'mousedown', 2, 2, 1);
    firePointer(target, 'pointerup', 2, 0);
    fireMouse(target, 'mouseup', 2, 0, 1);
    const t2 = hitTest() || target;
    fireMouse(t2, 'contextmenu', 2, 0, 1);
  }

  function moveCursor(dx, dy) {
    const sens = (Number(settings().trackpadSensitivity) || 1.4) * 1.3;
    cx += dx * sens;
    cy += dy * sens;
    clampCursor();
  }
  function dragMove() {
    if (!leftHeld || !dragTarget) return;
    if (!dragTarget.isConnected) { dragTarget = hitTest(); if (!dragTarget) return; }
    firePointer(dragTarget, 'pointermove', 0, 1, 777);
    fireMouse(dragTarget, 'mousemove', 0, 1, 1);
  }

  function open(auto) {
    if (active) return;
    active = true;
    pointers = new Map(); gesture = null; leftHeld = false; dragTarget = null; trustedMove = 0;
    document.body.classList.add('trackpad-mode');
    panel().classList.remove('hidden');
    cursor().classList.remove('hidden');
    requestAnimationFrame(() => { resetCursor(); panel().classList.add('shown'); });
    N.addToast('Touchpad mode is on', 'Drag on the pad to move the pointer. Press F2, or move your mouse, to exit.', { icon: 'trackpad', timeout: 4600 });
    if (N.ui && N.ui.renderQuickTiles) N.ui.renderQuickTiles();
  }

  function close(silent) {
    if (!active) return;
    active = false;
    pointers = new Map(); gesture = null; leftHeld = false; dragTarget = null;
    document.body.classList.remove('trackpad-mode');
    panel().classList.add('hidden');
    panel().classList.remove('shown');
    cursor().classList.add('hidden');
    if (N.ui && N.ui.renderQuickTiles) N.ui.renderQuickTiles();
    if (silent !== true) N.ui.notify('Touchpad mode off', 'Your regular mouse pointer is back.', { icon: 'trackpad', timeout: 2400, persist: false });
  }
  function toggle() { active ? close(true) : open(); }

  function refresh() {
    const s = Number(settings().trackpadSensitivity) || 1.4;
    const label = $('#trackpadStatus'); if (label) label.textContent = `Sensitivity ${s.toFixed(1)}×`;
    if (active) clampCursor();
    if (N.ui && N.ui.renderQuickTiles) N.ui.renderQuickTiles();
  }

  function init() {
    const s = surface(), p = panel();
    resetCursor();

    s.addEventListener('pointerdown', (e) => {
      if (!active) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      try { s.setPointerCapture(e.pointerId); } catch (err) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1 && !leftHeld) {
        gesture = { two: false, moved: 0, start: performance.now() };
      } else if (pointers.size === 2 && gesture) {
        gesture.two = true;
      }
    });

    s.addEventListener('pointermove', (e) => {
      if (!active) return;
      const pnt = pointers.get(e.pointerId);
      if (!pnt) return;
      const dx = e.clientX - pnt.x, dy = e.clientY - pnt.y;
      pnt.x = e.clientX; pnt.y = e.clientY;
      if (gesture) gesture.moved += Math.hypot(dx, dy);
      if (pointers.size === 1 && gesture && !gesture.two) {
        moveCursor(dx, dy);
        if (leftHeld) { dragMoved += Math.hypot(dx, dy); dragMove(); }
      }
    });

    function endPointer(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      try { s.releasePointerCapture(e.pointerId); } catch (err) {}
      if (leftHeld) {
        // The left button may still be held while fingers lift off the surface.
        if (pointers.size === 0) { gesture = null; }
        return;
      }
      if (!gesture) { pointers.clear(); return; }
      if (gesture.two) {
        if (pointers.size === 0) {
          if (gesture.moved < 14) rightClickAt();
          gesture = null;
        }
        return;
      }
      if (pointers.size === 0) {
        const dt = performance.now() - gesture.start;
        if (gesture.moved < 7 && dt < 650) {
          const now = performance.now();
          const isDouble = (now - lastTap.time) < 360 && Math.hypot(cx - lastTap.x, cy - lastTap.y) < 18;
          if (isDouble) { lastTap.time = 0; clickAt(true); }
          else { lastTap.time = now; lastTap.x = cx; lastTap.y = cy; clickAt(false); }
        }
        gesture = null;
      }
    }
    s.addEventListener('pointerup', endPointer);
    s.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); if (pointers.size === 0) { gesture = null; leftHeld = false; dragTarget = null; } });

    const leftBtn = $('#trackpadLeft');
    leftBtn.addEventListener('pointerdown', (e) => {
      if (!active) return;
      e.preventDefault();
      if (leftHeld) return;
      try { leftBtn.setPointerCapture(e.pointerId); } catch (err) {}
      dragTarget = hitTest();
      if (!dragTarget) return;
      leftHeld = true; leftPointerId = e.pointerId; dragMoved = 0;
      leftBtn.classList.add('held');
      downAt(dragTarget);
    });
    leftBtn.addEventListener('pointermove', (e) => {
      // Holding the button while dragging the pad keeps moving and dragging the captured target.
      if (!active || !leftHeld) return;
      const pnt = pointers.get(e.pointerId);
      if (!pnt) return;
      const dx = e.clientX - pnt.x, dy = e.clientY - pnt.y;
      pnt.x = e.clientX; pnt.y = e.clientY;
      if (gesture && pointers.size === 1) { moveCursor(dx, dy); dragMoved += Math.hypot(dx, dy); dragMove(); }
    });
    function endLeft(e) {
      if (!leftHeld || (leftPointerId !== null && e.pointerId !== leftPointerId)) return;
      leftHeld = false; leftPointerId = null;
      leftBtn.classList.remove('held');
      try { leftBtn.releasePointerCapture(e.pointerId); } catch (err) {}
      if (dragTarget) {
        const target = dragTarget;
        firePointer(target, 'pointerup', 0, 0, 777);
        fireMouse(target, 'mouseup', 0, 0, 1);
        if (dragMoved < 5) {
          const t2 = hitTest() || target;
          fireMouse(t2, 'click', 0, 0, 1);
        }
      }
      dragTarget = null; pointers.clear(); gesture = null;
    }
    leftBtn.addEventListener('pointerup', endLeft);
    leftBtn.addEventListener('pointercancel', endLeft);

    const rightBtn = $('#trackpadRight');
    rightBtn.addEventListener('pointerdown', (e) => {
      if (!active) return;
      e.preventDefault();
      rightBtn.classList.add('held');
      rightClickAt();
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => rightBtn.addEventListener(ev, () => rightBtn.classList.remove('held')));
    rightBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    $('#trackpadClose').addEventListener('click', () => close(true));

    // A physical mouse movement gracefully hands control back to the real pointer.
    window.addEventListener('pointermove', (e) => {
      if (!active || !e.isTrusted) return;
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const t = e.target;
      if (t && t.closest && t.closest('#trackpadPanel')) return;
      trustedMove += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
      if (trustedMove > 10) close('mouse');
    }, true);
    window.addEventListener('resize', () => { if (active) clampCursor(); });
    refresh();
  }

  N.trackpad = { init, toggle, open, close, refresh, isActive: () => active, cursorPos: () => ({ x: cx, y: cy }), _clickAt: clickAt, _rightClickAt: rightClickAt, _hitTest: hitTest };
})();
