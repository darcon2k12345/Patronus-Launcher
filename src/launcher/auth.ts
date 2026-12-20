import { SuiteAppId } from './types';

export interface UserSession {
  userId: string;
  email: string;
  displayName: string | null;
  accessToken: string;
  previewMode: boolean;
}

export interface AppLicenseStatus {
  licensed: boolean;
  planLabel: string | null;
  expiresAt: string | null;
}

export type LicenseMap = Record<SuiteAppId, AppLicenseStatus>;

export interface AuthAndLicenseResult {
  session: UserSession;
  licenses: LicenseMap;
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
const LICENSE_TABLE =
  (import.meta.env.VITE_LICENSE_TABLE ?? 'patronus_licenses').trim() || 'patronus_licenses';
const LICENSE_API_URL = (import.meta.env.VITE_LICENSE_API_URL ?? '').trim();
const WEBSITE_ACCOUNT_URL = (import.meta.env.VITE_WEBSITE_ACCOUNT_URL ?? '').trim();

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && isSafeHttpsUrl(SUPABASE_URL));
}

export function getWebsiteAccountUrl(): string | null {
  return WEBSITE_ACCOUNT_URL && isSafeHttpsUrl(WEBSITE_ACCOUNT_URL) ? WEBSITE_ACCOUNT_URL : null;
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function sanitizeTableName(name: string): string {
  return /^[a-zA-Z0-9_]+$/.test(name) ? name : 'patronus_licenses';
}

export function createEmptyLicenseMap(): LicenseMap {
  return {
    design: { licensed: false, planLabel: null, expiresAt: null },
    pdf: { licensed: false, planLabel: null, expiresAt: null },
    photo: { licensed: false, planLabel: null, expiresAt: null },
  };
}

export function createFullLicenseMap(planLabel: string): LicenseMap {
  return {
    design: { licensed: true, planLabel, expiresAt: null },
    pdf: { licensed: true, planLabel, expiresAt: null },
    photo: { licensed: true, planLabel, expiresAt: null },
  };
}

function isRowActive(row: Record<string, unknown>): boolean {
  if (typeof row.active === 'boolean' && !row.active) return false;
  if (typeof row.is_active === 'boolean' && !row.is_active) return false;

  const status = typeof row.status === 'string' ? row.status.toLowerCase().trim() : null;
  if (status && !['active', 'trialing', 'valid', 'lifetime', 'paid', 'licensed'].includes(status)) {
    return false;
  }

  const expiresRaw =
    (typeof row.expires_at === 'string' && row.expires_at) ||
    (typeof row.current_period_end === 'string' && row.current_period_end) ||
    (typeof row.valid_until === 'string' && row.valid_until) ||
    null;

  if (expiresRaw) {
    const expMs = Date.parse(expiresRaw);
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return false;
    }
  }

  return true;
}

function extractAppsFromToken(token: string): SuiteAppId[] {
  const norm = token.toLowerCase().replace(/[\s_-]+/g, '');
  if (
    norm.includes('suite') ||
    norm === 'creativecloud' ||
    norm === 'enterprise' ||
    norm === 'team' ||
    norm === 'all' ||
    norm === 'allapps' ||
    norm === 'pro' ||
    norm === 'bundle' ||
    norm === 'patronusall' ||
    norm === 'creativesuite'
  ) {
    return ['design', 'pdf', 'photo'];
  }
  const matched: SuiteAppId[] = [];
  if (norm.includes('design')) matched.push('design');
  if (norm.includes('pdf') || norm.includes('print')) matched.push('pdf');
  if (norm.includes('photo')) matched.push('photo');
  return matched;
}

function formatPlanLabel(row: Record<string, unknown>): string {
  const productCode =
    typeof row.product_code === 'string' ? row.product_code.toLowerCase().trim() : '';
  if (productCode === 'enterprise') return 'Enterprise';
  if (productCode === 'creative_cloud' || productCode === 'all_apps' || productCode === 'suite') {
    return 'All Apps';
  }
  if (productCode === 'singular') return 'Single App';

  return (
    (typeof row.plan === 'string' && row.plan.trim()) ||
    (typeof row.tier === 'string' && row.tier.trim()) ||
    (typeof row.license_type === 'string' && row.license_type.trim()) ||
    'Licensed'
  );
}

/**
 * Normalizes Supabase (`patronus_licenses`) and custom website license payloads into per-app entitlements.
 * Supports:
 * - `patronus_licenses` rows: { product_code: 'creative_cloud' | 'enterprise' | 'singular', app_code: 'designcraft' | 'pdfcraft' | 'photocraft' | null, status: 'active' }
 * - Generic license rows: [{ product/app_id/app/plan/sku, status, expires_at }]
 * - Rows with `apps` or `entitlements` arrays, or boolean columns ({ design: true, pdf: true, photo: false })
 */
