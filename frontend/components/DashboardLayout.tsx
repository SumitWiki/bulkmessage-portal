import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowUp,
  Ban,
  BarChart3,
  Building2,
  ChevronDown,
  ChevronRight,
  Code2,
  Database,
  FileJson,
  FileText,
  Gauge,
  Globe,
  IdCard,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  MessageSquareMore,
  Moon,
  MousePointerClick,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useTimeGreeting } from '../hooks/useTimeGreeting';
import { getRoutePath, hasPermission } from '../routes';
import type {
  BrandConfig,
  PageRouteKey,
  PortalMode,
  PublicUser,
  RuntimeDomainConfig,
} from '../types';
import { ApiKeyModal } from './ApiKeyModal';
import { BrandLogo } from './BrandLogo';
import { GreetingBadge } from './GreetingBadge';

interface DashboardLayoutProps {
  brand: BrandConfig;
  user: PublicUser;
  smsCredits: number;
  activeRoute: PageRouteKey;
  portalMode: PortalMode;
  runtimeConfig: RuntimeDomainConfig | null;
  onSelectRoute: (route: PageRouteKey) => void;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
  children: ReactNode;
}

export function DashboardLayout({
  brand,
  user,
  smsCredits,
  activeRoute,
  portalMode,
  runtimeConfig,
  onSelectRoute,
  onSignOut,
  theme,
  onThemeChange,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    smsBox:
      activeRoute === 'ComposeSms' ||
      activeRoute === 'BulkUpload' ||
      activeRoute === 'CustomizedSms',
    manage:
      activeRoute === 'ManageGroups' ||
      activeRoute === 'ManageBlacklist' ||
      activeRoute === 'ManageEntity' ||
      activeRoute === 'ManageSender' ||
      activeRoute === 'ManageTemplate' ||
      activeRoute === 'WhatsAppBusiness' ||
      activeRoute === 'CloudProjects' ||
      activeRoute === 'BrandSettings',
  });

  const dropdownRef = useRef<HTMLDivElement>(null);
  const { period, shortGreeting, formattedTime } = useTimeGreeting();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const navigate = (route: PageRouteKey) => {
    onSelectRoute(route);
    setMobileOpen(false);
    setProfileMenuOpen(false);
  };

  const isAdminPortal = portalMode === 'admin';

  const canSmsBox = hasPermission(user, 'compose_sms');
  const canClicker = hasPermission(user, 'clicker');
  const canRcs = hasPermission(user, 'rcs');
  const canReports = hasPermission(user, 'reports');
  const canGroups = hasPermission(user, 'manage_groups');
  const canDlt = hasPermission(user, 'manage_dlt');
  const canDevApi = hasPermission(user, 'developer_api');
  const canWhatsapp = hasPermission(user, 'whatsapp');
  const canProjects = hasPermission(user, 'cloud_projects');
  const canBrand = hasPermission(user, 'brand_settings');
  const hasAnyManage =
    canGroups || canDlt || canWhatsapp || canProjects || canBrand;

  const manageItems = [
    ...(canGroups
      ? [
          { route: 'ManageGroups' as const, label: 'Manage Groups', Icon: Users },
          { route: 'ManageBlacklist' as const, label: 'Manage BlackList', Icon: Ban },
        ]
      : []),
    ...(canDlt
      ? [
          { route: 'ManageEntity' as const, label: 'Manage Entity', Icon: Building2 },
          { route: 'ManageSender' as const, label: 'Manage Sender', Icon: IdCard },
          { route: 'ManageTemplate' as const, label: 'Manage Template', Icon: FileText },
        ]
      : []),
    ...(canWhatsapp
      ? [
          {
            route: 'WhatsAppBusiness' as const,
            label: 'WhatsApp Business',
            Icon: MessageSquareMore,
          },
        ]
      : []),
    ...(canProjects
      ? [{ route: 'CloudProjects' as const, label: 'Cloud Projects', Icon: Globe }]
      : []),
    ...(canBrand
      ? [{ route: 'BrandSettings' as const, label: 'Brand Settings', Icon: Settings }]
      : []),
  ];

  const mainDomain =
    runtimeConfig?.mainDomain || import.meta.env.VITE_MAIN_DOMAIN || 'website.com';
  const adminHost =
    runtimeConfig?.adminHost ||
    `${import.meta.env.VITE_ADMIN_SUBDOMAIN || 'www.admin'}.${mainDomain}`;
  const wwwHost =
    runtimeConfig?.wwwHost ||
    `${import.meta.env.VITE_WWW_SUBDOMAIN || 'www'}.${mainDomain}`;

  const navItemClass = (active: boolean) =>
    `group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
      active
        ? 'bg-blue-50 text-blue-700 font-semibold shadow-2xs dark:bg-blue-950/70 dark:text-blue-300'
        : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
    }`;

  const subLinkClass = (active: boolean) =>
    `flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-all duration-150 ${
      active
        ? 'bg-blue-600 font-semibold text-white shadow-2xs'
        : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
    }`;

  const renderSidebarLinks = (collapsed: boolean) => (
    <nav
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      aria-label="Sidebar navigation"
    >
      {isAdminPortal ? (
        <>
          {!collapsed && (
            <div className="px-2 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
              Admin Panel
            </div>
          )}
          {(
            [
              { route: 'AdminDashboard', label: 'Admin Overview', Icon: ShieldCheck },
              { route: 'AdminUsers', label: 'Users & Permissions', Icon: UserCog },
              { route: 'AdminSessions', label: 'Login & Sessions', Icon: Activity },
              { route: 'AdminDataset', label: 'Dataset & Notices', Icon: Database },
            ] as const
          ).map((item) => {
            const Icon = item.Icon;
            return (
              <a
                key={item.route}
                href={getRoutePath(item.route, 'admin')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.route);
                }}
                className={navItemClass(activeRoute === item.route)}
                title={item.label}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      {item.label}
                    </span>
                  )}
                </span>
              </a>
            );
          })}
        </>
      ) : (
        <>
          {/* DASHBOARD */}
          {hasPermission(user, 'dashboard') && (
            <a
              href={getRoutePath('Dashboard', 'www')}
              onClick={(e) => {
                e.preventDefault();
                navigate('Dashboard');
              }}
              className={navItemClass(activeRoute === 'Dashboard')}
              title="Dashboard"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Gauge className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate uppercase tracking-wide text-xs">
                    Dashboard
                  </span>
                )}
              </span>
            </a>
          )}

          {/* SMS BOX */}
          {canSmsBox && (
            <div>
              <button
                type="button"
                onClick={() => (collapsed ? navigate('ComposeSms') : toggleGroup('smsBox'))}
                className={navItemClass(
                  activeRoute === 'ComposeSms' ||
                    activeRoute === 'BulkUpload' ||
                    activeRoute === 'CustomizedSms'
                )}
                title="SMS Box"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Send className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      SMS Box
                    </span>
                  )}
                </span>
                {!collapsed &&
                  (openGroups.smsBox ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ))}
              </button>

              {!collapsed && openGroups.smsBox && (
                <div className="mt-1 ml-4 space-y-0.5 border-l border-slate-200 pl-3 dark:border-slate-800">
                  {(
                    [
                      { route: 'ComposeSms', label: 'Compose SMS' },
                      { route: 'BulkUpload', label: 'Bulk SMS' },
                      { route: 'CustomizedSms', label: 'Customized SMS' },
                    ] as const
                  ).map((sub) => (
                    <a
                      key={sub.route}
                      href={getRoutePath(sub.route, 'www')}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(sub.route);
                      }}
                      className={subLinkClass(activeRoute === sub.route)}
                    >
                      {sub.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CLICKER */}
          {canClicker && (
            <a
              href={getRoutePath('Clicker', 'www')}
              onClick={(e) => {
                e.preventDefault();
                navigate('Clicker');
              }}
              className={navItemClass(activeRoute === 'Clicker')}
              title="Clicker"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <MousePointerClick className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate uppercase tracking-wide text-xs">
                    Clicker
                  </span>
                )}
              </span>
            </a>
          )}

          {/* RCS */}
          {canRcs && (
            <a
              href={getRoutePath('Rcs', 'www')}
              onClick={(e) => {
                e.preventDefault();
                navigate('Rcs');
              }}
              className={navItemClass(activeRoute === 'Rcs')}
              title="RCS"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <MessageSquareMore className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate uppercase tracking-wide text-xs">
                    RCS
                  </span>
                )}
              </span>
            </a>
          )}

          {/* REPORTS */}
          {canReports && (
            <a
              href={getRoutePath('Reports', 'www')}
              onClick={(e) => {
                e.preventDefault();
                navigate('Reports');
              }}
              className={navItemClass(activeRoute === 'Reports')}
              title="Reports"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate uppercase tracking-wide text-xs">
                    Reports
                  </span>
                )}
              </span>
            </a>
          )}

          {/* MANAGE */}
          {hasAnyManage && manageItems.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() =>
                  collapsed
                    ? navigate(manageItems[0].route)
                    : toggleGroup('manage')
                }
                className={navItemClass(
                  manageItems.some((m) => m.route === activeRoute)
                )}
                title="Manage"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <SlidersHorizontal className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      Manage
                    </span>
                  )}
                </span>
                {!collapsed &&
                  (openGroups.manage ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ))}
              </button>

              {!collapsed && openGroups.manage && (
                <div className="mt-1 ml-4 space-y-0.5 border-l border-slate-200 pl-3 dark:border-slate-800">
                  {manageItems.map((sub) => {
                    const Icon = sub.Icon;
                    return (
                      <a
                        key={sub.route}
                        href={getRoutePath(sub.route, 'www')}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(sub.route);
                        }}
                        className={subLinkClass(activeRoute === sub.route)}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        <span>{sub.label}</span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DEVELOPER & INTEGRATIONS */}
          {canDevApi && (
            <>
              <a
                href={getRoutePath('HttpApi', 'www')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('HttpApi');
                }}
                className={navItemClass(activeRoute === 'HttpApi')}
                title="HTTP API"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Code2 className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      HTTP API
                    </span>
                  )}
                </span>
              </a>

              <a
                href={getRoutePath('TwoFactorAuth', 'www')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('TwoFactorAuth');
                }}
                className={navItemClass(activeRoute === 'TwoFactorAuth')}
                title="Two Factor Authentication"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <KeyRound className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      Two Factor Auth
                    </span>
                  )}
                </span>
              </a>

              <a
                href={getRoutePath('JsonApi', 'www')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('JsonApi');
                }}
                className={navItemClass(activeRoute === 'JsonApi')}
                title="JSON API"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <FileJson className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      JSON API
                    </span>
                  )}
                </span>
              </a>

              <a
                href={getRoutePath('WordPressPlugin', 'www')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('WordPressPlugin');
                }}
                className={navItemClass(activeRoute === 'WordPressPlugin')}
                title="WordPress Plugin"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Globe className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="truncate uppercase tracking-wide text-xs">
                      WordPress Plugin
                    </span>
                  )}
                </span>
              </a>
            </>
          )}
        </>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Global Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-2xs sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-800 text-white transition-colors hover:bg-blue-900 lg:flex"
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <a
            href={getRoutePath(isAdminPortal ? 'AdminDashboard' : 'Dashboard', portalMode)}
            onClick={(e) => {
              e.preventDefault();
              navigate(isAdminPortal ? 'AdminDashboard' : 'Dashboard');
            }}
            className="min-w-0 transition-opacity hover:opacity-85"
          >
            <BrandLogo
              companyName={brand.companyName}
              subtitle={isAdminPortal ? 'SUPER ADMIN PANEL' : brand.subtitle}
              variant="dark"
            />
          </a>

          <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 xl:flex dark:border-slate-800">
            <GreetingBadge period={period} size="sm" />
            <div className="text-xs">
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                {shortGreeting}, {user.fullName.split(' ')[0]}
              </div>
              <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {formattedTime}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <select
            value={theme}
            onChange={(e) => onThemeChange(e.target.value as 'light' | 'dark')}
            aria-label="Select theme mode"
            className="hidden h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none sm:block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="light">☀ Light</option>
            <option value="dark">☾ Dark</option>
          </select>

          {/* Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800"
              aria-expanded={profileMenuOpen}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                  isAdminPortal ? 'bg-slate-900 dark:bg-indigo-600' : 'bg-blue-600'
                }`}
              >
                {isAdminPortal ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {user.username}{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    ({user.role})
                  </span>
                </div>
                {isAdminPortal ? (
                  <div className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    Super Admin
                  </div>
                ) : (
                  <div className="font-mono text-[11px] font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                    SMS: {smsCredits.toLocaleString()}
                  </div>
                )}
              </div>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                    {isAdminPortal ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {user.username}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.fullName} · {user.role}
                    </div>
                    {!isAdminPortal && (
                      <div className="mt-1 inline-block rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
                        SMS: {smsCredits.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {!isAdminPortal && (
                  <div className="mt-3 space-y-1">
                    <div className="px-2 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                      Account
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('CustomerProfile')}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                        <User className="h-3.5 w-3.5" />
                      </span>
                      <span>Profile</span>
                    </button>
                    {canDlt && (
                      <button
                        type="button"
                        onClick={() => navigate('ManageEntity')}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                          <Building2 className="h-3.5 w-3.5" />
                        </span>
                        <span>Manage Entity</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="px-2 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                    Security
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('ChangePassword')}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <span>Change Password</span>
                  </button>

                  {!isAdminPortal && canDevApi && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setApiKeyModalOpen(true);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>My API Key</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-200 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400">
                      <LogOut className="h-3.5 w-3.5" />
                    </span>
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-all lg:flex dark:border-slate-800 dark:bg-slate-900 ${
            sidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          {renderSidebarLinks(sidebarCollapsed)}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-2xs"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 dark:border-slate-800">
                <BrandLogo
                  companyName={brand.companyName}
                  subtitle={isAdminPortal ? 'ADMIN PANEL' : brand.subtitle}
                  variant="dark"
                />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks(false)}
            </aside>
          </div>
        )}

        {/* Main Content + Footer */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <main className="px-4 py-6 sm:px-7">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-stone-100/70 px-6 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
            <span>
              © {new Date().getFullYear()} {brand.companyName.toUpperCase()} ·{' '}
              <span className="font-mono">{isAdminPortal ? adminHost : wwwHost}</span>
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Back to top"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </footer>
        </div>
      </div>

      {!isAdminPortal && (
        <ApiKeyModal open={apiKeyModalOpen} onClose={() => setApiKeyModalOpen(false)} />
      )}
    </div>
  );
}
