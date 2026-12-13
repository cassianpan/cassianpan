import { readFileSync, writeFileSync } from 'node:fs';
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

function loadAvatarDataUri() {
  const avatarPath = resolve(ASSETS_DIR, 'avatar.jpg');
  const buf = readFileSync(avatarPath);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

function renderHeaderSvg(mode, avatarUri) {
  const t = THEMES[mode];
  const width = 840;
  const height = 124;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(PROFILE.name)} — ${escapeXml(PROFILE.role)}">
  <defs>
    <linearGradient id="satinSurface-${mode}" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.surfaceTop}" />
      <stop offset="100%" stop-color="${t.surfaceBottom}" />
    </linearGradient>
    <clipPath id="cardClip-${mode}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" />
    </clipPath>
    <clipPath id="avatarClip-${mode}">
      <rect x="28" y="30" width="64" height="64" rx="14" />
    </clipPath>
  </defs>

  <style>
    .name {
      font-family: ${FONT_SANS};
      font-size: 25px;
      font-weight: 650;
      letter-spacing: -0.028em;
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

  <!-- Real GitHub avatar with satin squircle framing -->
  <image
    href="${avatarUri}"
    x="28"
    y="30"
    width="64"
    height="64"
    preserveAspectRatio="xMidYMid slice"
    clip-path="url(#avatarClip-${mode})"
  />
  <rect x="28.5" y="30.5" width="63" height="63" rx="13.5" stroke="${t.avatarRing}" stroke-width="1" />

  <!-- Identity typography -->
  <text x="112" y="55" class="name">${escapeXml(PROFILE.name)}</text>
  <rect x="210" y="37" width="96" height="22" rx="6" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
  <text x="258" y="51.5" text-anchor="middle" class="handle">${escapeXml(PROFILE.handle)}</text>
  <text x="112" y="79" class="role">${escapeXml(PROFILE.role)}</text>

  <!-- Hairline divider & right metadata block -->
  <line x1="616" y1="28" x2="616" y2="96" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="640" y="53" class="kv-label">X</text>
  <text x="812" y="53" text-anchor="end" class="kv-val">${escapeXml(PROFILE.xHandle)}</text>

  <line x1="640" y1="63" x2="812" y2="63" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="640" y="81" class="kv-label">GitHub since</text>
  <text x="812" y="81" text-anchor="end" class="kv-val">${escapeXml(PROFILE.since)}</text>
</svg>
`;
}

const avatarUri = loadAvatarDataUri();
for (const mode of ['dark', 'light']) {
  const outPath = resolve(ASSETS_DIR, `header-${mode}.svg`);
  writeFileSync(outPath, renderHeaderSvg(mode, avatarUri), 'utf8');
  console.log(`Generated ${outPath}`);
}
