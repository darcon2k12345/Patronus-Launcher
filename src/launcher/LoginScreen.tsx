import React, { useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { LAUNCHER_COLORS, LAUNCHER_ICON_SRC, LAUNCHER_VERSION } from './types';
import {
  AuthAndLicenseResult,
  createFullLicenseMap,
  getWebsiteAccountUrl,
  isSupabaseConfigured,
  signInWithSupabase,
} from './auth';

interface LoginScreenProps {
  onAuthenticated: (result: AuthAndLicenseResult) => void;
}

const DISPLAY_FONT = "'Plus Jakarta Sans', 'Source Sans 3', system-ui, -apple-system, sans-serif";
const BODY_FONT = "'Source Sans 3', system-ui, -apple-system, sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthenticated }) => {
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();
  const accountUrl = getWebsiteAccountUrl();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await signInWithSupabase(email, password);
      setPassword('');
      onAuthenticated(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterPreview = () => {
    onAuthenticated({
      session: {
        userId: 'preview-local',
        email: 'Preview Mode',
        displayName: 'Preview Mode',
        accessToken: '',
        previewMode: true,
      },
      licenses: createFullLicenseMap('Preview'),
    });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative h-screen w-screen overflow-y-auto flex flex-col items-center justify-center px-5 py-8 sm:px-8 select-none"
      style={{
        backgroundColor: '#090a0d',
        fontFamily: BODY_FONT,
        color: '#e8eaee',
      }}
    >
      {/* Matching Animated Creative Studio Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.085) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
          }}
        />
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
      </div>

      {/* Sign-In Shell */}
      <main
        className="relative z-10 w-full max-w-[440px] rounded-[18px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(18, 20, 26, 0.86)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255, 255, 255, 0.09)',
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        }}
      >
        <div className="px-7 pt-7 pb-6">
          <div className="flex items-center gap-3.5">
            <div
              className="w-[46px] h-[46px] rounded-[12px] flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                backgroundColor: '#1c1f26',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
              }}
            >
              <img
                src={LAUNCHER_ICON_SRC}
                alt="Patronus Creative Suite"
                referrerPolicy="no-referrer"
                className="w-[36px] h-[36px] object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1
                className="text-[20px] font-semibold tracking-[-0.02em] leading-tight"
                style={{ fontFamily: DISPLAY_FONT, color: '#f5f7fa' }}
              >
                Patronus Creative Suite
              </h1>
              <p className="mt-0.5 text-[13px]" style={{ color: '#8e95a3' }}>
                Sign in to verify your licenses
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="patronus-login-email"
                className="block text-[12.5px] font-medium"
                style={{ color: '#c4cad4' }}
              >
                Email address
              </label>
              <input
                id="patronus-login-email"
                type="email"
                autoComplete="email"
                required
                disabled={!configured || submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-[40px] px-3.5 rounded-[9px] text-[14px] outline-none transition-colors disabled:opacity-45 select-text"
                style={{
                  backgroundColor: '#0f1116',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#f2f4f8',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="patronus-login-password"
                className="block text-[12.5px] font-medium"
                style={{ color: '#c4cad4' }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="patronus-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={!configured || submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-[40px] pl-3.5 pr-10 rounded-[9px] text-[14px] outline-none transition-colors disabled:opacity-45 select-text"
                  style={{
                    backgroundColor: '#0f1116',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#f2f4f8',
                  }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={!configured || submitting}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer disabled:opacity-40"
                  style={{ color: '#8e95a3' }}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[9px] px-3.5 py-2.5 text-[13px]"
                style={{
                  backgroundColor: 'rgba(242, 100, 100, 0.09)',
                  border: '1px solid rgba(242, 100, 100, 0.25)',
                  color: LAUNCHER_COLORS.bad,
                }}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!configured && (
              <div
                className="rounded-[9px] px-3.5 py-3 text-[12.5px] leading-relaxed space-y-1.5"
                style={{
                  backgroundColor: 'rgba(245, 190, 70, 0.07)',
                  border: '1px solid rgba(245, 190, 70, 0.2)',
                  color: '#e8d094',
                }}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: LAUNCHER_COLORS.attention }} />
                  <span>Connect your Supabase project to enable live sign-in</span>
                </div>
                <p style={{ color: '#aeb5c2' }}>
                  Add{' '}
                  <span style={{ fontFamily: MONO_FONT, color: '#e5e7ec' }}>VITE_SUPABASE_URL</span>{' '}
                  and{' '}
                  <span style={{ fontFamily: MONO_FONT, color: '#e5e7ec' }}>
                    VITE_SUPABASE_ANON_KEY
                  </span>{' '}
                  to your environment or release secrets.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={!configured || submitting}
              className="w-full h-[42px] px-4 rounded-[9px] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              style={{
                backgroundColor: '#f2f4f8',
                color: '#0f1116',
                fontFamily: DISPLAY_FONT,
              }}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {!configured && (
              <button
                type="button"
                onClick={handleEnterPreview}
                className="w-full h-[38px] px-4 rounded-[9px] text-[13px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                style={{
                  backgroundColor: '#1d2028',
                  border: '1px solid rgba(255, 255, 255, 0.09)',
                  color: '#d8dde6',
                  fontFamily: DISPLAY_FONT,
                }}
              >
                Continue in Preview Mode
              </button>
            )}
          </form>
        </div>

        <footer
          className="px-7 py-3.5 flex items-center justify-between gap-3 text-[12px]"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.015)',
            borderTop: '1px solid rgba(255, 255, 255, 0.07)',
            color: '#7c8493',
          }}
        >
          <span style={{ fontFamily: MONO_FONT, fontVariantNumeric: 'tabular-nums' }}>
            v{LAUNCHER_VERSION}
          </span>
          {accountUrl ? (
            <a
              href={accountUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
              style={{ color: '#aeb6c4' }}
            >
              Manage account &amp; licenses
            </a>
          ) : (
            <span>Patronus Creative Suite</span>
          )}
        </footer>
      </main>
    </div>
  );
};
