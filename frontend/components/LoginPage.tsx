import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  MessageCircle,
  MessageSquareText,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useTimeGreeting } from '../hooks/useTimeGreeting';
import { api, setStoredToken } from '../services/api';
import type {
  BrandConfig,
  PortalMode,
  PublicUser,
  RuntimeDomainConfig,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { GreetingBadge } from './GreetingBadge';
import { TermsModal } from './TermsModal';

interface LoginPageProps {
  brand: BrandConfig;
  portalMode: PortalMode;
  runtimeConfig: RuntimeDomainConfig | null;
  onAuthenticated: (user: PublicUser, portalMode: PortalMode) => void;
}

type AuthMode = 'signin' | 'register' | 'forgot';

const SERVICE_ICONS = {
  sms: MessageSquareText,
  whatsapp: MessageCircle,
  cloud: Code2,
};

const ENV_ALLOW_REG = import.meta.env.VITE_ALLOW_REGISTRATION !== 'false';
const ENV_MAIN_DOMAIN = import.meta.env.VITE_MAIN_DOMAIN || 'website.com';
const ENV_ADMIN_SUB = import.meta.env.VITE_ADMIN_SUBDOMAIN || 'www.admin';
const ENV_WWW_SUB = import.meta.env.VITE_WWW_SUBDOMAIN || 'www';

export function LoginPage({
  brand,
  portalMode,
  runtimeConfig,
  onAuthenticated,
}: LoginPageProps) {
  const { period, greeting, formattedDate, formattedTime } = useTimeGreeting();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isAdminPortal = portalMode === 'admin';
  const mainDomain = runtimeConfig?.mainDomain || ENV_MAIN_DOMAIN;
  const adminHost = runtimeConfig?.adminHost || `${ENV_ADMIN_SUB}.${mainDomain}`;
  const wwwHost = runtimeConfig?.wwwHost || `${ENV_WWW_SUB}.${mainDomain}`;
  const allowRegistration =
    ENV_ALLOW_REG &&
    (runtimeConfig ? runtimeConfig.allowPublicSignup : true) &&
    !isAdminPortal;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  const fillCredentials = (u: string, p: string, label: string) => {
    setMode('signin');
    setUsername(u);
    setPassword(p);
    setAgreedToTerms(true);
    setError(null);
    setNotice(`${label} credentials filled. Click Sign In to continue.`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        const res = await api.login({
          username,
          password,
          agreedToTerms,
        });
        setStoredToken(res.token);
        onAuthenticated(res.user, res.portalType ?? portalMode);
      } else if (mode === 'register') {
        const res = await api.register({
          username,
          fullName,
          email,
          password,
          agreedToTerms,
        });
        setStoredToken(res.token);
        onAuthenticated(res.user, 'www');
      } else {
        const res = await api.resetPassword({
          username,
          email,
          newPassword: password,
        });
        setNotice(res.message);
        setPassword('');
        setMode('signin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white lg:grid lg:grid-cols-12 dark:bg-slate-950">
      {/* Left Showcase Column */}
      <aside
        className={`relative flex flex-col justify-between overflow-hidden px-6 py-9 text-white sm:px-10 lg:col-span-5 lg:px-14 lg:py-12 ${
          isAdminPortal
            ? 'bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950'
            : 'bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700'
        }`}
      >
        <div
          className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BrandLogo
              companyName={brand.companyName}
              subtitle={isAdminPortal ? 'ADMIN PANEL' : brand.subtitle}
              variant="light"
            />
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/12 px-2.5 py-1 font-mono text-[11px] font-medium text-blue-100 ring-1 ring-white/20">
              {isAdminPortal ? (
                <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Globe className="h-3.5 w-3.5 text-blue-200" />
              )}
              <span>{isAdminPortal ? adminHost : wwwHost}</span>
            </span>
          </div>

          <h1 className="mt-9 max-w-sm font-display text-3xl font-extrabold tracking-tight leading-tight text-white sm:text-4xl text-balance">
            {isAdminPortal
              ? 'Super Admin Control & Audit Panel.'
              : brand.headline}
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-blue-100/90">
            {isAdminPortal
              ? 'Dedicated administration portal to manage accounts, portal login types, sub-user permissions, and live session audit logs.'
              : 'Enterprise Bulk SMS, RCS, WhatsApp Business API, and Cloud infrastructure unified in one live workspace.'}
          </p>

          <div className="mt-7 space-y-3">
            {(isAdminPortal
              ? [
                  { id: 'adm-1', label: 'User & Sub-User Permissions', icon: 'cloud' as const },
                  { id: 'adm-2', label: 'Login, Logout & Session Duration Logs', icon: 'sms' as const },
                  { id: 'adm-3', label: 'Global Branding & Notice Dataset', icon: 'whatsapp' as const },
                ]
              : brand.services
            ).map((service) => {
              const Icon = SERVICE_ICONS[service.icon] || MessageSquareText;
              return (
                <div
                  key={service.id}
                  className="flex items-center gap-3.5 rounded-xl bg-white/12 px-4 py-3 ring-1 ring-white/15 backdrop-blur-xs transition-colors hover:bg-white/18"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm sm:text-[15px] font-medium text-white">
                    {service.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-10 border-t border-white/20 pt-6">
          <div className="flex items-center gap-10">
            <div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {brand.clientsCount}
              </div>
              <div className="mt-1 text-xs font-semibold tracking-wider uppercase text-blue-100/90">
                Clients
              </div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {brand.projectsCount}
              </div>
              <div className="mt-1 text-xs font-semibold tracking-wider uppercase text-blue-100/90">
                Projects
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Column */}
      <main className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-7 lg:px-16 xl:px-24 dark:bg-slate-950">
        <div className="mx-auto w-full max-w-md">
          {/* Dynamic Time-Synced Greeting Header */}
          <div className="flex items-start gap-4">
            <GreetingBadge period={period} size="lg" />
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {mode === 'signin'
                  ? greeting
                  : mode === 'register'
                  ? 'Create Account'
                  : 'Reset Password'}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {mode === 'signin'
                  ? isAdminPortal
                    ? `Sign in to ${brand.companyName} Super Admin Panel`
                    : 'Sign in to your dashboard'
                  : mode === 'register'
                  ? 'Set up your workspace account'
                  : 'Verify your username and email to set a new password'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                <span>{formattedDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                  {formattedTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>Local time synced</span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4.5">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300"
                >
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter Full Name"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-username"
                className="block text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300"
              >
                Username or Email
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isAdminPortal ? 'Enter Super Admin username' : 'Enter Username'}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-900"
                />
              </div>
            </div>

            {(mode === 'register' || mode === 'forgot') && (
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300"
              >
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'forgot' ? 'Enter New Password' : 'Enter Password'
                  }
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-12 pl-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="flex items-center gap-2.5 pt-0.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={agreedToTerms}
                  onClick={() => setAgreedToTerms((prev) => !prev)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    agreedToTerms
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white text-transparent hover:border-blue-500 dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </button>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  I agree to{' '}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="font-medium text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Terms &amp; Conditions
                  </button>
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                isAdminPortal
                  ? 'bg-slate-900 hover:bg-slate-800 focus-visible:outline-slate-900 dark:bg-blue-600 dark:hover:bg-blue-700'
                  : 'bg-blue-600 hover:bg-blue-700 focus-visible:outline-blue-600'
              }`}
            >
              {loading ? (
                <span>Please wait...</span>
              ) : (
                <>
                  <ArrowRight className="h-4 w-4" />
                  <span>
                    {mode === 'signin'
                      ? isAdminPortal
                        ? 'Sign In to Admin Panel'
                        : 'Sign In'
                      : mode === 'register'
                      ? 'Create Account'
                      : 'Update Password'}
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-5 flex items-center justify-between text-sm">
            {mode === 'signin' ? (
              <>
                {allowRegistration ? (
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-medium text-slate-700 transition-colors hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                  >
                    Create Account
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    {isAdminPortal ? 'Super Admin Access Only' : 'Managed by Administrator'}
                  </span>
                )}
                {!isAdminPortal && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="font-medium text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    Forgot Password?
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-medium text-blue-600 transition-colors hover:text-blue-700 hover:underline dark:text-blue-400"
              >
                Back to Sign In
              </button>
            )}
          </div>

          {/* Portal-Specific Demo Helpers (completely isolated) */}
          {mode === 'signin' && (
            <div className="mt-7 space-y-2.5 border-t border-slate-100 pt-5 text-xs dark:border-slate-800">
              {isAdminPortal ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-slate-600 dark:text-slate-300">
                    Super Admin:{' '}
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      superadmin / admin1234
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      fillCredentials('superadmin', 'admin1234', 'Super Admin')
                    }
                    className="shrink-0 font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    Fill Login
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-slate-600 dark:text-slate-300">
                      Demo User:{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        demo / demo1234
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        fillCredentials('demo', 'demo1234', 'Demo User')
                      }
                      className="shrink-0 font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      Fill Login
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-slate-600 dark:text-slate-300">
                      Sub-User (Limited):{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        ops.riya / sub12345
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        fillCredentials('ops.riya', 'sub12345', 'Sub-User')
                      }
                      className="shrink-0 font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      Fill Login
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </main>

      <TermsModal
        companyName={brand.companyName}
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        onAccept={() => setAgreedToTerms(true)}
      />
    </div>
  );
}
