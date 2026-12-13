import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONT_MONO, FONT_SANS, THEMES, escapeXml } from './theme.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = resolve(__dirname, '../assets');
const USERNAME = process.env.GITHUB_USERNAME || 'cassianpan';

function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  try {
    return execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new Error('Missing GITHUB_TOKEN environment variable (and gh auth token unavailable).');
  }
}

const QUERY = `
query($login: String!) {
  user(login: $login) {
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          firstDay
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
`;

async function fetchProfileStats(token) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${USERNAME}-profile-stats`,
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: USERNAME },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL error: ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user not found: ${USERNAME}`);
  }

  const repos = user.repositories.nodes;
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
  const originalRepos = user.repositories.totalCount;

  const calendar = user.contributionsCollection.contributionCalendar;
  const allWeeks = calendar.weeks;
  const allDays = allWeeks.flatMap((week) => week.contributionDays);
  const activeDays = allDays.filter((day) => day.contributionCount > 0).length;

  let bestStreak = 0;
  let running = 0;
  for (const day of allDays) {
    if (day.contributionCount > 0) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = allDays.length - 1; i >= 0; i -= 1) {
    const count = allDays[i].contributionCount;
    if (count > 0) {
      currentStreak += 1;
    } else if (currentStreak === 0 && i === allDays.length - 1) {
      continue;
    } else {
      break;
    }
  }

  const recentWeeks = allWeeks.slice(-24).map((week) => ({
    firstDay: week.firstDay,
    total: week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0),
  }));

  const langBytes = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages.edges) {
      const { name } = edge.node;
      langBytes.set(name, (langBytes.get(name) || 0) + edge.size);
    }
  }

  const totalBytes = [...langBytes.values()].reduce((sum, v) => sum + v, 0);
  const sortedLangs = [...langBytes.entries()].sort((a, b) => b[1] - a[1]);

  let topLangs = [];
  if (totalBytes > 0) {
    const primary = sortedLangs.slice(0, 3);
    const restBytes = sortedLangs.slice(3).reduce((sum, [, size]) => sum + size, 0);
    const items = primary.map(([name, size]) => ({ name, bytes: size }));
    if (restBytes > 0) {
      items.push({ name: 'Other', bytes: restBytes });
    }

    const rawPercents = items.map((item) => (item.bytes / totalBytes) * 100);
    const rounded = rawPercents.map((p) => Math.round(p * 10) / 10);
    const diff = Math.round((100 - rounded.reduce((s, v) => s + v, 0)) * 10) / 10;
    if (rounded.length > 0 && diff !== 0) {
      rounded[rounded.length - 1] = Math.max(
        0.1,
        Math.round((rounded[rounded.length - 1] + diff) * 10) / 10
      );
    }

    topLangs = items.map((item, idx) => ({
      name: item.name,
      percent: rounded[idx],
      ratio: item.bytes / totalBytes,
    }));
  }

  const updatedLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(new Date());

  return {
    totalContributions: calendar.totalContributions,
    currentStreak,
    bestStreak,
    activeDays,
    totalStars,
    originalRepos,
    recentWeeks,
    topLangs,
    updatedLabel,
  };
}

function barLevelIndex(count, maxCount) {
  if (count <= 0) return 0;
  const ratio = count / Math.max(maxCount, 1);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.52) return 2;
  if (ratio <= 0.78) return 3;
  return 4;
}

function monthShort(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d))
  );
}

function niceAxisMax(rawMax) {
  if (rawMax <= 10) return 10;
  if (rawMax <= 20) return 20;
  if (rawMax <= 50) return Math.ceil(rawMax / 10) * 10;
  if (rawMax <= 100) return Math.ceil(rawMax / 20) * 20;
  if (rawMax <= 250) return Math.ceil(rawMax / 50) * 50;
  return Math.ceil(rawMax / 100) * 100;
}