export function parseLicensesPayload(payload: unknown): LicenseMap {
  const map = createEmptyLicenseMap();

  const rows: Record<string, unknown>[] = Array.isArray(payload)
    ? payload.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    : payload && typeof payload === 'object'
    ? Array.isArray((payload as { licenses?: unknown }).licenses)
      ? ((payload as { licenses: unknown[] }).licenses.filter(
          (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object')
        ))
      : [payload as Record<string, unknown>]
    : [];

  for (const row of rows) {
    if (!isRowActive(row)) continue;

    const planLabel = formatPlanLabel(row);
    const expiresAt =
      (typeof row.expires_at === 'string' && row.expires_at) ||
      (typeof row.current_period_end === 'string' && row.current_period_end) ||
      null;

    const grant = (appId: SuiteAppId) => {
      map[appId] = { licensed: true, planLabel, expiresAt };
    };

    // Direct boolean flags (e.g. { design: true, pdf: true, photo: false })
    if (row.design === true || row.patronusdesign === true) grant('design');
    if (row.pdf === true || row.patronuspdf === true) grant('pdf');
    if (row.photo === true || row.patronusphoto === true) grant('photo');

    // Array columns (e.g. apps: ['design', 'photo'] or entitlements: ['suite'])
    for (const arrKey of ['apps', 'entitlements', 'products']) {
      const list = row[arrKey];
      if (Array.isArray(list)) {
        for (const item of list) {
          if (typeof item === 'string') {
            extractAppsFromToken(item).forEach(grant);
          }
        }
      }
    }

    // String columns including patronus_licenses (`product_code`, `app_code`)
    for (const strKey of [
      'product_code',
      'app_code',
      'product',
      'product_name',
      'app_id',
      'app',
      'sku',
      'product_id',
      'plan',
      'tier',
    ]) {
      const val = row[strKey];
      if (typeof val === 'string' && val.trim()) {
        extractAppsFromToken(val).forEach(grant);
      }
    }
  }

  return map;
}

/** Authenticates with Supabase Auth using email & password, returning an in-memory session. */
export async function signInWithSupabase(
  email: string,
  password: string
): Promise<AuthAndLicenseResult> {
  if (!isSupabaseConfigured()) {
    throw new Error('Account service is not configured yet.');
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Enter both your email address and password.');
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ email: trimmedEmail, password }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
    msg?: string;
    message?: string;
    user?: {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string };
    };
  };

  if (!res.ok || !body.access_token || !body.user?.id) {
    const detail =
      body.error_description || body.msg || body.message || 'Invalid email or password.';
    throw new Error(detail);
  }

  const session: UserSession = {
    userId: body.user.id,
    email: body.user.email || trimmedEmail,
    displayName:
      body.user.user_metadata?.full_name || body.user.user_metadata?.name || null,
    accessToken: body.access_token,
    previewMode: false,
  };

  const licenses = await fetchUserLicenses(session);
  return { session, licenses };
}

/** Fetches active product licenses for the authenticated session from website API or Supabase table. */
export async function fetchUserLicenses(session: UserSession): Promise<LicenseMap> {
  if (session.previewMode) {
    return createFullLicenseMap('Preview Access');
  }

  // Option A: Custom website license endpoint (if VITE_LICENSE_API_URL is configured)
  if (LICENSE_API_URL && isSafeHttpsUrl(LICENSE_API_URL)) {
    const res = await fetch(LICENSE_API_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${session.accessToken}`,
      },
    });
    if (!res.ok) {
      throw new Error(`Could not verify your licenses (HTTP ${res.status}).`);
    }
    const data: unknown = await res.json();
    return parseLicensesPayload(data);
  }

  // Option B: Supabase PostgREST table protected by Row Level Security (auth.uid() = user_id)
  if (!isSupabaseConfigured()) {
    return createEmptyLicenseMap();
  }

  const table = sanitizeTableName(LICENSE_TABLE);
  const url = `${SUPABASE_URL}/rest/v1/${table}?select=*&user_id=eq.${encodeURIComponent(
    session.userId
  )}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session.accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Could not load your licenses from Supabase (HTTP ${res.status}).`);
  }

  const data: unknown = await res.json();
  return parseLicensesPayload(data);
}

/** Signs out of Supabase Auth and revokes the access token server-side. */
export async function signOutFromSupabase(session: UserSession | null): Promise<void> {
  if (!session || session.previewMode || !isSupabaseConfigured()) return;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.accessToken}`,
      },
    });
  } catch {
    // clear local session regardless of network errors
  }
}
