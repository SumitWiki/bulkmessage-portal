import type {
  AccountStatus,
  AdminDatasetResponse,
  AdminOverviewResponse,
  ApiKeyRecord,
  BlacklistEntry,
  BrandConfig,
  ClickerLink,
  CloudProject,
  ContactGroup,
  EntityRecord,
  LoginType,
  NoticeBoardConfig,
  OverviewResponse,
  PermissionKey,
  PortalMode,
  ProjectEnvironment,
  PublicUser,
  RuntimeDomainConfig,
  SenderIdRecord,
  SenderIdStatus,
  SenderWiseRow,
  SessionLogRecord,
  SmsCampaign,
  SmsChannel,
  SmsMode,
  SmsStatus,
  SmsTemplateRecord,
  TwoFactorLog,
  UserRole,
  WhatsappCategory,
  WhatsappMessage,
  WhatsappStatus,
  WordpressConfig,
} from '../types';

const TOKEN_KEY = 'pulsebridge_session_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data as T;
}

export const api = {
  getRuntimeConfig(): Promise<RuntimeDomainConfig> {
    return request<RuntimeDomainConfig>('/api/config');
  },

  getBrand(): Promise<BrandConfig> {
    return request<BrandConfig>('/api/brand');
  },

  updateBrand(payload: BrandConfig): Promise<BrandConfig> {
    return request<BrandConfig>('/api/brand', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getNoticeBoard(): Promise<NoticeBoardConfig> {
    return request<NoticeBoardConfig>('/api/brand/notice');
  },

  updateNoticeBoard(
    payload: Omit<NoticeBoardConfig, 'updatedAt'>
  ): Promise<NoticeBoardConfig> {
    return request<NoticeBoardConfig>('/api/brand/notice', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  login(payload: {
    username: string;
    password: string;
    agreedToTerms: boolean;
    portalType?: PortalMode;
  }): Promise<{
    token: string;
    user: PublicUser;
    sessionId: string;
    portalType: PortalMode;
  }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  register(payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    agreedToTerms: boolean;
  }): Promise<{
    token: string;
    user: PublicUser;
    sessionId: string;
    portalType: PortalMode;
  }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<{ ok: boolean; logoutAt: string; durationSeconds: number }> {
    return request('/api/auth/logout', { method: 'POST' });
  },

  heartbeat(): Promise<{ ok: boolean; durationSeconds: number; lastActiveAt?: string }> {
    return request('/api/auth/heartbeat', { method: 'POST' });
  },

  resetPassword(payload: {
    username: string;
    email: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    return request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<{
    user: PublicUser;
    sessionId: string | null;
    portalType: PortalMode;
  }> {
    return request('/api/auth/me');
  },

  updateProfile(payload: {
    fullName?: string;
    email?: string;
    mobile?: string;
    companyName?: string;
    contactNo?: string;
    address?: string;
    gstNo?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ user: PublicUser }> {
    return request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // --- Super Admin Console API ---
  getAdminOverview(): Promise<AdminOverviewResponse> {
    return request('/api/admin/overview');
  },

  getAdminUsers(): Promise<PublicUser[]> {
    return request('/api/admin/users');
  },

  createAdminUser(payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    mobile?: string;
    companyName?: string;
    validTill?: string;
    role: UserRole;
    loginType: LoginType;
    status: AccountStatus;
    smsCredits: number;
    permissions: PermissionKey[];
  }): Promise<PublicUser> {
    return request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdminUser(
    id: string,
    payload: {
      fullName?: string;
      email?: string;
      mobile?: string;
      companyName?: string;
      validTill?: string;
      role?: UserRole;
      loginType?: LoginType;
      status?: AccountStatus;
      smsCredits?: number;
      permissions?: PermissionKey[];
      newPassword?: string;
    }
  ): Promise<PublicUser> {
    return request(`/api/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAdminUser(id: string): Promise<void> {
    return request(`/api/admin/users/${id}`, { method: 'DELETE' });
  },

  getAdminSessions(status = 'All', q = ''): Promise<SessionLogRecord[]> {
    const qs = new URLSearchParams({ status, q }).toString();
    return request(`/api/admin/sessions?${qs}`);
  },

  revokeAdminSession(id: string): Promise<SessionLogRecord> {
    return request(`/api/admin/sessions/${id}/revoke`, { method: 'POST' });
  },

  getAdminDataset(): Promise<AdminDatasetResponse> {
    return request('/api/admin/dataset');
  },

  // --- Dashboard Overview & Reporting ---
  getOverview(): Promise<OverviewResponse> {
    return request('/api/dashboard/overview');
  },

  getSenderWiseReport(from: string, to: string): Promise<SenderWiseRow[]> {
    const qs = new URLSearchParams({ from, to }).toString();
    return request(`/api/dashboard/sender-report?${qs}`);
  },

  // SMS & RCS
  getSmsCampaigns(): Promise<SmsCampaign[]> {
    return request('/api/sms-campaigns');
  },

  createSmsCampaign(payload: {
    title: string;
    mode?: SmsMode;
    channel: SmsChannel;
    senderId: string;
    recipientCount: number;
    message: string;
    status: SmsStatus;
  }): Promise<SmsCampaign> {
    return request('/api/sms-campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateSmsCampaignStatus(id: string, status: SmsStatus): Promise<SmsCampaign> {
    return request(`/api/sms-campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteSmsCampaign(id: string): Promise<void> {
    return request(`/api/sms-campaigns/${id}`, { method: 'DELETE' });
  },

  // Entities
  getEntities(): Promise<EntityRecord[]> {
    return request('/api/entities');
  },

  createEntity(payload: {
    entityName: string;
    entityId: string;
    tmAggregator: string;
    tmDelivery: string;
  }): Promise<EntityRecord> {
    return request('/api/entities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEntity(
    id: string,
    payload: {
      entityName: string;
      entityId: string;
      tmAggregator: string;
      tmDelivery: string;
    }
  ): Promise<EntityRecord> {
    return request(`/api/entities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteEntity(id: string): Promise<void> {
    return request(`/api/entities/${id}`, { method: 'DELETE' });
  },

  // Blacklist
  getBlacklist(): Promise<BlacklistEntry[]> {
    return request('/api/blacklist');
  },

  addBlacklist(payload: { phone: string; reason: string }): Promise<BlacklistEntry> {
    return request('/api/blacklist', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteBlacklist(id: string): Promise<void> {
    return request(`/api/blacklist/${id}`, { method: 'DELETE' });
  },

  // DLT Templates
  getTemplates(): Promise<SmsTemplateRecord[]> {
    return request('/api/templates');
  },

  createTemplate(payload: {
    templateName: string;
    dltTemplateId: string;
    senderId: string;
    category: 'Implicit' | 'Explicit';
    content: string;
  }): Promise<SmsTemplateRecord> {
    return request('/api/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateTemplate(
    id: string,
    payload: {
      senderId: string;
      category: 'Implicit' | 'Explicit';
      content: string;
    }
  ): Promise<SmsTemplateRecord> {
    return request(`/api/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteTemplate(id: string): Promise<void> {
    return request(`/api/templates/${id}`, { method: 'DELETE' });
  },

  // Groups
  getGroups(): Promise<ContactGroup[]> {
    return request('/api/groups');
  },

  createGroup(payload: {
    name: string;
    description: string;
    contactsText: string;
  }): Promise<ContactGroup> {
    return request('/api/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteGroup(id: string): Promise<void> {
    return request(`/api/groups/${id}`, { method: 'DELETE' });
  },

  // Sender IDs
  getSenderIds(): Promise<SenderIdRecord[]> {
    return request('/api/sender-ids');
  },

  createSenderId(payload: {
    senderId: string;
    entityId: string;
    category: 'Transactional' | 'Promotional' | 'Service';
    purpose: string;
  }): Promise<SenderIdRecord> {
    return request('/api/sender-ids', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateSenderIdStatus(id: string, status: SenderIdStatus): Promise<SenderIdRecord> {
    return request(`/api/sender-ids/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteSenderId(id: string): Promise<void> {
    return request(`/api/sender-ids/${id}`, { method: 'DELETE' });
  },

  // Clicker
  getClickerLinks(): Promise<ClickerLink[]> {
    return request('/api/clicker-links');
  },

  createClickerLink(payload: {
    title: string;
    targetUrl: string;
  }): Promise<ClickerLink> {
    return request('/api/clicker-links', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  simulateClickerHit(id: string): Promise<ClickerLink> {
    return request(`/api/clicker-links/${id}/hit`, { method: 'POST' });
  },

  deleteClickerLink(id: string): Promise<void> {
    return request(`/api/clicker-links/${id}`, { method: 'DELETE' });
  },

  // API Keys & Primary Key Rotation
  getApiKeys(): Promise<ApiKeyRecord[]> {
    return request('/api/api-keys');
  },

  rotatePrimaryApiKey(): Promise<ApiKeyRecord> {
    return request('/api/api-keys/rotate-primary', { method: 'POST' });
  },

  createApiKey(payload: {
    label: string;
    type: 'HTTP' | 'JSON' | 'WordPress';
  }): Promise<ApiKeyRecord> {
    return request('/api/api-keys', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteApiKey(id: string): Promise<void> {
    return request(`/api/api-keys/${id}`, { method: 'DELETE' });
  },

  testHttpSms(params: {
    apiKey: string;
    to: string;
    senderId: string;
    message: string;
  }): Promise<{
    success: boolean;
    messageId: string;
    accepted: number;
    remainingCredits: number;
  }> {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/v1/send-sms?${qs}`);
  },

  testJsonSms(payload: {
    apiKey: string;
    senderId: string;
    messages: Array<{ to: string; text: string }>;
  }): Promise<{
    success: boolean;
    batchId: string;
    queued: number;
    remainingCredits: number;
  }> {
    return request('/api/v1/json-sms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 2FA
  getTwoFactorLogs(): Promise<TwoFactorLog[]> {
    return request('/api/two-factor');
  },

  sendTwoFactorOtp(payload: {
    phone: string;
    channel: 'SMS' | 'Voice';
  }): Promise<TwoFactorLog> {
    return request('/api/two-factor/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyTwoFactorOtp(payload: { id: string; code: string }): Promise<TwoFactorLog> {
    return request('/api/two-factor/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // WordPress
  getWordpressConfig(): Promise<WordpressConfig> {
    return request('/api/wordpress-config');
  },

  saveWordpressConfig(
    payload: Omit<WordpressConfig, 'updatedAt'>
  ): Promise<WordpressConfig> {
    return request('/api/wordpress-config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // WhatsApp
  getWhatsappMessages(): Promise<WhatsappMessage[]> {
    return request('/api/whatsapp-messages');
  },

  createWhatsappMessage(payload: {
    templateName: string;
    recipientPhone: string;
    category: WhatsappCategory;
    body: string;
    status: WhatsappStatus;
  }): Promise<WhatsappMessage> {
    return request('/api/whatsapp-messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateWhatsappStatus(id: string, status: WhatsappStatus): Promise<WhatsappMessage> {
    return request(`/api/whatsapp-messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteWhatsappMessage(id: string): Promise<void> {
    return request(`/api/whatsapp-messages/${id}`, { method: 'DELETE' });
  },

  // Cloud Projects
  getCloudProjects(): Promise<CloudProject[]> {
    return request('/api/cloud-projects');
  },

  createCloudProject(payload: {
    name: string;
    clientName: string;
    stack: string;
    environment: ProjectEnvironment;
    progress: number;
  }): Promise<CloudProject> {
    return request('/api/cloud-projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCloudProject(
    id: string,
    payload: { environment?: ProjectEnvironment; progress?: number }
  ): Promise<CloudProject> {
    return request(`/api/cloud-projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteCloudProject(id: string): Promise<void> {
    return request(`/api/cloud-projects/${id}`, { method: 'DELETE' });
  },
};