function renderStatsSvg(mode, stats) {
  const t = THEMES[mode];
  const width = 840;
  const height = 244;

  // Sunken chart well in left pane: x = 26..478 (width = 452), y = 104..220 (height = 116)
  // Bars inside well: x = 40..442 (24 bars * 11px + 23 gaps * 6px = 402px)
  const wellX = 26;
  const wellY = 104;
  const wellW = 452;
  const wellH = 116;

  const chartX = 40;
  const chartTopY = 135;
  const chartBottomY = 194;
  const chartMaxH = chartBottomY - chartTopY; // 62px
  const chartMidY = Math.round(chartTopY + chartMaxH / 2);
  const barWidth = 11;
  const barGap = 6;
  const maxWeekly = Math.max(...stats.recentWeeks.map((w) => w.total), 1);
  const axisMax = niceAxisMax(maxWeekly);
  const axisMid = Math.round(axisMax / 2);
  const last4wTotal = stats.recentWeeks
    .slice(-4)
    .reduce((sum, w) => sum + w.total, 0)
    .toLocaleString('en-US');

  const barsSvg = [];
  const monthLabelsSvg = [];
  let lastMonth = '';
  let lastMonthIdx = -99;

  stats.recentWeeks.forEach((week, idx) => {
    const x = chartX + idx * (barWidth + barGap);
    const barH =
      week.total === 0
        ? 3
        : Math.max(6, Math.round((week.total / axisMax) * chartMaxH));
    const y = chartBottomY - barH;
    const fill = t.barLevels[barLevelIndex(week.total, maxWeekly)];

    barsSvg.push(
      `    <rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="2.2" fill="${fill}"><title>${escapeXml(week.firstDay)} · ${week.total} contributions</title></rect>`
    );

    const m = monthShort(week.firstDay);
    if (m !== lastMonth && idx - lastMonthIdx >= 3) {
      monthLabelsSvg.push(
        `    <text x="${x}" y="210" class="axis">${escapeXml(m)}</text>`
      );
      lastMonth = m;
      lastMonthIdx = idx;
    }
  });

  // Right pane Satin horizontal language bars (x = 528..814)
  const langTrackX = 610;
  const langTrackW = 152;
  const langTrackH = 6;
  const langRowsSvg = [];

  stats.topLangs.forEach((lang, idx) => {
    const rowY = 152 + idx * 21;
    const fillW = Math.max(4, Math.round(lang.ratio * langTrackW));
    const op = t.langBarOpacity[idx] ?? 0.28;

    langRowsSvg.push(
      `    <text x="528" y="${rowY}" class="lang-name">${escapeXml(lang.name)}</text>`
    );
    langRowsSvg.push(
      `    <rect x="${langTrackX}" y="${rowY - 6.5}" width="${langTrackW}" height="${langTrackH}" rx="3" fill="${t.track}" />`
    );
    langRowsSvg.push(
      `    <rect x="${langTrackX}" y="${rowY - 6.5}" width="${fillW}" height="${langTrackH}" rx="3" fill="${t.dataAccent}" fill-opacity="${op}" />`
    );
    langRowsSvg.push(
      `    <text x="814" y="${rowY}" text-anchor="end" class="lang-pct">${lang.percent.toFixed(1)}%</text>`
    );
  });

  const contribFormatted = stats.totalContributions.toLocaleString('en-US');
  const starsFormatted = stats.totalStars.toLocaleString('en-US');
  const reposFormatted = stats.originalRepos.toLocaleString('en-US');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="GitHub activity for ${escapeXml(USERNAME)}: ${contribFormatted} contributions in the last 12 months">
  <defs>
    <linearGradient id="statsSurface-${mode}" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.surfaceTop}" />
      <stop offset="100%" stop-color="${t.surfaceBottom}" />
    </linearGradient>
    <clipPath id="statsClip-${mode}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" />
    </clipPath>
  </defs>

  <style>
    .section-title {
      font-family: ${FONT_SANS};
      font-size: 12.5px;
      font-weight: 550;
      fill: ${t.label2};
    }
    .meta {
      font-family: ${FONT_SANS};
      font-size: 11px;
      font-weight: 400;
      fill: ${t.label3};
    }
    .hero-num {
      font-family: ${FONT_SANS};
      font-size: 30px;
      font-weight: 650;
      letter-spacing: -0.028em;
      font-variant-numeric: tabular-nums;
      fill: ${t.ink};
    }
    .right-num {
      font-family: ${FONT_SANS};
      font-size: 24px;
      font-weight: 620;
      letter-spacing: -0.024em;
      font-variant-numeric: tabular-nums;
      fill: ${t.ink};
    }
    .stat-num {
      font-family: ${FONT_SANS};
      font-size: 15.5px;
      font-weight: 600;
      letter-spacing: -0.015em;
      font-variant-numeric: tabular-nums;
      fill: ${t.ink};
    }
    .stat-label {
      font-family: ${FONT_SANS};
      font-size: 11px;
      font-weight: 400;
      fill: ${t.label3};
    }
    .axis {
      font-family: ${FONT_MONO};
      font-size: 10px;
      fill: ${t.label3};
    }
    .lang-name {
      font-family: ${FONT_SANS};
      font-size: 12px;
      font-weight: 450;
      fill: ${t.label2};
    }
    .lang-pct {
      font-family: ${FONT_MONO};
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      fill: ${t.label3};
    }
  </style>

  <!-- Subtle satin container with quiet top sheen -->
  <g clip-path="url(#statsClip-${mode})">
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#statsSurface-${mode})" />
    <line x1="12" y1="1.5" x2="${width - 12}" y2="1.5" stroke="${t.topHighlight}" stroke-width="1" />
  </g>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" stroke="${t.border}" stroke-width="1" />

  <!-- Hairline divider between left & right panes -->
  <line x1="504" y1="22" x2="504" y2="222" stroke="${t.borderSubtle}" stroke-width="1" />

  <!-- LEFT PANE -->
  <text x="26" y="36" class="section-title">Contributions</text>
  <text x="478" y="36" text-anchor="end" class="meta">Last 12 months · Updated ${escapeXml(stats.updatedLabel)}</text>

  <text x="26" y="79" class="hero-num">${escapeXml(contribFormatted)}</text>

  <line x1="168" y1="53" x2="168" y2="83" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="188" y="67" class="stat-num">${stats.currentStreak}d</text>
  <text x="188" y="83" class="stat-label">Current streak</text>

  <text x="290" y="67" class="stat-num">${stats.bestStreak}d</text>
  <text x="290" y="83" class="stat-label">Best streak</text>

  <text x="388" y="67" class="stat-num">${stats.activeDays}</text>
  <text x="388" y="83" class="stat-label">Active days</text>

  <!-- Sunken instrument chart well -->
  <rect x="${wellX}" y="${wellY}" width="${wellW}" height="${wellH}" rx="8" fill="${t.sunken}" stroke="${t.borderSubtle}" stroke-width="1" />
  <text x="40" y="119" class="meta">Weekly cadence (24w)</text>
  <text x="466" y="119" text-anchor="end" class="meta">Last 4w: ${escapeXml(last4wTotal)} · Peak: ${maxWeekly}</text>

  <!-- Clean rounded scale grid lines -->
  <line x1="40" y1="${chartTopY}" x2="442" y2="${chartTopY}" stroke="${t.gridLine}" stroke-width="1" />
  <text x="466" y="${chartTopY + 3.5}" text-anchor="end" class="axis">${axisMax}</text>

  <line x1="40" y1="${chartMidY}" x2="442" y2="${chartMidY}" stroke="${t.gridLine}" stroke-width="1" />
  <text x="466" y="${chartMidY + 3.5}" text-anchor="end" class="axis">${axisMid}</text>

  <line x1="40" y1="${chartBottomY}" x2="442" y2="${chartBottomY}" stroke="${t.borderSubtle}" stroke-width="1" />
  <text x="466" y="${chartBottomY + 3.5}" text-anchor="end" class="axis">0</text>

  <!-- 24-week bars -->
  <g>
