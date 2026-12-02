export type PermissionKey =
  | 'dashboard'
  | 'compose_sms'
  | 'rcs'
  | 'clicker'
  | 'reports'
  | 'manage_groups'
  | 'manage_dlt'
  | 'developer_api'
  | 'whatsapp'
  | 'cloud_projects'
  | 'brand_settings';

export const ALL_PERMISSIONS: PermissionKey[] = [
  'dashboard',
  'compose_sms',
  'rcs',
  'clicker',
  'reports',
  'manage_groups',
  'manage_dlt',
  'developer_api',
  'whatsapp',
  'cloud_projects',
  'brand_settings',
];

export const PERMISSION_META: Record<
  PermissionKey,
  { label: string; description: string }
> = {
  dashboard: {
    label: 'Dashboard Overview',
    description: 'View live SMS/RCS summary, charts, and notice board',
  },
  compose_sms: {
    label: 'SMS Box (Compose / Bulk / Custom)',
    description: 'Send single, bulk CSV, and dynamic variable SMS',
  },
  rcs: {
    label: 'RCS Campaigns',
    description: 'Create and manage Rich Communication Services dispatches',
  },
  clicker: {
    label: 'Clicker Short Links',
    description: 'Generate and track campaign short URLs',
  },
  reports: {
    label: 'Campaign Reports',
    description: 'View delivery logs, exports, and sender metrics',
  },
  manage_groups: {
    label: 'Groups & Blacklist',
    description: 'Manage contact lists and DND blacklist entries',
  },
  manage_dlt: {
    label: 'DLT Entity, Sender & Templates',
    description: 'Configure principal entities, headers, and templates',
  },
  developer_api: {
    label: 'HTTP / JSON / 2FA / WordPress API',
    description: 'Manage API keys, OTP verification, and webhooks',
  },
  whatsapp: {
    label: 'WhatsApp Business',
    description: 'Send utility, OTP, and marketing WhatsApp templates',
  },
  cloud_projects: {
    label: 'Web & Cloud Projects',
    description: 'Manage cloud deployments and infrastructure builds',
  },
  brand_settings: {
    label: 'Brand & Portal Settings',
    description: 'Update white-label company name, services, and counts',
  },
};

export type UserRole = 'SuperAdmin' | 'Admin' | 'SubUser';
export type LoginType = 'UserPortal' | 'AdminConsole' | 'Both';
export type AccountStatus = 'Active' | 'Suspended';
export type PortalMode = 'www' | 'admin';

export interface SessionLogRecord {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  portalType: PortalMode;
  ipAddress: string;
  userAgent: string;
  loginAt: string;
  lastActiveAt: string;
  logoutAt: string | null;
  durationSeconds: number;
  status: 'Active' | 'LoggedOut' | 'Revoked';
}

export interface PublicUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  mobile: string;
  validTill: string;
  companyName: string;
  contactNo: string;
  address: string;
  gstNo: string;
  role: UserRole;
  loginType: LoginType;
  status: AccountStatus;
  parentUserId: string | null;
  permissions: PermissionKey[];
  smsCredits: number;
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  totalSessionSeconds: number;
  createdAt: string;
  activeSession?: SessionLogRecord | null;
}

export interface BrandServiceItem {
  id: string;
  label: string;
  icon: 'sms' | 'whatsapp' | 'cloud';
}

export interface BrandConfig {
  companyName: string;
  subtitle: string;
  headline: string;
  services: BrandServiceItem[];
  clientsCount: string;
  projectsCount: string;
}

export interface NoticeBoardConfig {
  title: string;
  summary: string;
  importantBullets: string[];
  steps: string[];
  closingNote: string;
  updatedAt: string;
}

export interface RuntimeDomainConfig {
  mainDomain: string;
  adminSubdomain: string;
  wwwSubdomain: string;
  adminHost: string;
  wwwHost: string;
  adminPort?: number | null;
  allowPublicSignup: boolean;
  detectedPortal: PortalMode;
  brandConfig: BrandConfig;
}

export interface AdminOverviewResponse {
  stats: {
    totalUsers: number;
    superAdmins: number;
    admins: number;
    subUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    activeSessions: number;
    totalSessionLogs: number;
    totalSmsCredits: number;
    totalCampaigns: number;
    totalEntities: number;
    totalTemplates: number;
    totalWhatsapp: number;
    totalProjects: number;
  };
  domainConfig: {
    mainDomain: string;
    adminSubdomain: string;
    wwwSubdomain: string;
    adminHost: string;
    wwwHost: string;
    allowPublicSignup: boolean;
  };
  recentSessions: SessionLogRecord[];
}

export interface AdminDatasetResponse {
  brandConfig: BrandConfig;
  noticeBoard: NoticeBoardConfig;
  counts: Record<string, number>;
}

