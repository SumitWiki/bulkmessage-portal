import type { PageRouteKey, PermissionKey, PortalMode, PublicUser } from './types';

const ADMIN_PORT = String(import.meta.env.VITE_ADMIN_PORT || '4000').trim();
const ADMIN_HOST_PREFIXES = String(
  import.meta.env.VITE_ADMIN_HOST_PREFIXES || 'www.admin.,admin.'
)
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const USER_ROUTE_PATHS: Record<
  Exclude<
    PageRouteKey,
    'AdminDashboard' | 'AdminUsers' | 'AdminSessions' | 'AdminDataset'
  >,
  string
> = {
  Dashboard: '/Dashboard',
  ComposeSms: '/ComposeSms',
  BulkUpload: '/BulkUpload',
  CustomizedSms: '/CustomizedSms',
  Clicker: '/Clicker',
  Rcs: '/Rcs',
  Reports: '/Reports',
  ManageGroups: '/ManageGroups',
  ManageBlacklist: '/ManageBlacklist',
  ManageEntity: '/ManageEntity',
  ManageSender: '/ManageSender',
  ManageTemplate: '/ManageTemplate',
  CustomerProfile: '/CustomerProfile',
  ChangePassword: '/ChangePassword',
  HttpApi: '/HttpApi',
  TwoFactorAuth: '/TwoFactorAuth',
  JsonApi: '/JsonApi',
  WordPressPlugin: '/WordPressPlugin',
  WhatsAppBusiness: '/WhatsAppBusiness',
  CloudProjects: '/CloudProjects',
  BrandSettings: '/BrandSettings',
};

export const ADMIN_ROUTE_PATHS: Record<
  'AdminDashboard' | 'AdminUsers' | 'AdminSessions' | 'AdminDataset' | 'CustomerProfile' | 'ChangePassword',
  string
> = {
  AdminDashboard: '/Dashboard',
  AdminUsers: '/Users',
  AdminSessions: '/Sessions',
  AdminDataset: '/Dataset',
  CustomerProfile: '/Profile',
  ChangePassword: '/ChangePassword',
};

export const ROUTE_PATHS: Record<PageRouteKey, string> = {
  ...USER_ROUTE_PATHS,
  AdminDashboard: '/Dashboard',
  AdminUsers: '/Users',
  AdminSessions: '/Sessions',
  AdminDataset: '/Dataset',
};

export function getRoutePath(
  route: PageRouteKey,
  portalMode: PortalMode = detectPortalMode()
): string {
  if (portalMode === 'admin') {
    return (
      ADMIN_ROUTE_PATHS[route as keyof typeof ADMIN_ROUTE_PATHS] ?? '/Dashboard'
    );
  }
  return (
    USER_ROUTE_PATHS[route as keyof typeof USER_ROUTE_PATHS] ?? '/Dashboard'
  );
}

export function detectPortalMode(
  hostname = window.location.hostname,
  port = window.location.port
): PortalMode {
  const host = hostname.toLowerCase();
  if (ADMIN_PORT && port === ADMIN_PORT) {
    return 'admin';
  }
  if (
    host === 'admin.localhost' ||
    ADMIN_HOST_PREFIXES.some((prefix) => host.startsWith(prefix))
  ) {
    return 'admin';
  }
  return 'www';
}

export function resolveRouteFromPathname(
  pathname: string,
  portalMode: PortalMode = detectPortalMode()
): PageRouteKey {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();

  if (portalMode === 'admin') {
    const adminMatch = (
      Object.entries(ADMIN_ROUTE_PATHS) as Array<[PageRouteKey, string]>
    ).find(([, path]) => path.toLowerCase() === clean);
    return adminMatch ? adminMatch[0] : 'AdminDashboard';
  }

  const userMatch = (
    Object.entries(USER_ROUTE_PATHS) as Array<[PageRouteKey, string]>
  ).find(([, path]) => path.toLowerCase() === clean);
  return userMatch ? userMatch[0] : 'Dashboard';
}

export function navigateToRoute(
  route: PageRouteKey,
  portalMode: PortalMode = detectPortalMode()
): void {
  const target = getRoutePath(route, portalMode);
  if (window.location.pathname !== target) {
    window.history.pushState({ route }, '', target);
  }
}

export function hasPermission(user: PublicUser, permission: PermissionKey): boolean {
  if (user.role === 'SuperAdmin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}