${barsSvg.join('\n')}
  </g>

  <!-- Month ticks -->
  <g>
${monthLabelsSvg.join('\n')}
  </g>

  <!-- RIGHT PANE -->
  <text x="528" y="36" class="section-title">Public repos</text>

  <!-- Balanced primary stat pair -->
  <text x="528" y="72" class="right-num">${escapeXml(starsFormatted)}</text>
  <text x="528" y="88" class="stat-label">Stars earned</text>

  <line x1="658" y1="53" x2="658" y2="88" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="678" y="72" class="right-num">${escapeXml(reposFormatted)}</text>
  <text x="678" y="88" class="stat-label">Original repos</text>

  <line x1="528" y1="104" x2="814" y2="104" stroke="${t.borderSubtle}" stroke-width="1" />

  <text x="528" y="124" class="section-title">Top languages</text>
  <text x="814" y="124" text-anchor="end" class="meta">By bytes</text>

  <!-- Satin single-hue horizontal language bars -->
  <g>
${langRowsSvg.join('\n')}
  </g>
</svg>
`;
}

async function main() {
  const token = resolveToken();
  const stats = await fetchProfileStats(token);

  for (const mode of ['dark', 'light']) {
    const outPath = resolve(ASSETS_DIR, `stats-${mode}.svg`);
    writeFileSync(outPath, renderStatsSvg(mode, stats), 'utf8');
    console.log(`Generated ${outPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
