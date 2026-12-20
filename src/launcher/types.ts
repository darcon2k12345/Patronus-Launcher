import launcherIconSrc from '../assets/launcher-icons/launcher-256.png';
import designIconSrc from '../assets/launcher-icons/design-96.png';
import pdfIconSrc from '../assets/launcher-icons/pdf-96.png';
import photoIconSrc from '../assets/launcher-icons/photo-96.png';

export type SuiteAppId = 'design' | 'pdf' | 'photo';

export type ActiveWorkspace = 'launcher' | SuiteAppId;

export type Tone = 'good' | 'attention' | 'neutral';

export type Action = 'nothing' | 'install' | 'update';

export interface ManagedApp {
  id: SuiteAppId;
  /** Rust crate app id from patronus_release::APPS */
  releaseId: string;
  name: string;
  tagline: string;
  repo: string;
  /** Exact ACCENTS colour from apps/patronus-launcher/src/gui.rs (v0.21.4) */
  accent: string;
  /** Exact 96x96 icon extracted from apps/patronus-launcher/assets/*.rgba (v0.21.4) */
  iconSrc: string;
}

export interface ReleaseAssetInfo {
  name: string;
  browserDownloadUrl: string;
  size: number;
}

export interface LatestReleaseInfo {
  version: string;
  tagName: string;
  htmlUrl: string;
  assets: ReleaseAssetInfo[];
}

export interface LauncherView {
  installed: string | null;
  latest: string | null;
  summary: string;
  tone: Tone;
  action: Action;
  canLaunch: boolean;
}

export interface LauncherRowState {
  loading: boolean;
  view: { ok: true; value: LauncherView } | { ok: false; error: string } | null;
  progress: { label: string; fraction: number | null } | null;
  note: { message: string; isError: boolean } | null;
}

export type SelfUpdateState =
  | { kind: 'unknown' }
  | { kind: 'available'; version: string; downloadUrl: string }
  | { kind: 'working'; label: string; fraction: number | null }
  | { kind: 'failed'; message: string }
  | { kind: 'restarting' };

export const LAUNCHER_VERSION = '0.21.6';
export const LAUNCHER_ICON_SRC = launcherIconSrc;
export const DESIGN_ICON_SRC = designIconSrc;
export const WINDOWS_EXE_NAME = 'patronus-launcher-0.21.4-windows-x64.exe';
export const WINDOWS_EXE_URL =
  'https://github.com/darcon2k12345/designcraft/releases/download/v0.21.4/patronus-launcher-0.21.4-windows-x64.exe';
export const RELEASE_TAG_URL =
  'https://github.com/darcon2k12345/designcraft/releases/tag/v0.21.4';

/** Exact colour constants from apps/patronus-launcher/src/gui.rs (v0.21.4) */
export const LAUNCHER_COLORS = {
  good: '#6ecd82', // rgb(110, 205, 130)
  attention: '#f5be46', // rgb(245, 190, 70)
  bad: '#f26464', // rgb(242, 100, 100)
} as const;

/** Exact display order, repos, taglines, and accent colours from v0.21.4 patronus_release::APPS */
export const MANAGED_APPS: ManagedApp[] = [
  {
    id: 'design',
    releaseId: 'patronusdesign',
    name: 'Patronus Design',
    tagline: 'Page layout and publishing',
    repo: 'darcon2k12345/designcraft',
    accent: '#4fc36a',
    iconSrc: designIconSrc,
  },
  {
    id: 'pdf',
    releaseId: 'patronuspdf',
    name: 'Patronus PDF',
    tagline: 'Reading, organizing and protecting PDFs',
    repo: 'darcon2k12345/pdfcraft',
    accent: '#e04044',
    iconSrc: pdfIconSrc,
  },
  {
    id: 'photo',
    releaseId: 'patronusphoto',
    name: 'Patronus Photo',
    tagline: 'Image editing',
    repo: 'darcon2k12345/photocraft',
    accent: '#3f91df',
    iconSrc: photoIconSrc,
  },
];

export interface PatronusDesktopBridge {
  detectInstalled: () => Promise<InstalledVersionsMap>;
  installApp: (payload: {
    appId: SuiteAppId;
    url: string;
    fileName: string;
    version: string;
  }) => Promise<{ ok: boolean; version: string; exePath: string | null }>;
  launchApp: (appId: SuiteAppId) => Promise<{ ok: boolean; exePath?: string; error?: string }>;
  onInstallProgress: (
    callback: (data: { appId: SuiteAppId; label: string; fraction: number | null }) => void
  ) => () => void;
}

declare global {
  interface Window {
    patronusDesktop?: PatronusDesktopBridge;
  }
}

function isSuiteAppId(value: string | null): value is SuiteAppId {
  return value === 'design' || value === 'pdf' || value === 'photo';
}

