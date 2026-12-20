import React, { useRef } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  getStandaloneAppUrl,
  LatestReleaseInfo,
  LAUNCHER_COLORS,
  LAUNCHER_ICON_SRC,
  LAUNCHER_VERSION,
  LauncherRowState,
  MANAGED_APPS,
  SelfUpdateState,
  SuiteAppId,
} from './types';
import { getWebsiteAccountUrl, LicenseMap, UserSession } from './auth';

interface PatronusLauncherProps {
  session: UserSession;
  licenses: LicenseMap;
  licenseError: string | null;
  rows: Record<SuiteAppId, LauncherRowState>;
  releases: Record<SuiteAppId, LatestReleaseInfo | null>;
  selfState: SelfUpdateState;
  working: boolean;
  isDesktopHost: boolean;
  onRefresh: () => void;
  onInstallOrUpdate: (appId: SuiteAppId) => void;
  onLaunch: (appId: SuiteAppId) => void;
  onUpdateSelf: () => void;
  onSignOut: () => void;
}

const DISPLAY_FONT = "'Plus Jakarta Sans', 'Source Sans 3', system-ui, -apple-system, sans-serif";
const BODY_FONT = "'Source Sans 3', system-ui, -apple-system, sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

export const PatronusLauncher: React.FC<PatronusLauncherProps> = ({
  session,
  licenses,
  licenseError,
  rows,
  releases,
  selfState,
  working,
  isDesktopHost,
  onRefresh,
  onInstallOrUpdate,
  onLaunch,
  onUpdateSelf,
  onSignOut,
}) => {
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const accountUrl = getWebsiteAccountUrl();
  const anyLoading = MANAGED_APPS.some((app) => rows[app.id]?.loading);
  const busy = working || anyLoading;

  const installedCount = MANAGED_APPS.filter((app) => {
    const v = rows[app.id]?.view;
    return Boolean(v && v.ok && v.value.installed !== null);
  }).length;
  const licensedCount = MANAGED_APPS.filter((app) => licenses[app.id]?.licensed).length;
  const updatesCount = MANAGED_APPS.filter((app) => {
    const v = rows[app.id]?.view;
    return Boolean(licenses[app.id]?.licensed && v && v.ok && v.value.action === 'update');
  }).length;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spotlightRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    spotlightRef.current.style.transform = `translate3d(${x - 280}px, ${y - 280}px, 0)`;
    spotlightRef.current.style.opacity = '1';
  };

  const handlePointerLeave = () => {
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative h-screen w-screen overflow-y-auto flex flex-col items-center justify-center px-5 py-8 sm:px-8 sm:py-10 select-none"
      style={{
        backgroundColor: '#090a0d',
        fontFamily: BODY_FONT,
        color: '#e8eaee',
      }}
    >
      {/* Animated Creative Studio Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Subtle drafting dot matrix with soft radial vignette */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255, 255, 255, 0.085) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage:
              'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
          }}
        />

        {/* Drifting suite color light fields (Design green, PDF crimson, Photo blue) */}
        <div
          className="patronus-orb-design absolute -top-[18%] -left-[8%] w-[56vw] max-w-[760px] aspect-square rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 195, 106, 0.55) 0%, rgba(79, 195, 106, 0.12) 45%, transparent 72%)',
            filter: 'blur(72px)',
          }}
        />
        <div
          className="patronus-orb-photo absolute -bottom-[22%] -right-[8%] w-[58vw] max-w-[780px] aspect-square rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(63, 145, 223, 0.52) 0%, rgba(63, 145, 223, 0.12) 46%, transparent 72%)',
            filter: 'blur(76px)',
          }}
        />
        <div
          className="patronus-orb-pdf absolute top-[22%] right-[12%] w-[40vw] max-w-[560px] aspect-square rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(224, 64, 68, 0.44) 0%, rgba(224, 64, 68, 0.1) 45%, transparent 72%)',
            filter: 'blur(82px)',
          }}
        />

        {/* Interactive soft studio pointer illumination */}
        <div
          ref={spotlightRef}
          className="absolute top-0 left-0 w-[560px] h-[560px] rounded-full transition-opacity duration-500"
          style={{
            opacity: 0,
            background:
              'radial-gradient(circle, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 38%, transparent 70%)',
            willChange: 'transform, opacity',
          }}
        />

        {/* Floating editorial drafting curves, crop marks, and geometric guides */}
        <svg
          className="patronus-float-slow absolute -top-10 -left-10 w-[540px] h-[540px] opacity-[0.09]"
          viewBox="0 0 540 540"
          fill="none"
        >
          <circle cx="220" cy="220" r="168" stroke="#4fc36a" strokeWidth="1" strokeDasharray="4 8" />
          <circle cx="220" cy="220" r="110" stroke="#ffffff" strokeWidth="0.75" />
          <path d="M52 220H388M220 52V388" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <path d="M120 330C180 210 265 180 390 120" stroke="#4fc36a" strokeWidth="1.2" />
          <rect x="116" y="326" width="8" height="8" fill="#4fc36a" />
          <rect x="386" y="116" width="8" height="8" fill="#4fc36a" />
          <circle cx="220" cy="220" r="3.5" fill="#ffffff" />
        </svg>

        <svg
          className="patronus-float-reverse absolute -bottom-16 -right-12 w-[560px] h-[560px] opacity-[0.09]"
          viewBox="0 0 560 560"
          fill="none"
        >
          <rect x="130" y="120" width="280" height="320" rx="4" stroke="#3f91df" strokeWidth="1" />
          <rect x="158" y="148" width="224" height="264" stroke="#ffffff" strokeWidth="0.6" strokeDasharray="3 6" />
          <path d="M110 120H124M130 100V114M416 120H430M410 100V114M110 440H124M130 446V460M416 440H430M410 446V460" stroke="#e04044" strokeWidth="1.1" />
          <path d="M158 310C220 260 280 340 382 220" stroke="#3f91df" strokeWidth="1.2" />
          <circle cx="270" cy="285" r="4" stroke="#e04044" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Main Studio Shell */}
      <main
        className="relative z-10 w-full max-w-[880px] rounded-[18px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(18, 20, 26, 0.84)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255, 255, 255, 0.09)',
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        }}
      >
        {/* Header Section */}
        <header
          className="px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{
            borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-[48px] h-[48px] rounded-[12px] flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                backgroundColor: '#1c1f26',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
              }}
            >
              <img
                src={LAUNCHER_ICON_SRC}
                alt="Patronus Launcher"
                referrerPolicy="no-referrer"
                className="w-[38px] h-[38px] object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1
                className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-tight text-balance"
                style={{ fontFamily: DISPLAY_FONT, color: '#f5f7fa' }}
              >
                Patronus Launcher
              </h1>
              <p className="mt-1 text-[14px] leading-snug" style={{ color: '#8e95a3' }}>
                Install, update, and launch the Patronus Creative Suite.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
            <button
              type="button"
              disabled={busy}
              onClick={onRefresh}
              className="h-[38px] px-4 rounded-[9px] text-[13px] font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              style={{
                backgroundColor: '#1d2028',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                color: '#e5e7ec',
                fontFamily: DISPLAY_FONT,
              }}
              onMouseEnter={(e) => {
                if (!busy) e.currentTarget.style.backgroundColor = '#252933';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#1d2028';
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${anyLoading ? 'animate-spin' : ''}`} />
              <span>{anyLoading ? 'Scanning…' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              disabled={working}
              onClick={onSignOut}
              title={`Sign out (${session.email})`}
              className="h-[38px] px-3.5 rounded-[9px] text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              style={{
                backgroundColor: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#a3aab8',
                fontFamily: DISPLAY_FONT,
              }}
              onMouseEnter={(e) => {
                if (!working) {
                  e.currentTarget.style.backgroundColor = '#1d2028';
                  e.currentTarget.style.color = '#f2f4f8';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = '#a3aab8';
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        {/* Quiet unboxed summary strip */}
        <div
          className="px-6 py-3 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.015)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            color: '#88909e',
          }}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-medium" style={{ color: '#c4cad4' }}>
              Suite Applications
            </span>
            <span aria-hidden="true" style={{ color: '#454b57' }}>
              ·
            </span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {anyLoading
                ? 'Scanning installed apps & latest releases…'
                : `${installedCount} of ${MANAGED_APPS.length} installed`}
            </span>
            <span aria-hidden="true" style={{ color: '#454b57' }}>
              ·
            </span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {licensedCount} of {MANAGED_APPS.length} licensed
            </span>
            {!anyLoading && updatesCount > 0 && (
              <>
                <span aria-hidden="true" style={{ color: '#454b57' }}>
                  ·
                </span>
                <span style={{ color: LAUNCHER_COLORS.attention, fontVariantNumeric: 'tabular-nums' }}>
                  {updatesCount} {updatesCount === 1 ? 'update available' : 'updates available'}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5 text-[12px]">
            <span className="truncate max-w-[220px]" style={{ color: '#a5adbc' }}>
              {session.email}
            </span>
            <span aria-hidden="true" style={{ color: '#454b57' }}>
              ·
            </span>
            <span
              style={{ fontFamily: MONO_FONT, fontVariantNumeric: 'tabular-nums', color: '#6e7685' }}
            >
              v{LAUNCHER_VERSION}
            </span>
          </div>
        </div>

        {/* License warning notice if verification failed */}
        {licenseError && (
          <div
            className="px-6 py-3.5 sm:px-8 flex items-center gap-2 text-[13px]"
            style={{
              backgroundColor: 'rgba(242, 100, 100, 0.07)',
              borderBottom: '1px solid rgba(242, 100, 100, 0.18)',
              color: LAUNCHER_COLORS.bad,
            }}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{licenseError}</span>
          </div>
        )}

        {/* Optional self-update notice */}
        {selfState.kind !== 'unknown' && (
          <div
            className="px-6 py-4 sm:px-8"
            style={{
              backgroundColor: 'rgba(245, 190, 70, 0.06)',
              borderBottom: '1px solid rgba(245, 190, 70, 0.16)',
            }}
          >
            {selfState.kind === 'available' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[13.5px]">
                  <ArrowUpCircle
                    className="w-4 h-4 shrink-0"
                    style={{ color: LAUNCHER_COLORS.attention }}
                  />
                  <span style={{ color: '#f3d48a' }}>
                    A new version of Patronus Launcher is available:{' '}
                    <span
                      className="font-medium"
                      style={{ fontFamily: MONO_FONT, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {selfState.version}
                    </span>
                    .
                  </span>
                </div>
                <button
                  type="button"
                  disabled={working}
                  onClick={onUpdateSelf}
                  className="h-[34px] px-4 rounded-[8px] text-[13px] font-semibold whitespace-nowrap shrink-0 transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:brightness-110"
                  style={{
                    backgroundColor: LAUNCHER_COLORS.attention,
                    color: '#15120a',
                    fontFamily: DISPLAY_FONT,
                  }}
                >
                  Update launcher
                </button>
              </div>
            )}

            {selfState.kind === 'working' && (
              <ModernProgressBar
                fraction={selfState.fraction}
                label={`Updating the launcher: ${selfState.label}`}
                accent={LAUNCHER_COLORS.attention}
              />
            )}

            {selfState.kind === 'failed' && (
              <div className="flex items-center gap-2 text-[13.5px]" style={{ color: LAUNCHER_COLORS.bad }}>
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>The launcher couldn&apos;t update itself: {selfState.message}</span>
              </div>
            )}

            {selfState.kind === 'restarting' && (
              <div className="flex items-center gap-2 text-[13.5px]" style={{ color: LAUNCHER_COLORS.good }}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Updated. Restarting…</span>
              </div>
            )}
          </div>
        )}

        {/* Applications List — single-elevation hairline-divided rows */}
        <div className="divide-y" style={{ borderColor: 'rgba(255, 255, 255, 0.06)' }}>
          {MANAGED_APPS.map((app) => {
            const row = rows[app.id];
            const view = row?.view && row.view.ok ? row.view.value : null;
            const appLicense = licenses[app.id];
            const isLicensed = Boolean(appLicense?.licensed);
            const primaryLabel =
              isLicensed && view?.action === 'install'
                ? 'Install'
                : isLicensed && view?.action === 'update'
                ? 'Update'
                : null;
            const isPrimaryOpen = Boolean(isLicensed && view?.canLaunch && !primaryLabel);

            return (
              <section
                key={app.id}
                className="group px-6 py-5 sm:px-8 sm:py-6 transition-colors duration-150"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.06)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.022)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
                  {/* Left: App Icon + Identity + Status */}
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {/* Crisp Icon Frame with subtle per-app ambient tint */}
                    <div
                      className="relative w-[54px] h-[54px] rounded-[13px] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.02]"
                      style={{
                        backgroundColor: '#1b1e25',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        boxShadow: `0 8px 24px -8px ${app.accent}44`,
                      }}
                    >
                      <img
                        src={app.iconSrc}
                        alt={app.name}
                        width={44}
                        height={44}
                        referrerPolicy="no-referrer"
                        className="w-[44px] h-[44px] rounded-[9px] object-contain"
                      />
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h2
                          className="text-[17px] font-semibold tracking-[-0.015em] leading-snug"
                          style={{ fontFamily: DISPLAY_FONT, color: '#f4f6fa' }}
                        >
                          {app.name}
                        </h2>
                        <span className="text-[13.5px]" style={{ color: '#8d94a3' }}>
                          {app.tagline}
                        </span>
                      </div>

                      {/* Clean unboxed version & status metadata */}
                      <div className="mt-2 text-[13px] leading-relaxed">
                        {row?.view === null && row.loading && (
                          <div className="flex items-center gap-2" style={{ color: '#8b93a1' }}>
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>Checking latest release…</span>
                          </div>
                        )}

                        {row?.view && !row.view.ok && (
                          <div
                            className="flex items-center gap-1.5"
                            style={{ color: LAUNCHER_COLORS.bad }}
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Couldn&apos;t check for updates: {row.view.error}</span>
                          </div>
                        )}

                        {view && (
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            {/* Semantic status with icon + label (no hue-only signaling) */}
                            {!isLicensed ? (
                              <span
                                className="inline-flex items-center gap-1.5 font-medium"
                                style={{ color: '#9aa2b0' }}
                              >
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>No active license</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1.5 font-medium"
                                style={{
                                  color:
                                    view.tone === 'good'
                                      ? LAUNCHER_COLORS.good
                                      : view.tone === 'attention'
                                      ? LAUNCHER_COLORS.attention
                                      : '#c5cbd6',
                                }}
                              >
                                {view.tone === 'good' && (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                {view.tone === 'attention' && view.action === 'update' && (
                                  <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                                )}
                                {view.tone === 'attention' && view.action === 'install' && (
                                  <Download className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>{view.summary}</span>
                              </span>
                            )}

                            <span aria-hidden="true" style={{ color: '#454b57' }}>
                              ·
                            </span>

                            <span
                              className="text-[12.5px]"
                              style={{
                                color: '#88909e',
                                fontFamily: MONO_FONT,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {view.installed ? `Installed ${view.installed}` : 'Not installed'}
                            </span>

                            <span aria-hidden="true" style={{ color: '#454b57' }}>
                              /
                            </span>

                            <span
                              className="text-[12.5px]"
                              style={{
                                color: '#88909e',
                                fontFamily: MONO_FONT,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {view.latest ? `Latest ${view.latest}` : 'No release yet'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Progress track during install / update */}
                      {row?.progress && (
                        <div className="mt-3 max-w-[440px]">
                          <ModernProgressBar
                            fraction={row.progress.fraction}
                            label={row.progress.label}
                            accent={app.accent}
                          />
                        </div>
                      )}

                      {/* Completion or error note */}
                      {row?.note && (
                        <div
                          className="mt-2 inline-flex items-center gap-1.5 text-[12.5px]"
                          style={{
                            color: row.note.isError ? LAUNCHER_COLORS.bad : LAUNCHER_COLORS.good,
                          }}
                        >
                          {row.note.isError ? (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{row.note.message}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Action Controls */}
                  <div className="flex items-center gap-2.5 shrink-0 sm:self-center pl-[70px] sm:pl-0">
                    {!isLicensed && (
                      accountUrl ? (
                        <a
                          href={accountUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-[38px] px-4 rounded-[9px] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                          style={{
                            backgroundColor: '#1f232c',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            color: '#d4dae4',
                            fontFamily: DISPLAY_FONT,
                          }}
                        >
                          <Lock className="w-3.5 h-3.5 opacity-75" />
                          <span>Get license</span>
                        </a>
                      ) : (
                        <span
                          className="h-[38px] px-4 rounded-[9px] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.03)',
                            border: '1px solid rgba(255, 255, 255, 0.07)',
                            color: '#88909e',
                            fontFamily: DISPLAY_FONT,
                          }}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>License required</span>
                        </span>
                      )
                    )}

                    {isLicensed && view?.canLaunch &&
                      (isDesktopHost ? (
                        <button
                          type="button"
                          disabled={working}
                          onClick={() => onLaunch(app.id)}
                          className="h-[38px] px-5 rounded-[9px] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                          style={
                            isPrimaryOpen
                              ? {
                                  backgroundColor: '#f2f4f8',
                                  color: '#0f1116',
                                  fontFamily: DISPLAY_FONT,
                                }
                              : {
                                  backgroundColor: '#1f232c',
                                  border: '1px solid rgba(255, 255, 255, 0.1)',
                                  color: '#e8ebf0',
                                  fontFamily: DISPLAY_FONT,
                                }
                          }
                          onMouseEnter={(e) => {
                            if (working) return;
                            e.currentTarget.style.backgroundColor = isPrimaryOpen
                              ? '#ffffff'
                              : '#292e3a';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = isPrimaryOpen
                              ? '#f2f4f8'
                              : '#1f232c';
                          }}
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
                        </button>
                      ) : (
                        <a
                          href={getStandaloneAppUrl(app, releases[app.id])}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-disabled={working}
                          onClick={(e) => {
                            if (working) {
                              e.preventDefault();
                              return;
                            }
                            onLaunch(app.id);
                          }}
                          className={`h-[38px] px-5 rounded-[9px] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
                            working ? 'opacity-45 pointer-events-none' : 'cursor-pointer'
                          }`}
                          style={
                            isPrimaryOpen
                              ? {
                                  backgroundColor: '#f2f4f8',
                                  color: '#0f1116',
                                  fontFamily: DISPLAY_FONT,
                                }
                              : {
                                  backgroundColor: '#1f232c',
                                  border: '1px solid rgba(255, 255, 255, 0.1)',
                                  color: '#e8ebf0',
                                  fontFamily: DISPLAY_FONT,
                                }
                          }
                          onMouseEnter={(e) => {
                            if (working) return;
                            e.currentTarget.style.backgroundColor = isPrimaryOpen
                              ? '#ffffff'
                              : '#292e3a';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = isPrimaryOpen
                              ? '#f2f4f8'
                              : '#1f232c';
                          }}
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
                        </a>
                      ))}

                    {primaryLabel && (
                      <button
                        type="button"
                        disabled={working}
                        onClick={() => onInstallOrUpdate(app.id)}
                        className="h-[38px] min-w-[108px] px-5 rounded-[9px] text-[13.5px] font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                        style={{
                          backgroundColor: app.accent,
                          boxShadow: `0 6px 18px -6px ${app.accent}88`,
                          fontFamily: DISPLAY_FONT,
                        }}
                      >
                        {primaryLabel === 'Install' ? (
                          <Download className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{primaryLabel}</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Quiet Footer */}
        <footer
          className="px-6 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-3 text-[12.5px]"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.015)',
            borderTop: '1px solid rgba(255, 255, 255, 0.07)',
            color: '#7c8493',
          }}
        >
          <span>Patronus Creative Suite</span>
          <span>Apps open in separate windows</span>
        </footer>
      </main>
    </div>
  );
};

const ModernProgressBar: React.FC<{
  fraction: number | null;
  label: string;
  accent: string;
}> = ({ fraction, label, accent }) => {
  const pct = fraction !== null ? Math.max(0, Math.min(100, Math.round(fraction * 100))) : null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[12.5px]">
        <span className="inline-flex items-center gap-1.5" style={{ color: '#cfd4de' }}>
          {pct === null && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: accent }} />}
          <span>{label}</span>
        </span>
        {pct !== null && (
          <span
            style={{
              fontFamily: MONO_FONT,
              fontVariantNumeric: 'tabular-nums',
              color: '#9aa2b0',
            }}
          >
            {pct}%
          </span>
        )}
      </div>
      <div
        className="h-[5px] w-full rounded-full overflow-hidden"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{
            width: pct !== null ? `${pct}%` : '45%',
            backgroundColor: accent,
            opacity: pct !== null ? 1 : 0.75,
          }}
        />
      </div>
    </div>
  );
};
