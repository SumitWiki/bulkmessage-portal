import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { DashboardLayout } from './components/DashboardLayout';
import { AdminDashboardPage } from './pages/AdminDashboard';
import { AdminDatasetPage } from './pages/AdminDataset';
import { AdminSessionsPage } from './pages/AdminSessions';
import { AdminUsersPage } from './pages/AdminUsers';
import { BrandSettingsPage } from './pages/BrandSettings';
import { BulkUploadPage } from './pages/BulkUpload';
import { ChangePasswordPage } from './pages/ChangePassword';
import { ClickerPage } from './pages/Clicker';
import { CloudProjectsPage } from './pages/CloudProjects';
import { ComposeSmsPage } from './pages/ComposeSms';
import { CustomerProfilePage } from './pages/CustomerProfile';
import { CustomizedSmsPage } from './pages/CustomizedSms';
import { DashboardPage } from './pages/Dashboard';
import { HttpApiPage } from './pages/HttpApi';
import { JsonApiPage } from './pages/JsonApi';
import { LoginRoutePage } from './pages/Login';
import { ManageBlacklistPage } from './pages/ManageBlacklist';
import { ManageEntityPage } from './pages/ManageEntity';
import { ManageGroupsPage } from './pages/ManageGroups';
import { ManageSenderPage } from './pages/ManageSender';
import { ManageTemplatePage } from './pages/ManageTemplate';
import { RcsPage } from './pages/Rcs';
import { ReportsPage } from './pages/Reports';
import { TwoFactorAuthPage } from './pages/TwoFactorAuth';
import { WhatsAppBusinessPage } from './pages/WhatsAppBusiness';
import { WordPressPluginPage } from './pages/WordPressPlugin';
import {
  detectPortalMode,
  hasPermission,
  navigateToRoute,
  resolveRouteFromPathname,
} from './routes';
import { api, getStoredToken, setStoredToken } from './services/api';
import type {
  BrandConfig,
  PageRouteKey,
  PermissionKey,
  PortalMode,
  PublicUser,
  RuntimeDomainConfig,
} from './types';

const DEFAULT_BRAND: BrandConfig = {
  companyName: import.meta.env.VITE_APP_NAME || 'PulseBridge',
  subtitle: import.meta.env.VITE_APP_SUBTITLE || 'CLOUD SOLUTIONS',
  headline: import.meta.env.VITE_APP_HEADLINE || 'Empowering Communication.',
  services: [
    { id: 'srv-sms', label: 'Bulk SMS & RCS', icon: 'sms' },
    { id: 'srv-wa', label: 'WhatsApp Business', icon: 'whatsapp' },
    { id: 'srv-cloud', label: 'Web & Cloud Solutions', icon: 'cloud' },
  ],
  clientsCount: '2000+',
  projectsCount: '5000+',
};

const ROUTE_PERMISSION_MAP: Partial<Record<PageRouteKey, PermissionKey>> = {
  Dashboard: 'dashboard',
  ComposeSms: 'compose_sms',
  BulkUpload: 'compose_sms',
  CustomizedSms: 'compose_sms',
  Clicker: 'clicker',
  Rcs: 'rcs',
  Reports: 'reports',
  ManageGroups: 'manage_groups',
  ManageBlacklist: 'manage_groups',
  ManageEntity: 'manage_dlt',
  ManageSender: 'manage_dlt',
  ManageTemplate: 'manage_dlt',
  HttpApi: 'developer_api',
  TwoFactorAuth: 'developer_api',
  JsonApi: 'developer_api',
  WordPressPlugin: 'developer_api',
  WhatsAppBusiness: 'whatsapp',
  CloudProjects: 'cloud_projects',
  BrandSettings: 'brand_settings',
};

const HEARTBEAT_SECONDS = Math.max(
  15,
  Number(import.meta.env.VITE_SESSION_HEARTBEAT_SECONDS) || 30
);

