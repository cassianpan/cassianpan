// Official Satin neutral surface hierarchy + calm single-hue data accent
export const THEMES = {
  dark: {
    surfaceTop: '#17181c',
    surfaceBottom: '#131418',
    sunken: '#0f1014',
    raised: '#1d1e24',
    topHighlight: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(255, 255, 255, 0.10)',
    borderSubtle: 'rgba(255, 255, 255, 0.06)',
    avatarRing: 'rgba(255, 255, 255, 0.16)',
    track: 'rgba(255, 255, 255, 0.07)',
    gridLine: 'rgba(255, 255, 255, 0.05)',
    ink: '#f5f5f7',
    label2: '#b4b4ba',
    label3: '#7e7e86',
    pillBg: 'rgba(255, 255, 255, 0.06)',
    pillBorder: 'rgba(255, 255, 255, 0.09)',
    dataAccent: '#5c8ef0',
    barLevels: [
      'rgba(255, 255, 255, 0.08)',
      'rgba(92, 142, 240, 0.36)',
      'rgba(92, 142, 240, 0.58)',
      'rgba(92, 142, 240, 0.80)',
      '#5c8ef0',
    ],
    langBarOpacity: [1, 0.72, 0.46, 0.28],
  },
  light: {
    surfaceTop: '#ffffff',
    surfaceBottom: '#f8f9fb',
    sunken: '#f2f3f6',
    raised: '#ffffff',
    topHighlight: 'rgba(255, 255, 255, 0.95)',
    border: 'rgba(15, 23, 42, 0.10)',
    borderSubtle: 'rgba(15, 23, 42, 0.065)',
    avatarRing: 'rgba(15, 23, 42, 0.10)',
    track: 'rgba(15, 23, 42, 0.065)',
    gridLine: 'rgba(15, 23, 42, 0.055)',
    ink: '#18181b',
    label2: '#46464d',
    label3: '#767680',
    pillBg: '#f0f1f4',
    pillBorder: 'rgba(15, 23, 42, 0.07)',
    dataAccent: '#3668d4',
    barLevels: [
      'rgba(15, 23, 42, 0.075)',
      'rgba(54, 104, 212, 0.28)',
      'rgba(54, 104, 212, 0.52)',
      'rgba(54, 104, 212, 0.76)',
      '#3668d4',
    ],
    langBarOpacity: [1, 0.72, 0.46, 0.28],
  },
};

export const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Helvetica, Arial, sans-serif";

export const FONT_MONO =
  "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

export function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
