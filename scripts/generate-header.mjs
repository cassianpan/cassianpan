import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONT_MONO, FONT_SANS, THEMES, escapeXml } from './theme.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = resolve(__dirname, '../assets');

const PROFILE = {
  name: 'Cassian',
  handle: '@cassianpan',
  role: 'Full-stack engineer · AI-native developer tools',
  xHandle: '@this_cassian',
  since: '2017',
};

function renderHeaderSvg(mode) {
  const t = THEMES[mode];
  const width = 840;
  const height = 108;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(PROFILE.name)} — ${escapeXml(PROFILE.role)}">
  <defs>
    <linearGradient id="satinSurface-${mode}" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.surfaceTop}" />
      <stop offset="100%" stop-color="${t.surfaceBottom}" />
    </linearGradient>
    <clipPath id="cardClip-${mode}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" />
    </clipPath>
  </defs>

  <style>
    .name {
      font-family: ${FONT_SANS};
      font-size: 27px;
      font-weight: 650;
      letter-spacing: -0.03em;
      fill: ${t.ink};
    }
    .handle {
      font-family: ${FONT_MONO};
      font-size: 12px;
      font-weight: 400;
      fill: ${t.label3};
    }
    .role {
      font-family: ${FONT_SANS};
      font-size: 14px;
      font-weight: 400;
      fill: ${t.label2};
    }
    .kv-label {
      font-family: ${FONT_SANS};
      font-size: 12px;
      font-weight: 400;
      fill: ${t.label3};
    }
    .kv-val {
      font-family: ${FONT_MONO};
      font-size: 12px;
      font-weight: 500;
      fill: ${t.label2};
    }
  </style>

  <!-- Subtle satin surface with quiet top edge sheen -->
  <g clip-path="url(#cardClip-${mode})">
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#satinSurface-${mode})" />
    <line x1="12" y1="1.5" x2="${width - 12}" y2="1.5" stroke="${t.topHighlight}" stroke-width="1" />
  </g>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" stroke="${t.border}" stroke-width="1" />

  <!-- Pure typographic identity -->
  <text x="30" y="48" class="name">${escapeXml(PROFILE.name)}</text>
  <rect x="136" y="30" width="96" height="22" rx="6" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
  <text x="184" y="44.5" text-anchor="middle" class="handle">${escapeXml(PROFILE.handle)}</text>
  <text x="30" y="74" class="role">${escapeXml(PROFILE.role)}</text>

  <!-- Hairline divider & right metadata block -->
  <line x1="616" y1="22" x2="616" y2="86" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="640" y="45" class="kv-label">X</text>
  <text x="810" y="45" text-anchor="end" class="kv-val">${escapeXml(PROFILE.xHandle)}</text>

  <line x1="640" y1="55" x2="810" y2="55" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="640" y="73" class="kv-label">GitHub since</text>
  <text x="810" y="73" text-anchor="end" class="kv-val">${escapeXml(PROFILE.since)}</text>
</svg>
`;
}

for (const mode of ['dark', 'light']) {
  const outPath = resolve(ASSETS_DIR, `header-${mode}.svg`);
  writeFileSync(outPath, renderHeaderSvg(mode), 'utf8');
  console.log(`Generated ${outPath}`);
}