export type SmsChannel = 'SMS' | 'RCS';
export type SmsMode = 'Compose' | 'Bulk' | 'Customized' | 'API';
export type SmsStatus = 'Delivered' | 'Scheduled' | 'Draft' | 'Pending' | 'Failed';

export interface SmsCampaign {
  id: string;
  title: string;
  mode: SmsMode;
  channel: SmsChannel;
  senderId: string;
  recipientCount: number;
  deliveredCount: number;
  failedCount: number;
  pendingCount: number;
  message: string;
  status: SmsStatus;
  deliveryRate: number;
  createdAt: string;
  createdBy: string;
}

export interface ContactGroup {
  id: string;
  name: string;
  description: string;
  contacts: Array<{ name: string; phone: string }>;
  createdAt: string;
}

export interface EntityRecord {
  id: string;
  entityName: string;
  entityId: string;
  tmAggregator: string;
  tmDelivery: string;
  createdAt: string;
}

export interface BlacklistEntry {
  id: string;
  phone: string;
  reason: string;
  createdAt: string;
}

export interface SmsTemplateRecord {
  id: string;
  templateName: string;
  dltTemplateId: string;
  senderId: string;
  category: 'Implicit' | 'Explicit';
  content: string;
  createdAt: string;
}

export type SenderIdStatus = 'Approved' | 'Pending' | 'Rejected';

export interface SenderIdRecord {
  id: string;
  senderId: string;
  entityId: string;
  category: 'Transactional' | 'Promotional' | 'Service';
  purpose: string;
  status: SenderIdStatus;
  createdAt: string;
}

export interface SenderWiseRow {
  senderId: string;
  campaigns: number;
  submitted: number;
  delivered: number;
  failed: number;
  pending: number;
}

export interface ClickerLink {
  id: string;
  title: string;
  shortCode: string;
  targetUrl: string;
  clicks: number;
  uniqueClicks: number;
  createdAt: string;
}

export interface ApiKeyRecord {
  id: string;
  label: string;
  key: string;
  type: 'HTTP' | 'JSON' | 'WordPress';
  requestsCount: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface TwoFactorLog {
  id: string;
  phone: string;
  code: string;
  channel: 'SMS' | 'Voice';
  status: 'Verified' | 'Pending' | 'Expired';
  createdAt: string;
}

export interface WordpressConfig {
  siteUrl: string;
  defaultSenderId: string;
  notifyOnOrder: boolean;
  notifyOnSignup: boolean;
  otpCheckout: boolean;
  updatedAt: string;
}

export type WhatsappCategory = 'Utility' | 'Marketing' | 'OTP';
export type WhatsappStatus = 'Read' | 'Delivered' | 'Queued';

export interface WhatsappMessage {
  id: string;
  templateName: string;
  recipientPhone: string;
  category: WhatsappCategory;
  body: string;
  status: WhatsappStatus;
  sentAt: string;
  createdBy: string;
}

export type ProjectEnvironment = 'Production' | 'Staging' | 'Development';

export interface CloudProject {
  id: string;
  name: string;
  clientName: string;
  stack: string;
  environment: ProjectEnvironment;
  progress: number;
  updatedAt: string;
  owner: string;
}

export interface OverviewResponse {
  smsCredits: number;
  todaySmsReport: {
    submitted: number;
    delivered: number;
    failed: number;
    pending: number;
  };
  rcsStats: {
    submitted: number;
    delivered: number;
    failed: number;
    awaited: number;
  };
  senderWiseReport: SenderWiseRow[];
  stats: {
    totalSmsRecipients: number;
    totalCampaigns: number;
    avgDeliveryRate: number;
    whatsappTotal: number;
    whatsappRead: number;
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    groupsCount: number;
    approvedSenders: number;
    totalClicks: number;
  };
  activity: Array<{
    id: string;
    type: 'SMS & RCS' | 'WhatsApp' | 'Cloud Project';
    title: string;
    detail: string;
    status: string;
    timestamp: string;
  }>;
}

export type PageRouteKey =
  | 'Dashboard'
  | 'ComposeSms'
  | 'BulkUpload'
  | 'CustomizedSms'
  | 'Clicker'
  | 'Rcs'
  | 'Reports'
  | 'ManageGroups'
  | 'ManageBlacklist'
  | 'ManageEntity'
  | 'ManageSender'
  | 'ManageTemplate'
  | 'CustomerProfile'
  | 'ChangePassword'
  | 'HttpApi'
  | 'TwoFactorAuth'
  | 'JsonApi'
  | 'WordPressPlugin'
  | 'WhatsAppBusiness'
  | 'CloudProjects'
  | 'BrandSettings'
  | 'AdminDashboard'
  | 'AdminUsers'
  | 'AdminSessions'
  | 'AdminDataset';

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening' | 'night';