export default function App() {
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeDomainConfig | null>(null);
  const [portalMode, setPortalMode] = useState<PortalMode>(() => detectPortalMode());
  const [user, setUser] = useState<PublicUser | null>(null);
  const [smsCredits, setSmsCredits] = useState<number>(1574779);
  const [booting, setBooting] = useState(true);
  const [activeRoute, setActiveRoute] = useState<PageRouteKey>(() =>
    resolveRouteFromPathname(window.location.pathname, detectPortalMode())
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('pulsebridge_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return import.meta.env.VITE_DEFAULT_THEME === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('pulsebridge_theme', theme);
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setActiveRoute(resolveRouteFromPathname(window.location.pathname, portalMode));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [portalMode]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      let resolvedPortal: PortalMode = detectPortalMode();

      try {
        const cfg = await api.getRuntimeConfig();
        if (active) {
          setRuntimeConfig(cfg);
          setBrand(cfg.brandConfig);
          resolvedPortal = cfg.detectedPortal === 'admin' ? 'admin' : resolvedPortal;
          setPortalMode(resolvedPortal);
          setActiveRoute(
            resolveRouteFromPathname(window.location.pathname, resolvedPortal)
          );
        }
      } catch {
        try {
          const brandRes = await api.getBrand();
          if (active) setBrand(brandRes);
        } catch {
          // keep fallback brand
        }
      }

      if (getStoredToken()) {
        try {
          const me = await api.getMe();
          if (active) {
            setUser(me.user);
            setSmsCredits(me.user.smsCredits ?? 1574779);
            const currentPath = window.location.pathname;
            if (currentPath === '/' || currentPath.toLowerCase() === '/login') {
              const target: PageRouteKey =
                resolvedPortal === 'admin' ? 'AdminDashboard' : 'Dashboard';
              navigateToRoute(target, resolvedPortal);
              setActiveRoute(target);
            }
          }
        } catch {
          setStoredToken(null);
        }
      }

      if (active) setBooting(false);
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Live session heartbeat for accurate active session duration tracking
  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => {
      api.heartbeat().catch(() => {
        api.getMe().catch(() => {
          setStoredToken(null);
          setUser(null);
        });
      });
    }, HEARTBEAT_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [user]);

  const handleSelectRoute = useCallback(
    (route: PageRouteKey) => {
      navigateToRoute(route, portalMode);
      setActiveRoute(route);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [portalMode]
  );

  const refreshCredits = useCallback(async () => {
    try {
      const me = await api.getMe();
      setSmsCredits(me.user.smsCredits);
    } catch {
      // ignore background refresh error
    }
  }, []);

  const handleAuthenticated = (authedUser: PublicUser, authedPortal: PortalMode) => {
    setUser(authedUser);
    setSmsCredits(authedUser.smsCredits ?? 1574779);
    const activePortal = authedPortal ?? portalMode;
    const currentPath = window.location.pathname;
    if (currentPath === '/' || currentPath.toLowerCase() === '/login') {
      const initialRoute: PageRouteKey =
        activePortal === 'admin' ? 'AdminDashboard' : 'Dashboard';
      navigateToRoute(initialRoute, activePortal);
      setActiveRoute(initialRoute);
    } else {
      const target = resolveRouteFromPathname(currentPath, activePortal);
      navigateToRoute(target, activePortal);
      setActiveRoute(target);
    }
  };

  const handleSignOut = async () => {
    try {
      await api.logout();
    } catch {
      // proceed clearing client session even if already expired
    }
    setStoredToken(null);
    setUser(null);
    window.history.pushState({}, '', '/');
    setActiveRoute(portalMode === 'admin' ? 'AdminDashboard' : 'Dashboard');
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginRoutePage
        brand={brand}
        portalMode={portalMode}
        runtimeConfig={runtimeConfig}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (portalMode === 'admin') {
    const isSuperAdmin = user.role === 'SuperAdmin';
    return (
      <DashboardLayout
        brand={brand}
        user={user}
        smsCredits={smsCredits}
        activeRoute={activeRoute}
        portalMode="admin"
        runtimeConfig={runtimeConfig}
        onSelectRoute={handleSelectRoute}
        onSignOut={() => void handleSignOut()}
        theme={theme}
        onThemeChange={setTheme}
      >
        {!isSuperAdmin ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-2xs dark:border-red-900/60 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
              Super Admin Access Required
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              This Admin Panel is restricted to Super Admin accounts.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-5 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <>
            {activeRoute === 'AdminDashboard' && (
              <AdminDashboardPage onNavigate={handleSelectRoute} />
            )}
            {activeRoute === 'AdminUsers' && <AdminUsersPage currentUser={user} />}
            {activeRoute === 'AdminSessions' && <AdminSessionsPage />}
            {activeRoute === 'AdminDataset' && (
              <AdminDatasetPage onBrandUpdated={setBrand} />
            )}
            {activeRoute === 'ChangePassword' && (
              <ChangePasswordPage
                user={user}
                onUserUpdated={setUser}
                onNavigate={handleSelectRoute}
              />
            )}
          </>
        )}
      </DashboardLayout>
    );
  }

  const requiredPerm = ROUTE_PERMISSION_MAP[activeRoute];
  const lacksModulePermission =
    requiredPerm !== undefined && !hasPermission(user, requiredPerm);

  return (
    <DashboardLayout
      brand={brand}
      user={user}
      smsCredits={smsCredits}
      activeRoute={activeRoute}
      portalMode="www"
      runtimeConfig={runtimeConfig}
      onSelectRoute={handleSelectRoute}
      onSignOut={() => void handleSignOut()}
      theme={theme}
      onThemeChange={setTheme}
    >
      {lacksModulePermission ? (
        <div className="rounded-xl border border-amber-200 bg-white p-8 text-center shadow-2xs dark:border-amber-900/60 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Module Access Restricted
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Your account does not currently have permission to access this module. Contact your Administrator to enable it.
          </p>
          <button
            type="button"
            onClick={() => handleSelectRoute('Dashboard')}
            className="mt-5 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Return to Dashboard
          </button>
        </div>
      ) : (
        <>
          {activeRoute === 'Dashboard' && (
            <DashboardPage
              user={user}
              onNavigate={handleSelectRoute}
              onCreditsSync={setSmsCredits}
            />
          )}
          {activeRoute === 'ComposeSms' && (
            <ComposeSmsPage
              onCreditsRefresh={refreshCredits}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'BulkUpload' && (
            <BulkUploadPage
              onCreditsRefresh={refreshCredits}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'CustomizedSms' && (
            <CustomizedSmsPage
              onCreditsRefresh={refreshCredits}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'Rcs' && (
            <RcsPage onCreditsRefresh={refreshCredits} onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'Clicker' && <ClickerPage onNavigate={handleSelectRoute} />}
          {activeRoute === 'Reports' && <ReportsPage onNavigate={handleSelectRoute} />}
          {activeRoute === 'ManageGroups' && (
            <ManageGroupsPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'ManageBlacklist' && (
            <ManageBlacklistPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'ManageEntity' && (
            <ManageEntityPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'ManageSender' && (
            <ManageSenderPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'ManageTemplate' && (
            <ManageTemplatePage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'CustomerProfile' && (
            <CustomerProfilePage
              user={user}
              onUserUpdated={setUser}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'ChangePassword' && (
            <ChangePasswordPage
              user={user}
              onUserUpdated={setUser}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'HttpApi' && (
            <HttpApiPage onCreditsRefresh={refreshCredits} onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'TwoFactorAuth' && (
            <TwoFactorAuthPage
              onCreditsRefresh={refreshCredits}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'JsonApi' && (
            <JsonApiPage onCreditsRefresh={refreshCredits} onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'WordPressPlugin' && (
            <WordPressPluginPage
              onCreditsRefresh={refreshCredits}
              onNavigate={handleSelectRoute}
            />
          )}
          {activeRoute === 'WhatsAppBusiness' && (
            <WhatsAppBusinessPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'CloudProjects' && (
            <CloudProjectsPage onNavigate={handleSelectRoute} />
          )}
          {activeRoute === 'BrandSettings' && (
            <BrandSettingsPage
              brand={brand}
              user={user}
              onBrandUpdated={setBrand}
              onUserUpdated={setUser}
              onNavigate={handleSelectRoute}
            />
          )}
        </>
      )}
    </DashboardLayout>
  );
}
