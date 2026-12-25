// SVG artwork: drawing-canvas backgrounds, figures and the Kite mark.
// Backgrounds use a 1000-unit-wide coordinate space that matches the drawing canvas.

const LINE = '#AEB8D0';
const LABEL = '#7A86A8';
const FONT = "'Atkinson Hyperlegible', system-ui, sans-serif";

const wrap = (w, h, inner) =>
  `<svg class="bg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

const label = (x, y, text, size = 30, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${LABEL}" text-anchor="${anchor}">${text}</text>`;

const outline = `fill="#fff" stroke="${LINE}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

const BG = {
  blank: () => '',

  dots: (w, h) => `
    <defs><pattern id="kdots" width="40" height="40" patternUnits="userSpaceOnUse">
      <circle cx="20" cy="20" r="2.4" fill="#D6DCEA"/></pattern></defs>
    <rect width="${w}" height="${h}" fill="url(#kdots)"/>`,

  body: () => `
    <circle cx="500" cy="170" r="105" ${outline}/>
    <path ${outline} d="M465,272 C440,290 400,300 360,312 C330,322 318,350 312,380 L262,620
      C255,655 300,668 312,640 L370,440 L372,700 L362,1160 C360,1190 470,1192 472,1165 L492,820
      C495,800 505,800 508,820 L528,1165 C530,1192 640,1190 638,1160 L628,700 L630,440 L688,640
      C700,668 745,655 738,620 L688,380 C682,350 670,322 640,312 C600,300 560,290 535,272 Z"/>
    ${label(120, 1220, 'Front', 28, 'start')}`,

  iceberg: (w, h) => `
    <rect x="0" y="260" width="${w}" height="${h - 260}" fill="#E7F2FB"/>
    <path d="M0,260 q40,-14 80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0"
      fill="none" stroke="#9CC9EA" stroke-width="6"/>
    <path ${outline} d="M330,262 L220,470 L270,720 L480,850 L720,780 L800,520 L690,262 Z" fill="#F6FBFF"/>
    <path ${outline} d="M385,258 L470,118 L520,150 L565,92 L645,258 Z"/>
    ${label(60, 120, 'What people see', 30, 'start')}
    ${label(500, 640, 'What’s underneath', 30)}`,

  volcano: () => `
    <line x1="40" y1="742" x2="960" y2="742" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>
    <path ${outline} fill="#FFF6F0" d="M120,740 L410,300 Q430,280 450,300 Q500,330 550,300 Q570,280 590,300 L880,740 Z"/>
    <g fill="none" stroke="${LINE}" stroke-width="5" stroke-dasharray="10 14" stroke-linecap="round">
      <circle cx="470" cy="215" r="40"/><circle cx="535" cy="150" r="55"/><circle cx="610" cy="75" r="42"/>
    </g>`,

  heart: () => `
    <path ${outline} d="M500,830 C120,570 70,310 250,205 C375,135 470,195 500,285
      C530,195 625,135 750,205 C930,310 880,570 500,830 Z"/>`,

  hand: () => {
    const shapes = `
      <rect x="340" y="150" width="88" height="380" rx="44"/>
      <rect x="436" y="105" width="88" height="420" rx="44"/>
      <rect x="532" y="135" width="88" height="390" rx="44"/>
      <rect x="626" y="225" width="82" height="310" rx="41"/>
      <rect x="230" y="480" width="96" height="270" rx="48" transform="rotate(-40 278 615)"/>
      <rect x="330" y="440" width="380" height="470" rx="110"/>`;
    const tip = (x, y, n) =>
      `<circle cx="${x}" cy="${y}" r="24" fill="#F3F6FC" stroke="${LINE}" stroke-width="3"/>${label(x, y + 10, n, 28)}`;
    return `
      <g fill="none" stroke="${LINE}" stroke-width="12" stroke-linejoin="round">${shapes}</g>
      <g fill="#fff">${shapes}</g>
      ${tip(215, 535, 1)}${tip(384, 205, 2)}${tip(480, 160, 3)}${tip(576, 190, 4)}${tip(667, 278, 5)}`;
  },

  circles: () => `
    <circle cx="500" cy="416" r="380" fill="#F5F3FC" stroke="${LINE}" stroke-width="6"/>
    <circle cx="500" cy="416" r="190" fill="#EAF6EC" stroke="${LINE}" stroke-width="6"/>
    ${label(500, 280, 'I can control', 32)}
    ${label(500, 92, 'I can’t control', 32)}`,

  shield: () => `
    <defs><clipPath id="kshield"><path d="M500,50 L880,160 C880,520 790,820 500,1000 C210,820 120,520 120,160 Z"/></clipPath></defs>
    <path ${outline} d="M500,50 L880,160 C880,520 790,820 500,1000 C210,820 120,520 120,160 Z"/>
    <g clip-path="url(#kshield)" stroke="${LINE}" stroke-width="6">
      <line x1="500" y1="40" x2="500" y2="1010"/><line x1="100" y1="450" x2="900" y2="450"/>
    </g>
    ${label(320, 245, 'I’m good at', 30)}${label(680, 245, 'I’m proud of', 30)}
    ${label(335, 520, 'People who care', 30)}${label(665, 520, 'What makes me me', 30)}`,

  faces: () => {
    const face = (cx, cy, name) => `<circle cx="${cx}" cy="${cy}" r="140" ${outline} fill="#FFFBEF"/>${label(cx, cy + 192, name, 34)}`;
    return face(270, 205, 'Happy') + face(730, 205, 'Sad') + face(270, 585, 'Mad') + face(730, 585, 'Scared');
  },

  stoplight: () => {
    const light = (y, c, name, hint) => `<circle cx="300" cy="${y}" r="104" fill="${c}" stroke="${LINE}" stroke-width="6"/>${label(300, y + 11, name, 36)}${label(600, y + 10, hint, 30, 'start')}`;
    return `<rect x="150" y="30" width="300" height="808" rx="60" ${outline}/>
      ${light(168, '#FDECEC', 'Stop', 'Freeze and breathe')}${light(434, '#FFF8DC', 'Think', 'What are my choices?')}${light(700, '#EAF6EC', 'Go', 'Try a good one')}`;
  },

  jar: () => `
    <rect x="300" y="40" width="400" height="86" rx="20" ${outline} style="fill:#F3F6FC"/>
    <path ${outline} d="M330,126 H670 V176 Q790,216 790,330 V800 Q790,910 680,910 H320 Q210,910 210,800 V330 Q210,216 330,176 Z"/>
    <path d="M262,360 V640" stroke="#DCE6F5" stroke-width="18" stroke-linecap="round"/>
    ${label(500, 96, 'Closed until Worry Time', 30)}`,

  rings: () => `
    <circle cx="500" cy="455" r="430" fill="#F3F6FC" stroke="${LINE}" stroke-width="6"/>
    <circle cx="500" cy="455" r="292" fill="#EAF6EC" stroke="${LINE}" stroke-width="6"/>
    <circle cx="500" cy="455" r="154" fill="#FDECF4" stroke="${LINE}" stroke-width="6"/>
    ${label(500, 88, 'Waves', 32)}${label(500, 226, 'High fives', 32)}${label(500, 364, 'Hugs', 32)}
    <circle cx="500" cy="440" r="24" ${outline}/><path d="M500,464 V530 M462,490 H538 M500,530 L474,574 M500,530 L526,574" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>`,

  houses: () => {
    const house = (x) => `<path ${outline} d="M${x},310 V650 H${x + 380} V310"/><path ${outline} d="M${x - 34},322 L${x + 190},120 L${x + 414},322 Z"/>`;
    return `<line x1="20" y1="652" x2="980" y2="652" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>${house(60)}${house(560)}`;
  },

  bucket: () => `
    <path d="M250,190 Q500,-30 750,190" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>
    <path ${outline} fill="#F8FBFF" d="M230,190 L300,790 Q500,835 700,790 L770,190 Z"/>
    <ellipse cx="500" cy="190" rx="270" ry="38" fill="#fff" stroke="${LINE}" stroke-width="6"/>
    <g fill="#fff" stroke="${LINE}" stroke-width="6" stroke-linejoin="round">
      <path d="M738,520 h90 v26 h-30 v34 h-34 v-34 h-26"/>
      <path d="M722,670 h90 v26 h-30 v34 h-34 v-34 h-26"/>
    </g>
    ${label(500, 110, 'What fills it', 30)}
    ${label(930, 620, 'Taps', 28, 'end')}`,

  venn: () => `
    <circle cx="395" cy="312" r="235" fill="#FDECEC" fill-opacity=".85" stroke="${LINE}" stroke-width="6"/>
    <circle cx="605" cy="312" r="235" fill="#E7F0FB" fill-opacity=".7" stroke="${LINE}" stroke-width="6"/>
    ${label(265, 300, 'Emotion', 32)}${label(265, 338, 'mind', 32)}
    ${label(735, 300, 'Reasonable', 32)}${label(735, 338, 'mind', 32)}
    ${label(500, 300, 'Wise', 32)}${label(500, 338, 'mind', 32)}`,
};

