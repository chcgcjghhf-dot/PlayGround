/* NovaOS icon set — all artwork is inline SVG so the OS works fully offline. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});

  const art = {
    explorer: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-ex-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe17a"/><stop offset="1" stop-color="#ffb21a"/></linearGradient><linearGradient id="nv-ex-b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffd95e"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs><path d="M4 14a5 5 0 0 1 5-5h9.6a4 4 0 0 1 3.2 1.6L25 15h14a5 5 0 0 1 5 5v6H4z" fill="#e08a00"/><rect x="4" y="15" width="40" height="25" rx="5.5" fill="url(#nv-ex-b)"/><path d="M4 20.5A5.5 5.5 0 0 1 9.5 15H38.5A5.5 5.5 0 0 1 44 20.5V24H4z" fill="url(#nv-ex-a)"/><rect x="8" y="27" width="15" height="4" rx="2" fill="#fff" opacity=".85"/><rect x="8" y="34" width="9" height="2.6" rx="1.3" fill="#7c3f00" opacity=".28"/></svg>`,

    browser: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-br-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5be7ff"/><stop offset=".5" stop-color="#3b82f6"/><stop offset="1" stop-color="#7c3aed"/></linearGradient><radialGradient id="nv-br-b" cx=".3" cy=".25" r=".8"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect x="3" y="3" width="42" height="42" rx="13" fill="url(#nv-br-a)"/><rect x="3" y="3" width="42" height="42" rx="13" fill="url(#nv-br-b)"/><circle cx="24" cy="24" r="14.5" fill="none" stroke="#fff" stroke-width="2.2" opacity=".92"/><ellipse cx="24" cy="24" rx="6.5" ry="14.5" fill="none" stroke="#fff" stroke-width="2" opacity=".82"/><path d="M10.5 20h27M10.5 28h27" fill="none" stroke="#fff" stroke-width="2" opacity=".82"/><path d="M34 11.5c4.2 1 6.4 3.7 6.8 7.8-4.6-.3-7.1-2.9-6.8-7.8z" fill="#7dffcf"/></svg>`,

    minesweeper: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-ms-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#48b8ff"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient><radialGradient id="nv-ms-b" cx=".35" cy=".3" r=".8"><stop stop-color="#48566e"/><stop offset="1" stop-color="#0c1220"/></radialGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-ms-a)"/><rect x="3" y="3" width="42" height="42" rx="12" fill="none" stroke="#fff" stroke-opacity=".2"/><path d="M31 12c4 0 6 2.4 6 5.6" fill="none" stroke="#ffe08a" stroke-width="2.4" stroke-linecap="round"/><path d="M35.5 10l2.6-2.3M38 13.2l2.8.2M36.7 16.8l2 1.8" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/><circle cx="23" cy="27.5" r="10" fill="url(#nv-ms-b)"/><path d="M23 15v25M10.5 27.5h25M14.5 19l17 17M31.5 19l-17 17" stroke="#0c1220" stroke-width="2.8" stroke-linecap="round"/><circle cx="23" cy="27.5" r="9" fill="url(#nv-ms-b)"/><ellipse cx="19.5" cy="24" rx="3" ry="2" fill="#fff" opacity=".42" transform="rotate(-28 19.5 24)"/></svg>`,

    game2048: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-2048-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffc44d"/><stop offset=".55" stop-color="#ff8a1f"/><stop offset="1" stop-color="#e8541e"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-2048-a)"/><rect x="6.5" y="6.5" width="35" height="35" rx="9" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.5"/><text x="24" y="29.5" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="12.5" fill="#fff" letter-spacing=".2">2048</text></svg>`,

    notepad: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-np-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#dbeafe"/></linearGradient><linearGradient id="nv-np-b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect x="8" y="4" width="32" height="40" rx="5" fill="url(#nv-np-a)"/><path d="M8 9a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v5H8z" fill="url(#nv-np-b)"/><rect x="15" y="18" width="17" height="2.6" rx="1.3" fill="#94a3b8"/><rect x="15" y="24" width="14" height="2.6" rx="1.3" fill="#a8b4c8"/><rect x="15" y="30" width="10" height="2.6" rx="1.3" fill="#bcc6d6"/><g transform="rotate(38 34 31)"><rect x="31" y="21" width="6" height="19" rx="1.8" fill="#fbbf24"/><path d="M31 40l3-6 3 6z" fill="#fcd34d"/><path d="M33 43.5l1-3.5 1 3.5-1 1.2z" fill="#334155"/><rect x="31" y="21" width="6" height="4" rx="1.8" fill="#fb7185"/></g></svg>`,

    paint: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-pt-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f9a8d4"/><stop offset=".5" stop-color="#c084fc"/><stop offset="1" stop-color="#60a5fa"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-pt-a)"/><path d="M24 9c-8.3 0-15 5.7-15 13.2 0 6.9 5.2 11.8 11.5 11.8h2c1.8 0 2.6-1.3 2.3-2.7-.4-2 .8-3.5 2.8-3.5h3.6c4.4 0 7.8-3.3 7.8-8.2C39 13.4 32.3 9 24 9z" fill="#fff"/><circle cx="16" cy="20" r="2.9" fill="#ef4444"/><circle cx="23" cy="15.5" r="2.9" fill="#f59e0b"/><circle cx="31" cy="17.5" r="2.9" fill="#22c55e"/><circle cx="34" cy="25" r="2.9" fill="#3b82f6"/><g transform="rotate(-38 34 30)"><rect x="32" y="26" width="4" height="14" rx="1.6" fill="#7c3aed"/><path d="M32 39l2 6 2-6z" fill="#fde68a"/></g><circle cx="14.5" cy="28.5" r="3" fill="#fde68a"/></svg>`,

    photos: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-ph-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fb7185"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-ph-a)"/><rect x="8" y="10" width="32" height="28" rx="5" fill="#fff"/><clipPath id="nv-ph-c"><rect x="10.5" y="12.5" width="27" height="20" rx="3.2"/></clipPath><g clip-path="url(#nv-ph-c)"><rect x="10.5" y="12.5" width="27" height="20" fill="#bae6fd"/><circle cx="31" cy="18.5" r="3.2" fill="#fde047"/><path d="M9 35l9-11 5.5 6.5 4.5-5 9.5 9.5z" fill="#3b82f6"/><path d="M9 35l9-11 5.5 6.5 2-2.3 7.5 6.8z" fill="#1d4ed8"/></g><rect x="17" y="36.5" width="14" height="2.2" rx="1.1" fill="#e2e8f0"/></svg>`,

    calculator: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-ca-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4b5b76"/><stop offset="1" stop-color="#1e293b"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-ca-a)"/><rect x="9" y="8" width="30" height="10" rx="3" fill="#cffafe" opacity=".92"/><g fill="#e2e8f0"><rect x="9" y="22" width="7" height="5.5" rx="2"/><rect x="18" y="22" width="7" height="5.5" rx="2"/><rect x="27" y="22" width="7" height="5.5" rx="2"/><rect x="9" y="30" width="7" height="5.5" rx="2"/><rect x="18" y="30" width="7" height="5.5" rx="2"/></g><rect x="27" y="30" width="7" height="9.5" rx="2" fill="#38bdf8"/><rect x="9" y="38" width="16" height="3" rx="1.5" fill="#94a3b8"/></svg>`,

    terminal: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-tm-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1e293b"/><stop offset="1" stop-color="#090e1a"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-tm-a)"/><rect x="3" y="3" width="42" height="42" rx="12" fill="none" stroke="#94a3b8" stroke-opacity=".25"/><path d="M11 15l7 6-7 6" fill="none" stroke="#34d399" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 29h12" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/></svg>`,

    recyclebin: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-rb-a" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dbe7f5"/><stop offset="1" stop-color="#8fa3bd"/></linearGradient></defs><path d="M13 16h22l-2 24a4 4 0 0 1-4 3.6H19a4 4 0 0 1-4-3.6z" fill="url(#nv-rb-a)" opacity=".92"/><rect x="10" y="10.5" width="28" height="5.5" rx="2.6" fill="#cbd5e1"/><rect x="18.5" y="6.5" width="11" height="5" rx="2.2" fill="#cbd5e1"/><path d="M20 22v16M24 22v16M28 22v16" stroke="#64748b" stroke-width="1.8" opacity=".45" stroke-linecap="round"/><g fill="none" stroke="#22c55e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 32.5a5.2 5.2 0 0 1 8.8-2.2"/><path d="M28.5 27.2l.2 3.4-3.4-.2"/><path d="M28.5 33a5.2 5.2 0 0 1-8.8 2.2"/><path d="M19.5 38.3l-.2-3.4 3.4.2"/></g></svg>`,

    settings: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-st-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#60a5fa"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-st-a)"/><g fill="#fff"><g transform="translate(24 24)"><rect x="-3.2" y="-14" width="6.4" height="8" rx="2.4"/><rect x="-3.2" y="6" width="6.4" height="8" rx="2.4"/><rect x="-14" y="-3.2" width="8" height="6.4" rx="2.4"/><rect x="6" y="-3.2" width="8" height="6.4" rx="2.4"/><rect x="-3.2" y="-14" width="6.4" height="8" rx="2.4" transform="rotate(45)"/><rect x="-3.2" y="6" width="6.4" height="8" rx="2.4" transform="rotate(45)"/><rect x="-14" y="-3.2" width="8" height="6.4" rx="2.4" transform="rotate(45)"/><rect x="6" y="-3.2" width="8" height="6.4" rx="2.4" transform="rotate(45)"/><circle r="10"/></g></g><circle cx="24" cy="24" r="5.2" fill="#4338ca"/></svg>`,

    pc: `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="nv-pc-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#67e8f9"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#nv-pc-a)"/><rect x="8" y="10" width="32" height="21" rx="4" fill="#0f172a"/><rect x="10.5" y="12.5" width="27" height="16" rx="2.2" fill="url(#nv-pc-a)"/><path d="M17 37h14l2 4H15z" fill="#cbd5e1"/><rect x="13" y="34" width="22" height="3" rx="1.5" fill="#e2e8f0"/></svg>`
  };

  const glyphs = {
    search: 'M10.5 4a6.5 6.5 0 1 0 3.9 11.7l4.4 4.4 1.4-1.4-4.4-4.4A6.5 6.5 0 0 0 10.5 4zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z',
    back: 'M14.5 5l-7 7 7 7 1.4-1.4L10.3 12l5.6-5.6z',
    forward: 'M9.5 5L8.1 6.4 13.7 12l-5.6 5.6L9.5 19l7-7z',
    up: 'M12 5l6.5 6.5-1.4 1.4L13 8.8V19h-2V8.8l-4.1 4.1L5.5 11.5z',
    reload: 'M18.4 7.6A8.9 8.9 0 1 0 20.6 14h-2.1a6.9 6.9 0 1 1-1.6-4.4L14 12.5h7.2V5.3l-2.8 2.3z',
    home: 'M12 3.2L2.8 11h2.7v8.2h4.7v-5.3h3.6v5.3h4.7V11h2.7z',
    plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
    close: 'M6.2 5l5.8 5.8L17.8 5 19 6.2 13.2 12l5.8 5.8-1.2 1.2-5.8-5.8L6.2 19 5 17.8 10.8 12 5 6.2z',
    minimize: 'M5 11h14v2H5z',
    maximize: 'M5 5h14v14H5zm2 2v10h10V7z',
    restore: 'M8 8V5h11v11h-3v3H5V8zm2 0h7v7h1V7H8zm-3 2v7h7v-7z',
    chevronDown: 'M5.5 8.5L12 15l6.5-6.5-1.4-1.4L12 12.2 6.9 7.1z',
    chevronRight: 'M9 5.5L7.6 6.9 12.7 12l-5.1 5.1L9 18.5l6.5-6.5z',
    chevronLeft: 'M15 5.5l1.4 1.4L11.3 12l5.1 5.1-1.4 1.4L8.5 12z',
    grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
    list: 'M4 5h3v3H4zm5 .5h11v2H9zM4 10.5h3v3H4zm5 .5h11v2H9zM4 16h3v3H4zm5 .5h11v2H9z',
    folderPlus: 'M3 6.5A2.5 2.5 0 0 1 5.5 4h4.2l2 2.2h6.8A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5zm9 2.5v3H9v2h3v3h2v-3h3v-2h-3V9z',
    filePlus: 'M6 3h7.5L18 7.5V21H6zm7 1.5V9h4.5zM12 11v3H9v2h3v3h2v-3h3v-2h-3v-3z',
    trash: 'M9 3h6l1 2h4v2H4V5h4zm-3.5 5h13L17.3 21H6.7zM10 10v8h1.6v-8zm3 0v8h1.6v-8z',
    pencil: 'M4 17.2L15.8 5.4l2.8 2.8L6.8 20H4zm13.1-13.6l1.4-1.4a1 1 0 0 1 1.4 0l1.9 1.9a1 1 0 0 1 0 1.4l-1.4 1.4z',
    copy: 'M8 8h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zm-3 3V5h9V3H3v11h2z',
    trackpad: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v9h14V5zm0 11v3h14v-3zm5.8 1.4v1.2h2.4v-1.2z',
    wifi: 'M12 18.5a1.5 1.5 0 1 0 0 .01zM7.4 14.2l1.4 1.4a4.5 4.5 0 0 1 6.4 0l1.4-1.4a6.5 6.5 0 0 0-9.2 0zm-3.2-3.3l1.4 1.4a9 9 0 0 1 12.8 0l1.4-1.4a11 11 0 0 0-15.6 0zM1 7.7l1.4 1.4a13.6 13.6 0 0 1 19.2 0L23 7.7a15.6 15.6 0 0 0-22 0z',
    volume: 'M4 9h4l5-4v14l-5-4H4zm12.5-.6a5 5 0 0 1 0 7.2l-1.4-1.4a3 3 0 0 0 0-4.4zM18.9 5.9a8.6 8.6 0 0 1 0 12.2l-1.4-1.4a6.6 6.6 0 0 0 0-9.4z',
    battery: 'M3 7h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm1 2v6h13V9zm17 .8h1.2v4.4H21z',
    power: 'M11 3h2v9h-2zm-3.7 2.3l1.4 1.4a6 6 0 1 0 6.6 0l1.4-1.4a8 8 0 1 1-9.4 0z',
    lock: 'M7 10V7.5a5 5 0 0 1 10 0V10h1.5v10h-13V10zm2 0h6V7.5a3 3 0 0 0-6 0z',
    globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2c1.4 1.3 2.4 3.6 2.8 6H9.2C9.6 7.6 10.6 5.3 12 4zM7.2 10c.2-2.3 1-4.3 2.1-5.8A8 8 0 0 0 4.3 10zm0 4h-2.9A8 8 0 0 0 9.3 19.8 13.8 13.8 0 0 1 7.2 14zm2 0h5.6c-.4 2.4-1.4 4.7-2.8 6-1.4-1.3-2.4-3.6-2.8-6zm5.6-4H9.2c.4-2.4 1.4-4.7 2.8-6 1.4 1.3 2.4 3.6 2.8 6zm.2 4c-.2 2.3-1 4.3-2.1 5.8a8 8 0 0 0 5-5.8zm2.8-4c-.7-2.3-2.3-4.2-4.7-5 1.1 1.5 1.9 3.3 2.1 5zm0 4h2.9A8 8 0 0 1 14.7 19.8 13.8 13.8 0 0 1 16.8 14zm6.3-4a8 8 0 0 0-2.6-5.2A11.7 11.7 0 0 1 21.5 10z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 6h2v7h-2zm0-4h2v2h-2z',
    sun: 'M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zm0-5h.01M12 20v2M3.5 3.5l1.5 1.5M19 19l1.5 1.5M2 11v2M20 11v2M3.5 20.5L5 19M19 5l1.5-1.5',
    monitor: 'M3 4h18v12H3zm2 2v8h14V6zM8 18h8v2H8z',
    speaker: 'M4 9h4l5-4v14l-5-4H4z',
    palette: 'M12 3a9 9 0 1 0 0 18h1.5a1.7 1.7 0 0 0 1.3-2.8 1.7 1.7 0 0 1 1.3-2.8H18a3 3 0 0 0 3-3A9.4 9.4 0 0 0 12 3zM7.5 10.5a1.5 1.5 0 1 1 0-.01zm3-3.5a1.5 1.5 0 1 1 0-.01zm5 0a1.5 1.5 0 1 1 0-.01zm3 3.5a1.5 1.5 0 1 1 0-.01z',
    save: 'M5 3h11l3 3v15H5zm3 1.5V9h7V4.5zM8 13h8v6.5H8z',
    open: 'M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1H6.5L3 17zm2.8 5H22l-2.8 9H3z',
    image: 'M3 4h18v16H3zm2 2v9l4.5-4.5 4 4 2.5-2.5L19 15V6zM8 7.5A1.5 1.5 0 1 0 8 10.5 1.5 1.5 0 0 0 8 7.5z',
    check: 'M9.2 16.2L4.8 11.8 3.4 13.2l5.8 5.8L21 7.2l-1.4-1.4z',
    bell: 'M12 2a6 6 0 0 1 6 6v4l2 3v1H4v-1l2-3V8a6 6 0 0 1 6-6zm-2.2 16h4.4a2.2 2.2 0 0 1-4.4 0z',
    shield: 'M12 2l8 3v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5zm0 2.2L6 6.4V11c0 4.2 2.6 7.6 6 9 3.4-1.4 6-4.8 6-9V6.4z',
    star: 'M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z',
    more: 'M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    apps: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
    undo: 'M8.5 6.5L4 11l4.5 4.5V12.6c3.5 0 6 1.2 7.7 4.1-.5-5-3.2-8-7.7-8.2z',
    arrowUpRight: 'M6 5h13v13h-2V8.4L7.4 18 6 16.6 15.6 7H6z',
    moon: 'M20 15.2A8.8 8.8 0 0 1 8.8 4 8.8 8.8 0 1 0 20 15.2z',
    window: 'M3 4h18v16H3zm2 2v3h14V6zm0 5v7h14v-7z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 3v6l5 3 1-1.6-4-2.4V7z',
    eraser: 'M15.4 3.6l5 5a1.5 1.5 0 0 1 0 2.1L11 20H7.2l-3.6-3.6a1.5 1.5 0 0 1 0-2.1L13.3 3.6a1.5 1.5 0 0 1 2.1 0zM5 15l4 4h1.6l3.2-3.2-4.4-4.4L5 15.8zM13 20h8v2h-8z',
    bluetooth: 'M11 2h1.4l5.1 5.1-3.6 4.9 3.6 4.9-5.1 5.1H11v-7.5l-4.3 3.9-1.4-1.5L10.4 12 5.3 7.6 6.7 6.1 11 10zM13 5.4v4.2l2.3-2.3zm0 9v4.2l2.3-2.1z',
    airplane: 'M21.5 15.2L13 11.8V5.2a1.5 1.5 0 0 0-3 0v6.6l-8.5 3.4v2l8.5-2.1v4.1l-2.3 1.6V22l3.8-1 3.8 1v-1.2L13 19.2v-4.1l8.5 2.1z',
    arrowDown: 'M11 4h2v11.2l4.1-4.1 1.4 1.4-6.5 6.5-6.5-6.5 1.4-1.4 4.1 4.1z',
    refresh: 'M12 4a8 8 0 0 1 7.4 5h-5.2l2.6-2.6A6 6 0 1 0 18 12h2a8 8 0 1 1-8-8z'
  };

  function appIcon(name, size) {
    const s = size || 48;
    const body = art[name] || art.pc;
    return `<span class="app-icon" style="width:${s}px;height:${s}px" aria-hidden="true">${body}</span>`;
  }

  function glyph(name, size) {
    const s = size || 18;
    const d = glyphs[name] || glyphs.info;
    const isStroke = name === 'sun';
    return `<svg class="glyph" width="${s}" height="${s}" viewBox="${s === 0 ? '0 0 0 0' : '0 0 24 24'}" aria-hidden="true" ${isStroke ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"' : 'fill="currentColor"'}><path d="${d}"/></svg>`;
  }

  function fileIcon(node, size) {
    const s = size || 40;
    const kind = node.type === 'folder' ? 'folder' : node.kind || 'text';
    if (kind === 'folder') {
      return `<span class="file-icon" style="width:${s}px;height:${s}px">${art.explorer}</span>`;
    }
    if (kind === 'image') {
      return `<span class="file-icon" style="width:${s}px;height:${s}px">${art.photos}</span>`;
    }
    if (kind === 'archive') {
      return `<span class="file-icon" style="width:${s}px;height:${s}px"><svg viewBox="0 0 40 40"><rect x="7" y="4" width="26" height="32" rx="4" fill="#fbbf24"/><rect x="7" y="4" width="26" height="9" rx="4" fill="#f59e0b"/><rect x="17" y="9" width="6" height="22" fill="#fff7ed"/><path d="M17 12h6M17 16h6M17 20h6M17 24h6" stroke="#b45309" stroke-width="1.4"/></svg></span>`;
    }
    const colors = {
      text: ['#ffffff', '#cbd5e1', '#3b82f6', 'TXT'],
      markdown: ['#eff6ff', '#bfdbfe', '#2563eb', 'MD'],
      csv: ['#f0fdf4', '#bbf7d0', '#16a34a', 'CSV'],
      pdf: ['#fff1f2', '#fecdd3', '#e11d48', 'PDF'],
      audio: ['#fff1f2', '#fecdd3', '#e11d48', 'MP3'],
      video: ['#f5f3ff', '#ddd6fe', '#7c3aed', 'MP4']
    };
    const c = colors[kind] || colors.text;
    return `<span class="file-icon" style="width:${s}px;height:${s}px"><svg viewBox="0 0 40 40"><defs><linearGradient id="nv-fi-${kind}-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path d="M7 3h17l9 9v22a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="url(#nv-fi-${kind}-a)" stroke="#94a3b8" stroke-opacity=".35"/><path d="M24 3v9h9z" fill="${c[2]}" opacity=".28"/><rect x="11" y="26" width="18" height="8" rx="2.4" fill="${c[2]}"/><text x="20" y="32" text-anchor="middle" font-family="Segoe UI, Arial" font-weight="700" font-size="5.3" fill="#fff">${c[3]}</text><rect x="11" y="16" width="11" height="2.4" rx="1.2" fill="#94a3b8" opacity=".7"/><rect x="11" y="21" width="14" height="2.4" rx="1.2" fill="#94a3b8" opacity=".5"/></svg></span>`;
  }

  N.appIcon = appIcon;
  N.icon = glyph;
  N.fileIcon = fileIcon;
  N.iconArt = art;
})();