/** Reads `#app=design|pdf|photo` or `?app=design|pdf|photo` from the current URL. */
export function readWorkspaceFromLocation(): ActiveWorkspace {
  if (typeof window === 'undefined') return 'launcher';
  const hashMatch = window.location.hash.match(/^#app=(design|pdf|photo)$/i);
  if (hashMatch && isSuiteAppId(hashMatch[1].toLowerCase())) {
    return hashMatch[1].toLowerCase() as SuiteAppId;
  }
  const queryApp = new URLSearchParams(window.location.search).get('app')?.toLowerCase() ?? null;
  if (isSuiteAppId(queryApp)) {
    return queryApp;
  }
  return 'launcher';
}

/**
 * Selects the real Windows application package from a repo's GitHub release assets,
 * ignoring launcher binaries, debug symbols, and checksum files.
 */
export function pickWindowsReleaseAsset(
  app: ManagedApp,
  release: LatestReleaseInfo | null,
  preferPortable = false
): ReleaseAssetInfo | null {
  if (!release || release.assets.length === 0) return null;
  const candidates = release.assets.filter((asset) => {
    const lower = asset.name.toLowerCase();
    if (lower.startsWith('patronus-launcher')) return false;
    if (lower.includes('symbols') || lower.includes('sha256')) return false;
    return lower.includes('windows');
  });

  const portable = candidates.find((a) => a.name.toLowerCase().endsWith('-portable.zip'));
  const msi = candidates.find((a) => a.name.toLowerCase().endsWith('.msi'));
  const exe = candidates.find((a) => a.name.toLowerCase().endsWith('.exe'));

  if (preferPortable) {
    return portable ?? exe ?? msi ?? null;
  }
  return msi ?? exe ?? portable ?? null;
}

/**
 * Builds the URL used by the Open button in browser mode:
 * - Patronus PDF / Patronus Photo -> direct download of the latest Windows executable installer from their GitHub repo
 * - Patronus Design -> standalone browser workspace window (#app=design)
 */
export function getStandaloneAppUrl(
  app: ManagedApp,
  release: LatestReleaseInfo | null
): string {
  if (app.id === 'pdf' || app.id === 'photo') {
    const asset = pickWindowsReleaseAsset(app, release, false);
    if (asset?.browserDownloadUrl) return asset.browserDownloadUrl;
    return `https://github.com/${app.repo}/releases/latest`;
  }
  if (typeof window === 'undefined') return `#app=${app.id}`;
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('app');
    url.hash = `app=${app.id}`;
    return url.toString();
  } catch {
    return `#app=${app.id}`;
  }
}

export type InstalledVersionsMap = Record<SuiteAppId, string | null>;

export const DEFAULT_INSTALLED_VERSIONS: InstalledVersionsMap = {
  design: '0.21.4',
  pdf: null,
  photo: '0.23.2',
};

/** Parse numeric semver segments ("0.21.4" -> [0, 21, 4]). */
function parseSemver(v: string): number[] {
  const clean = v.trim().replace(/^v/i, '').split('-')[0];
  return clean.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) ? n : 0;
  });
}

/** Returns > 0 if a > b, < 0 if a < b, 0 if equal. */
export function compareVersions(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Mirrors Launcher::view() in apps/patronus-launcher/src/core.rs (v0.21.4). */
export function computeLauncherView(
  app: ManagedApp,
  installed: string | null,
  release: LatestReleaseInfo | null
): LauncherView {
  const canLaunch = installed !== null;
  if (!release) {
    return {
      installed,
      latest: null,
      summary: 'No release has been published yet.',
      tone: 'neutral',
      action: 'nothing',
      canLaunch,
    };
  }

  const latest = release.version;
  if (installed === null) {
    return {
      installed: null,
      latest,
      summary: `Version ${latest} is ready to install.`,
      tone: 'attention',
      action: 'install',
      canLaunch: false,
    };
  }

  if (installed === 'installed') {
    return {
      installed: 'detected',
      latest,
      summary: `Detected on this device · version ${latest} available.`,
      tone: 'attention',
      action: 'update',
      canLaunch: true,
    };
  }

  if (compareVersions(installed, latest) >= 0) {
    return {
      installed,
      latest,
      summary: 'Up to date.',
      tone: 'good',
      action: 'nothing',
      canLaunch: true,
    };
  }

  return {
    installed,
    latest,
    summary: `Update available: ${installed} to ${latest}.`,
    tone: 'attention',
    action: 'update',
    canLaunch: true,
  };
}

interface CachedRelease {
  fetchedAt: number;
  release: LatestReleaseInfo | null;
}

const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Fetches the live latest GitHub release for `owner/repo`.
 * Uses a 5-minute sessionStorage cache unless `forceRefresh` is true, so reloads
 * don't exhaust GitHub's unauthenticated 60 req/hr API limit.
 */
export async function fetchLatestGitHubRelease(
  repo: string,
  forceRefresh = false
): Promise<LatestReleaseInfo | null> {
  const cacheKey = `patronus.gh.latest.${repo}`;
  if (!forceRefresh) {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const cached = JSON.parse(raw) as CachedRelease;
        if (Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
          return cached.release;
        }
      }
    } catch {
      // ignore cache errors
    }
  }

  const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (response.status === 404) {
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ fetchedAt: Date.now(), release: null }));
    } catch {
      // ignore
    }
    return null;
  }

  if (!response.ok) {
    const reason =
      response.status === 403
        ? 'update service rate limit reached (HTTP 403)'
        : `HTTP ${response.status}`;
    throw new Error(`couldn't check for the latest release (${reason})`);
  }

  const data = (await response.json()) as {
    tag_name?: string;
    html_url?: string;
    assets?: Array<{
      name?: string;
      browser_download_url?: string;
      size?: number;
    }>;
  };

  const tagName = data.tag_name ?? '';
  const version = tagName.replace(/^v/i, '');
  const release: LatestReleaseInfo = {
    version,
    tagName,
    htmlUrl: data.html_url ?? `https://github.com/${repo}/releases`,
    assets: (data.assets ?? []).map((a) => ({
      name: a.name ?? '',
      browserDownloadUrl: a.browser_download_url ?? '',
      size: a.size ?? 0,
    })),
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ fetchedAt: Date.now(), release }));
  } catch {
    // ignore
  }

  return release;
}