export function background(name, aspect) {
  const w = 1000;
  const h = Math.round(1000 / aspect);
  const fn = BG[name] || BG.blank;
  return wrap(w, h, fn(w, h));
}

export function figure(name) {
  if (name !== 'triangle') return '';
  const node = (x, y, emoji, text, fill) => `
    <g transform="translate(${x} ${y})">
      <rect x="-92" y="-34" width="184" height="68" rx="34" fill="${fill}" stroke="#1F2B4D" stroke-width="3"/>
      <text x="-56" y="11" font-size="30" text-anchor="middle">${emoji}</text>
      <text x="18" y="10" font-family="Grandstander, ${FONT}" font-weight="700" font-size="26" fill="#1F2B4D" text-anchor="middle">${text}</text>
    </g>`;
  const arrow = (x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1F2B4D" stroke-width="4" marker-start="url(#karr)" marker-end="url(#karr)"/>`;
  return `<svg viewBox="0 0 640 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Thoughts, feelings and actions are connected">
    <defs><marker id="karr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#1F2B4D"/></marker></defs>
    ${arrow(270, 92, 170, 228)}${arrow(370, 92, 470, 228)}${arrow(222, 282, 418, 282)}
    ${node(320, 54, '💭', 'Thoughts', '#DCEFFB')}
    ${node(114, 282, '❤️', 'Feelings', '#FCE1EE')}
    ${node(526, 282, '🏃', 'Actions', '#E2F3E6')}
  </svg>`;
}

// The Kite mark: a four-panel kite with a bowed tail.
export function kiteMark(size = 32, cls = '') {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M32,50 C30,56 36,58 34,63" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M32,3 L12,23 L32,23 Z" fill="#F7C531"/><path d="M32,3 L52,23 L32,23 Z" fill="#E5484D"/>
    <path d="M12,23 L32,50 L32,23 Z" fill="#2E9BDB"/><path d="M52,23 L32,50 L32,23 Z" fill="#3FA45B"/>
    <path d="M32,3 L52,23 L32,50 L12,23 Z M32,3 V50 M12,23 H52" fill="none" stroke="#1F2B4D" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`;
}

// Larger kite for the home screen, with a string that draws itself once.
export function kiteHero() {
  return `<svg class="hero-kite" viewBox="0 0 420 260" aria-hidden="true" focusable="false">
    <path class="kite-string" d="M40,250 C120,230 150,170 200,150 C235,136 252,114 263,92"
      fill="none" stroke="#1F2B4D" stroke-width="3" stroke-linecap="round"/>
    <g class="kite-body" transform="translate(282 14) rotate(14)">
      <path d="M0,0 L-52,52 L0,52 Z" fill="#F7C531"/><path d="M0,0 L52,52 L0,52 Z" fill="#E5484D"/>
      <path d="M-52,52 L0,124 L0,52 Z" fill="#2E9BDB"/><path d="M52,52 L0,124 L0,52 Z" fill="#3FA45B"/>
      <path d="M0,0 L52,52 L0,124 L-52,52 Z M0,0 V124 M-52,52 H52" fill="none" stroke="#1F2B4D" stroke-width="5" stroke-linejoin="round"/>
      <path d="M0,124 C-14,146 14,160 -2,184 C-14,202 10,214 2,236" fill="none" stroke="#1F2B4D" stroke-width="3" stroke-linecap="round"/>
      <path d="M-14,150 l14,6 l-14,6 z M14,150 l-14,6 l14,6 z" fill="#E0559A"/>
      <path d="M-16,198 l14,6 l-14,6 z M12,198 l-14,6 l14,6 z" fill="#7C5CE0"/>
    </g>
  </svg>`;
}
