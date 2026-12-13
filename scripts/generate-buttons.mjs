import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONT_SANS, THEMES, escapeXml } from './theme.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = resolve(__dirname, '../assets');

const ICONS = {
  // Minimal geometric X mark (12x12 box shifted to x=12, y=10)
  x: (color) =>
    `<path d="M13.2 10.6h1.9l2.7 3.7 3.1-3.7h1.4l-3.8 4.5 4.2 5.7h-1.9l-2.9-4-3.4 4h-1.4l4.1-4.8-4-5.4zm2.4 1l5 6.8h.8l-5-6.8h-.8z" fill="${color}" />`,
  // Minimal envelope outline
  email: (color) =>
    `<g stroke="${color}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <rect x="12.5" y="11.2" width="11.5" height="9" rx="1.8" />
      <path d="M13.2 12.2l5.05 3.65L23.3 12.2" />
    </g>`,
  // Minimal stacked notebook / local knowledge icon for Ledge
  ledge: (color) =>
    `<g stroke="${color}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M18.2 10.8L12.6 13.7l5.6 2.9 5.6-2.9-5.6-2.9z" />
      <path d="M12.6 16.5l5.6 2.9 5.6-2.9" />
      <path d="M12.6 19.2l5.6 2.9 5.6-2.9" />
    </g>`,
  // Minimal bar chart / usage monitor icon
  monitor: (color) =>
    `<g stroke="${color}" stroke-width="1.35" stroke-linecap="round" fill="none">
      <line x1="13.8" y1="20.4" x2="13.8" y2="16.4" />
      <line x1="17.6" y1="20.4" x2="17.6" y2="11.6" />
      <line x1="21.4" y1="20.4" x2="21.4" y2="14.2" />
    </g>`,
};

const BUTTONS = [
  { id: 'x', label: '@this_cassian', width: 146, icon: 'x' },
  { id: 'email', label: 'Email', width: 92, icon: 'email' },
  { id: 'ledge', label: 'Ledge', width: 96, icon: 'ledge' },
  { id: 'monitor', label: 'Usage Monitor', width: 146, icon: 'monitor' },
];

function renderButtonSvg(mode, btn) {
  const t = THEMES[mode];
  const w = btn.width;
  const h = 32;
  const arrowX = w - 18;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${escapeXml(btn.label)}">
  <defs>
    <linearGradient id="btnBg-${btn.id}-${mode}" x1="0" y1="0" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.surfaceTop}" />
      <stop offset="100%" stop-color="${t.surfaceBottom}" />
    </linearGradient>
    <clipPath id="btnClip-${btn.id}-${mode}">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" />
    </clipPath>
  </defs>

  <style>
    .btn-label {
      font-family: ${FONT_SANS};
      font-size: 12.5px;
      font-weight: 500;
      letter-spacing: -0.01em;
      fill: ${t.ink};
    }
  </style>

  <g clip-path="url(#btnClip-${btn.id}-${mode})">
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#btnBg-${btn.id}-${mode})" />
    <line x1="8" y1="1.5" x2="${w - 8}" y2="1.5" stroke="${t.topHighlight}" stroke-width="1" />
  </g>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" stroke="${t.border}" stroke-width="1" />

  ${ICONS[btn.icon](t.label2)}

  <text x="32" y="20" class="btn-label">${escapeXml(btn.label)}</text>

  <!-- Subtle external/action arrow cue -->
  <path d="M${arrowX} 19.2L${arrowX + 5.2} 14M${arrowX + 1.2} 14h4v4" stroke="${t.label3}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.8" />
</svg>
`;
}

for (const btn of BUTTONS) {
  for (const mode of ['dark', 'light']) {
    const outPath = resolve(ASSETS_DIR, `btn-${btn.id}-${mode}.svg`);
    writeFileSync(outPath, renderButtonSvg(mode, btn), 'utf8');
    console.log(`Generated ${outPath}`);
  }
}
