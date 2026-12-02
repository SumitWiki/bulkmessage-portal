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

export type UserRole = 'SuperAdmin' | 'Admin' | 'SubUser';
export type LoginType = 'UserPortal' | 'AdminConsole' | 'Both';
export type AccountStatus = 'Active' | 'Suspended';

export interface UserRecord {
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
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface SessionLogRecord {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  portalType: 'www' | 'admin';
  ipAddress: string;
  userAgent: string;
  loginAt: string;
  lastActiveAt: string;
  logoutAt: string | null;
  durationSeconds: number;
  status: 'Active' | 'LoggedOut' | 'Revoked';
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

export interface DatabaseSchema {
  users: UserRecord[];
  sessionLogs: SessionLogRecord[];
  brandConfig: BrandConfig;
  noticeBoard: NoticeBoardConfig;
  smsCampaigns: SmsCampaign[];
  contactGroups: ContactGroup[];
  entities: EntityRecord[];
  blacklist: BlacklistEntry[];
  templates: SmsTemplateRecord[];
  senderIds: SenderIdRecord[];
  clickerLinks: ClickerLink[];
  apiKeys: ApiKeyRecord[];
  twoFactorLogs: TwoFactorLog[];
  wordpressConfig: WordpressConfig;
  whatsappMessages: WhatsappMessage[];
  cloudProjects: CloudProject[];
}
