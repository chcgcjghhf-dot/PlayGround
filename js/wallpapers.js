/* Hand-built SVG wallpapers, encoded as data URIs for zero network dependencies. */
(function () {
  'use strict';
  const N = (window.Nova = window.Nova || {});

  const wrap = (defs, body) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1920 1080' preserveAspectRatio='xMidYMid slice'><defs>${defs}</defs>${body}</svg>`;
  const blur = (id, n) => `<filter id='${id}' x='-40%' y='-40%' width='180%' height='180%'><feGaussianBlur stdDeviation='${n}'/></filter>`;

  const aurora = wrap(`
    <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#040817'/><stop offset='.5' stop-color='#0a1736'/><stop offset='1' stop-color='#071329'/></linearGradient>
    <radialGradient id='halo' cx='.5' cy='.5' r='.5'><stop stop-color='#7dd3fc' stop-opacity='.75'/><stop offset='.45' stop-color='#4f7dff' stop-opacity='.36'/><stop offset='1' stop-color='#4f7dff' stop-opacity='0'/></radialGradient>
    <linearGradient id='ribA' x1='0' y1='1' x2='1' y2='0'><stop stop-color='#2563eb'/><stop offset='.38' stop-color='#5b8cff'/><stop offset='.66' stop-color='#b06cff'/><stop offset='.86' stop-color='#ff79c8'/><stop offset='1' stop-color='#ffd08a'/></linearGradient>
    <linearGradient id='ribB' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#3ee6ff'/><stop offset='.5' stop-color='#5c7cff'/><stop offset='1' stop-color='#8b5cf6'/></linearGradient>
    <linearGradient id='ribC' x1='1' y1='0' x2='0' y2='1'><stop stop-color='#ff9ad5'/><stop offset='.55' stop-color='#a368ff'/><stop offset='1' stop-color='#2f6bff'/></linearGradient>
    <linearGradient id='floor' x1='0' y1='0' x2='0' y2='1'><stop stop-color='#020617' stop-opacity='0'/><stop offset='1' stop-color='#020617' stop-opacity='.78'/></linearGradient>
    ${blur('b30', '34')}${blur('b14', '14')}${blur('b4', '4.5')}
  `, `
    <rect width='1920' height='1080' fill='url(#bg)'/>
    <circle cx='1430' cy='420' r='690' fill='url(#halo)' opacity='.8'/>
    <ellipse cx='330' cy='170' rx='420' ry='280' fill='#1d4ed8' opacity='.22' filter='url(#b30)'/>
    <ellipse cx='1730' cy='850' rx='420' ry='310' fill='#0ea5e9' opacity='.24' filter='url(#b30)'/>
    <ellipse cx='1040' cy='740' rx='380' ry='260' fill='#7c3aed' opacity='.22' filter='url(#b30)'/>
    <g fill='none' stroke-linecap='round'>
      <path d='M-140 310 C 210 80, 470 300, 760 170 C 950 86, 1100 96, 1240 160' stroke='url(#ribB)' stroke-width='92' opacity='.46' filter='url(#b14)'/>
      <path d='M-140 310 C 210 80, 470 300, 760 170 C 950 86, 1100 96, 1240 160' stroke='url(#ribB)' stroke-width='24' opacity='.55' filter='url(#b4)'/>
      <path d='M690 1060 C 1070 905, 955 585, 1200 385 C 1372 240, 1620 255, 1714 440 C 1802 614, 1660 800, 1492 762 C 1320 722, 1318 500, 1488 378 C 1588 307, 1700 282, 1850 300' stroke='url(#ribA)' stroke-width='196' opacity='.42' filter='url(#b30)'/>
      <path d='M690 1060 C 1070 905, 955 585, 1200 385 C 1372 240, 1620 255, 1714 440 C 1802 614, 1660 800, 1492 762 C 1320 722, 1318 500, 1488 378 C 1588 307, 1700 282, 1850 300' stroke='url(#ribA)' stroke-width='104' opacity='.94' filter='url(#b4)'/>
      <path d='M690 1060 C 1070 905, 955 585, 1200 385 C 1372 240, 1620 255, 1714 440 C 1802 614, 1660 800, 1492 762 C 1320 722, 1318 500, 1488 378 C 1588 307, 1700 282, 1850 300' stroke='url(#ribC)' stroke-width='38' opacity='.9' filter='url(#b4)'/>
      <path d='M688 1054 C 1050 898, 946 588, 1188 394 C 1352 262, 1576 266, 1684 422' stroke='#ffffff' stroke-width='5' opacity='.34' filter='url(#b4)'/>
      <path d='M844 742 C 1006 628, 1218 598, 1380 660' stroke='url(#ribC)' stroke-width='15' opacity='.5' filter='url(#b4)'/>
    </g>
    <g fill='#dbeafe'>
      <circle cx='292' cy='168' r='2.2' opacity='.75'/><circle cx='452' cy='98' r='1.5' opacity='.55'/><circle cx='628' cy='216' r='1.8' opacity='.65'/><circle cx='836' cy='96' r='1.4' opacity='.5'/><circle cx='1040' cy='212' r='2' opacity='.6'/><circle cx='1182' cy='112' r='1.3' opacity='.55'/><circle cx='1680' cy='140' r='2' opacity='.65'/><circle cx='1554' cy='190' r='1.3' opacity='.45'/><circle cx='1830' cy='610' r='1.8' opacity='.5'/><circle cx='112' cy='640' r='1.7' opacity='.45'/>
    </g>
    <rect y='760' width='1920' height='320' fill='url(#floor)'/>
    <path d='M0 952 C 320 900, 560 980, 900 960 C 1240 940, 1540 860, 1920 920 L1920 1080 L0 1080Z' fill='#030712' opacity='.55'/>
  `);

  const sunset = wrap(`
    <linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop stop-color='#160b39'/><stop offset='.42' stop-color='#5b1b6d'/><stop offset='.72' stop-color='#e05263'/><stop offset='1' stop-color='#ffb36b'/></linearGradient>
    <radialGradient id='sun' cx='.5' cy='.45' r='.55'><stop stop-color='#fff7cf'/><stop offset='.55' stop-color='#ffd27a'/><stop offset='1' stop-color='#ff7a59'/></radialGradient>
    <linearGradient id='d1' x1='0' y1='0' x2='1' y2='0'><stop stop-color='#2a0f4d'/><stop offset='.5' stop-color='#5c1a69'/><stop offset='1' stop-color='#8e2666'/></linearGradient>
    <linearGradient id='d2' x1='0' y1='0' x2='1' y2='0'><stop stop-color='#16092f'/><stop offset='.55' stop-color='#3c1256'/><stop offset='1' stop-color='#6d1d61'/></linearGradient>
    <linearGradient id='d3' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#090418'/><stop offset='1' stop-color='#241044'/></linearGradient>
    <linearGradient id='glint' x1='0' y1='0' x2='1' y2='0'><stop stop-color='#ffb36b' stop-opacity='0'/><stop offset='.5' stop-color='#ffe3a3' stop-opacity='.8'/><stop offset='1' stop-color='#ffb36b' stop-opacity='0'/></linearGradient>
    ${blur('sb', '26')}${blur('s8', '8')}
  `, `
    <rect width='1920' height='1080' fill='url(#sky)'/>
    <circle cx='1330' cy='500' r='210' fill='#ffcf8a' opacity='.4' filter='url(#sb)'/>
    <circle cx='1330' cy='500' r='178' fill='url(#sun)'/>
    <g opacity='.65' fill='none' stroke='#ffd9a0' stroke-width='2'>
      <circle cx='1330' cy='500' r='250' opacity='.25'/><circle cx='1330' cy='500' r='318' opacity='.14'/>
    </g>
    <g fill='#ffe7c2'>
      <circle cx='240' cy='130' r='2.4'/><circle cx='430' cy='82' r='1.5'/><circle cx='650' cy='190' r='2'/><circle cx='880' cy='90' r='1.6'/><circle cx='1090' cy='170' r='2.2'/><circle cx='1540' cy='120' r='1.8'/><circle cx='1730' cy='210' r='2.3'/><circle cx='1820' cy='90' r='1.3'/><circle cx='120' cy='300' r='1.4'/><circle cx='1680' cy='360' r='1.5'/>
    </g>
    <g fill='#ffd9a0' opacity='.22' filter='url(#s8)'>
      <ellipse cx='420' cy='370' rx='250' ry='24'/><ellipse cx='1530' cy='270' rx='210' ry='18'/><ellipse cx='980' cy='330' rx='180' ry='14'/>
    </g>
    <path d='M0 730 C 290 650, 520 760, 800 720 C 1120 674, 1360 610, 1920 700 L1920 1080 L0 1080Z' fill='url(#d1)'/>
    <path d='M0 810 C 260 730, 560 850, 900 800 C 1260 746, 1560 720, 1920 800 L1920 1080 L0 1080Z' fill='url(#d2)'/>
    <path d='M0 900 C 360 820, 700 940, 1080 890 C 1420 846, 1660 850, 1920 900 L1920 1080 L0 1080Z' fill='url(#d3)'/>
    <path d='M0 916 C 360 850, 700 956, 1080 910 C 1420 868, 1660 872, 1920 920' fill='none' stroke='url(#glint)' stroke-width='5' opacity='.7'/>
    <path d='M0 1010 C 420 930, 780 1010, 1140 980 C 1460 952, 1740 970, 1920 1000 L1920 1080 L0 1080Z' fill='#070313'/>
    <g fill='#070313' opacity='.92'>
      <path d='M150 1010 l22 -82 l14 44 l20 -66 l24 104z'/><path d='M218 1010 l14 -48 l12 24 l18 -40 l18 64z'/>
      <path d='M1610 990 l20 -76 l16 42 l22 -58 l22 92z'/><path d='M1692 996 l12 -38 l12 20 l16 -34 l14 52z'/>
    </g>
  `);

  const emerald = wrap(`
    <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#021412'/><stop offset='.5' stop-color='#052e2b'/><stop offset='1' stop-color='#064e3b'/></linearGradient>
    <radialGradient id='glow' cx='.5' cy='.5' r='.5'><stop stop-color='#6ee7b7' stop-opacity='.55'/><stop offset='1' stop-color='#10b981' stop-opacity='0'/></radialGradient>
    <linearGradient id='r1' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#a7f3d0'/><stop offset='.35' stop-color='#2dd4bf'/><stop offset='.7' stop-color='#0ea5e9'/><stop offset='1' stop-color='#1d4ed8'/></linearGradient>
    <linearGradient id='r2' x1='1' y1='0' x2='0' y2='1'><stop stop-color='#fbbf24'/><stop offset='.45' stop-color='#34d399'/><stop offset='1' stop-color='#0f766e'/></linearGradient>
    <linearGradient id='beam' x1='0' y1='0' x2='1' y2='0'><stop stop-color='#a7f3d0' stop-opacity='0'/><stop offset='.5' stop-color='#a7f3d0' stop-opacity='.6'/><stop offset='1' stop-color='#a7f3d0' stop-opacity='0'/></linearGradient>
    ${blur('e40', '42')}${blur('e12', '12')}${blur('e4', '4')}
  `, `
    <rect width='1920' height='1080' fill='url(#bg)'/>
    <circle cx='1520' cy='260' r='560' fill='url(#glow)'/>
    <ellipse cx='320' cy='860' rx='540' ry='340' fill='#0d9488' opacity='.35' filter='url(#e40)'/>
    <ellipse cx='1500' cy='900' rx='430' ry='260' fill='#059669' opacity='.42' filter='url(#e40)'/>
    <ellipse cx='900' cy='120' rx='380' ry='200' fill='#0891b2' opacity='.3' filter='url(#e40)'/>
    <g fill='none' stroke-linecap='round'>
      <path d='M270 1090 C 520 730, 810 820, 1070 600 C 1280 424, 1270 210, 1530 120 C 1710 58, 1850 130, 1890 250' stroke='url(#r1)' stroke-width='176' opacity='.34' filter='url(#e40)'/>
      <path d='M270 1090 C 520 730, 810 820, 1070 600 C 1280 424, 1270 210, 1530 120 C 1710 58, 1850 130, 1890 250' stroke='url(#r1)' stroke-width='92' opacity='.88' filter='url(#e4)'/>
      <path d='M270 1090 C 520 730, 810 820, 1070 600 C 1280 424, 1270 210, 1530 120 C 1710 58, 1850 130, 1890 250' stroke='#d1fae5' stroke-width='6' opacity='.4' filter='url(#e4)'/>
      <path d='M180 760 C 430 600, 620 640, 800 480 C 922 370, 956 246, 1120 190' stroke='url(#r2)' stroke-width='22' opacity='.7' filter='url(#e4)'/>
      <path d='M60 420 C 280 270, 520 300, 700 150' stroke='url(#beam)' stroke-width='3' opacity='.55'/>
      <path d='M1160 1080 C 1330 890, 1580 900, 1700 760 C 1788 658, 1760 540, 1880 480' stroke='url(#r2)' stroke-width='54' opacity='.6' filter='url(#e12)'/>
    </g>
    <g stroke='#d1fae5' fill='none' opacity='.3'>
      <circle cx='160' cy='136' r='96' stroke-width='1.4'/><circle cx='160' cy='136' r='130' stroke-width='1' opacity='.6'/><circle cx='160' cy='136' r='170' stroke-width='1' opacity='.35'/>
    </g>
    <g fill='#d1fae5'><circle cx='160' cy='136' r='4'/><circle cx='1160' cy='86' r='2' opacity='.7'/><circle cx='1260' cy='150' r='1.5' opacity='.6'/><circle cx='700' cy='90' r='1.8' opacity='.55'/><circle cx='1830' cy='360' r='1.6' opacity='.6'/></g>
  `);

  const nebula = wrap(`
    <radialGradient id='bg' cx='.62' cy='.42' r='.86'><stop stop-color='#2b145c'/><stop offset='.42' stop-color='#130a2f'/><stop offset='1' stop-color='#05030f'/></radialGradient>
    <radialGradient id='n1'><stop stop-color='#f472b6' stop-opacity='.72'/><stop offset='1' stop-color='#f472b6' stop-opacity='0'/></radialGradient>
    <radialGradient id='n2'><stop stop-color='#818cf8' stop-opacity='.8'/><stop offset='1' stop-color='#4f46e5' stop-opacity='0'/></radialGradient>
    <radialGradient id='n3'><stop stop-color='#22d3ee' stop-opacity='.6'/><stop offset='1' stop-color='#0891b2' stop-opacity='0'/></radialGradient>
    <linearGradient id='ring' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#f0abfc'/><stop offset='.45' stop-color='#818cf8'/><stop offset='1' stop-color='#22d3ee'/></linearGradient>
    <linearGradient id='ring2' x1='1' y1='0' x2='0' y2='1'><stop stop-color='#fda4af'/><stop offset='1' stop-color='#a78bfa' stop-opacity='0'/></linearGradient>
    ${blur('n40', '52')}${blur('n8', '8')}
  `, `
    <rect width='1920' height='1080' fill='url(#bg)'/>
    <circle cx='1180' cy='460' r='520' fill='url(#n1)' filter='url(#n40)'/>
    <circle cx='820' cy='640' r='460' fill='url(#n2)' filter='url(#n40)'/>
    <circle cx='1520' cy='260' r='300' fill='url(#n3)' filter='url(#n40)'/>
    <circle cx='380' cy='240' r='360' fill='url(#n2)' opacity='.45' filter='url(#n40)'/>
    <g fill='none' stroke-linecap='round'>
      <ellipse cx='1200' cy='500' rx='470' ry='250' transform='rotate(-24 1200 500)' stroke='url(#ring)' stroke-width='54' opacity='.8' filter='url(#n8)'/>
      <ellipse cx='1200' cy='500' rx='470' ry='250' transform='rotate(-24 1200 500)' stroke='#fff' stroke-width='2.5' opacity='.42'/>
      <ellipse cx='1200' cy='500' rx='330' ry='160' transform='rotate(-24 1200 500)' stroke='url(#ring2)' stroke-width='22' opacity='.85' filter='url(#n8)'/>
      <path d='M420 800 C 720 690, 860 520, 1080 440' stroke='url(#ring2)' stroke-width='3' fill='none' opacity='.6'/>
    </g>
    <circle cx='1200' cy='500' r='86' fill='#090518' opacity='.88'/>
    <circle cx='1200' cy='500' r='86' fill='none' stroke='url(#ring)' stroke-width='7' opacity='.85'/>
    <g fill='#fff'>
      <circle cx='160' cy='140' r='2' opacity='.8'/><circle cx='270' cy='330' r='1.4' opacity='.6'/><circle cx='540' cy='100' r='2.2' opacity='.8'/><circle cx='700' cy='240' r='1.3' opacity='.55'/><circle cx='940' cy='90' r='1.6' opacity='.65'/><circle cx='1580' cy='110' r='2' opacity='.75'/><circle cx='1740' cy='330' r='1.5' opacity='.65'/><circle cx='1840' cy='160' r='2.2' opacity='.8'/><circle cx='1660' cy='620' r='1.5' opacity='.6'/><circle cx='1000' cy='930' r='1.6' opacity='.55'/><circle cx='1440' cy='920' r='2.1' opacity='.65'/><circle cx='360' cy='860' r='1.5' opacity='.55'/><circle cx='170' cy='580' r='1.3' opacity='.5'/><circle cx='760' cy='450' r='1.4' opacity='.55'/><circle cx='1310' cy='250' r='1.6' opacity='.7'/><circle cx='630' cy='720' r='2' opacity='.6'/><circle cx='1540' cy='830' r='1.3' opacity='.6'/>
    </g>
    <circle cx='630' cy='720' r='7' fill='#f0abfc' opacity='.8' filter='url(#n8)'/>
    <circle cx='1540' cy='830' r='5' fill='#67e8f9' opacity='.8' filter='url(#n8)'/>
  `);

  const mono = wrap(`
    <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#080b12'/><stop offset='.55' stop-color='#101827'/><stop offset='1' stop-color='#0a1120'/></linearGradient>
    <linearGradient id='line' x1='0' y1='1' x2='1' y2='0'><stop stop-color='#1d4ed8' stop-opacity='0'/><stop offset='.32' stop-color='#38bdf8'/><stop offset='.7' stop-color='#818cf8'/><stop offset='1' stop-color='#e879f9' stop-opacity='.15'/></linearGradient>
    <radialGradient id='gl' cx='.5' cy='.5' r='.5'><stop stop-color='#38bdf8' stop-opacity='.24'/><stop offset='1' stop-color='#38bdf8' stop-opacity='0'/></radialGradient>
    ${blur('m18', '20')}
  `, `
    <rect width='1920' height='1080' fill='url(#bg)'/>
    <circle cx='1330' cy='480' r='600' fill='url(#gl)'/>
    <g fill='none' stroke='url(#line)'>
      <circle cx='1330' cy='480' r='470' stroke-width='1.4' opacity='.35'/>
      <circle cx='1330' cy='480' r='370' stroke-width='88' opacity='.32' filter='url(#m18)'/>
      <circle cx='1330' cy='480' r='370' stroke-width='34'/>
      <circle cx='1330' cy='480' r='286' stroke-width='1.6' opacity='.55'/>
      <circle cx='1330' cy='480' r='196' stroke-width='1.2' opacity='.4'/>
      <path d='M0 900 L1920 420' stroke-width='1' opacity='.3'/>
      <path d='M0 990 L1920 510' stroke-width='1' opacity='.18'/>
      <path d='M0 1080 L1920 600' stroke-width='1' opacity='.12'/>
    </g>
    <circle cx='1548' cy='208' r='9' fill='#e0f2fe'/>
    <circle cx='1548' cy='208' r='22' fill='none' stroke='#7dd3fc' stroke-width='1.5' opacity='.6'/>
    <g fill='none' stroke='#7dd3fc' stroke-width='1.5' opacity='.5'><path d='M1330 30v60M1330 870v60M880 480h60M1720 480h60'/></g>
    <g fill='#cbd5e1' opacity='.7'>
      <circle cx='210' cy='760' r='2'/><circle cx='280' cy='820' r='1.4'/><circle cx='390' cy='730' r='1.6'/><circle cx='500' cy='860' r='2.2'/><circle cx='640' cy='790' r='1.5'/><circle cx='780' cy='900' r='1.7'/><circle cx='960' cy='820' r='1.4'/>
    </g>
    <rect x='94' y='94' width='152' height='152' rx='38' fill='none' stroke='#e2e8f0' opacity='.16' stroke-width='2'/>
    <path d='M136 214V126l34 34 34-34v88' fill='none' stroke='#e2e8f0' stroke-width='10' stroke-linecap='round' stroke-linejoin='round' opacity='.8'/>
  `);

  N.wallpapers = {
    aurora: { name: 'Aurora Bloom', css: `url("data:image/svg+xml,${encodeURIComponent(aurora)}")` },
    sunset: { name: 'Sunset Dunes', css: `url("data:image/svg+xml,${encodeURIComponent(sunset)}")` },
    emerald: { name: 'Emerald Flow', css: `url("data:image/svg+xml,${encodeURIComponent(emerald)}")` },
    nebula: { name: 'Nebula', css: `url("data:image/svg+xml,${encodeURIComponent(nebula)}")` },
    mono: { name: 'Mono Ring', css: `url("data:image/svg+xml,${encodeURIComponent(mono)}")` }
  };
})();
