import fs from 'node:fs/promises';
import path from 'node:path';
import { hashPassword } from './auth.ts';
import { backendConfig } from './config.ts';
import { ALL_PERMISSIONS, type DatabaseSchema, type UserRecord } from './types.ts';

const DB_FILE = backendConfig.dbFile;
const DATA_DIR = path.dirname(DB_FILE);

let writeChain: Promise<void> = Promise.resolve();

export function createInitialSeed(): DatabaseSchema {
  const now = new Date();
  const hoursAgo = (h: number) =>
    new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();

  return {
    users: [
      {
        id: 'usr-super-01',
        username: backendConfig.seedSuperAdmin.username,
        fullName: 'Vikramaditya Rao',
        email: backendConfig.seedSuperAdmin.email,
        mobile: '+91 98200 10001',
        validTill: '31 Dec 2030',
        companyName: backendConfig.defaults.companyName,
        contactNo: '+91 98200 10001',
        address: 'HQ Cloud Operations Center',
        gstNo: '07AAACP1234A1Z9',
        role: 'SuperAdmin',
        loginType: 'Both',
        status: 'Active',
        parentUserId: null,
        permissions: [...ALL_PERMISSIONS],
        smsCredits: 9999999,
        lastLoginAt: hoursAgo(2),
        lastLogoutAt: hoursAgo(1),
        totalSessionSeconds: 3600,
        passwordHash: hashPassword(backendConfig.seedSuperAdmin.password),
        createdAt: hoursAgo(1000),
      },
      {
        id: 'usr-demo-01',
        username: backendConfig.seedDemoUser.username,
        fullName: 'Aarav Sharma',
        email: 'aarav@pulsebridge.io',
        mobile: '9313370539',
        validTill: '10 Oct 2027',
        companyName: 'Finlebiz Cloud Pvt Ltd',
        contactNo: '9313370539',
        address: 'Cyber Hub, Gurugram',
        gstNo: '06AAACF4321K1Z2',
        role: 'Admin',
        loginType: 'UserPortal',
        status: 'Active',
        parentUserId: 'usr-super-01',
        permissions: [...ALL_PERMISSIONS],
        smsCredits: backendConfig.defaultSmsCredits,
        lastLoginAt: hoursAgo(4),
        lastLogoutAt: hoursAgo(3),
        totalSessionSeconds: 4210,
        passwordHash: hashPassword(backendConfig.seedDemoUser.password),
        createdAt: hoursAgo(720),
      },
      {
        id: 'usr-sub-01',
        username: 'ops.riya',
        fullName: 'Riya Kapoor',
        email: 'riya.ops@websitename.com',
        mobile: '+91 98204 51120',
        validTill: '15 Aug 2027',
        companyName: 'Finlebiz Cloud Pvt Ltd',
        contactNo: '+91 98204 51120',
        address: 'Mumbai Operations Desk',
        gstNo: 'N/A',
        role: 'SubUser',
        loginType: 'UserPortal',
        status: 'Active',
        parentUserId: 'usr-demo-01',
        permissions: ['dashboard', 'compose_sms', 'reports', 'manage_groups'],
        smsCredits: 125000,
        lastLoginAt: hoursAgo(6),
        lastLogoutAt: hoursAgo(5),
        totalSessionSeconds: 2840,
        passwordHash: hashPassword('sub12345'),
        createdAt: hoursAgo(240),
      },
    ],
    sessionLogs: [
      {
        id: 'ses-seed-01',
        userId: 'usr-super-01',
        username: backendConfig.seedSuperAdmin.username,
        fullName: 'Vikramaditya Rao',
        role: 'SuperAdmin',
        portalType: 'admin',
        ipAddress: '127.0.0.1',
        userAgent: 'Chrome / Windows 11',
        loginAt: hoursAgo(2),
        lastActiveAt: hoursAgo(1),
        logoutAt: hoursAgo(1),
        durationSeconds: 3600,
        status: 'LoggedOut',
      },
      {
        id: 'ses-seed-02',
        userId: 'usr-demo-01',
        username: backendConfig.seedDemoUser.username,
        fullName: 'Aarav Sharma',
        role: 'Admin',
        portalType: 'www',
        ipAddress: '127.0.0.1',
        userAgent: 'Edge / Windows 11',
        loginAt: hoursAgo(4),
        lastActiveAt: hoursAgo(3),
        logoutAt: hoursAgo(3),
        durationSeconds: 4210,
        status: 'LoggedOut',
      },
      {
        id: 'ses-seed-03',
        userId: 'usr-sub-01',
        username: 'ops.riya',
        fullName: 'Riya Kapoor',
        role: 'SubUser',
        portalType: 'www',
        ipAddress: '192.168.1.24',
        userAgent: 'Safari / macOS',
        loginAt: hoursAgo(6),
        lastActiveAt: hoursAgo(5),
        logoutAt: hoursAgo(5),
        durationSeconds: 2840,
        status: 'LoggedOut',
      },
    ],
    brandConfig: {
      companyName: backendConfig.defaults.companyName,
      subtitle: backendConfig.defaults.subtitle,
      headline: backendConfig.defaults.headline,
      services: [
        { id: 'srv-sms', label: backendConfig.defaults.services[0], icon: 'sms' },
        { id: 'srv-wa', label: backendConfig.defaults.services[1], icon: 'whatsapp' },
        { id: 'srv-cloud', label: backendConfig.defaults.services[2], icon: 'cloud' },
      ],
      clientsCount: backendConfig.defaults.clientsCount,
      projectsCount: backendConfig.defaults.projectsCount,
    },
    noticeBoard: {
      title: 'DLT Template Mapping – Important Update',
      summary:
        'All SMS templates must now be mapped with their respective Header (Sender) and Category (Implicit or Explicit).',
      importantBullets: [
        'Please map all existing templates immediately.',
        'Unmapped templates will not appear in the template selection box during SMS composition.',
        'Explicit templates cannot be used for sending SMS between 10:00 AM and 09:00 PM.',
      ],
      steps: [
        'Go to Manage Template.',
        'Click Edit on the required template.',
        'Select the appropriate SENDER (Header).',
        'Select the applicable Category – Implicit or Explicit.',
        'Click Save.',
      ],
      closingNote:
        'Please complete the mapping of all templates at the earliest to avoid any issues while composing or sending SMS.',
      updatedAt: hoursAgo(12),
    },
    smsCampaigns: [
      {
        id: 'sms-101',
        title: 'Transactional Alerts — FUNDBL',
        mode: 'API',
        channel: 'SMS',
        senderId: 'FUNDBL',
        recipientCount: 293717,
        deliveredCount: 258189,
        failedCount: 35525,
        pendingCount: 3,
        message: 'Your loan disbursement reference {{ref}} has been processed.',
        status: 'Delivered',
        deliveryRate: 87.9,
        createdAt: hoursAgo(1),
        createdBy: 'demo',
      },
      {
        id: 'sms-102',
        title: 'Payment Reminders — PSPAND',
        mode: 'Bulk',
        channel: 'SMS',
        senderId: 'PSPAND',
        recipientCount: 189513,
        deliveredCount: 167823,
        failedCount: 21688,
        pendingCount: 2,
        message: 'Reminder: Your scheduled EMI is due tomorrow.',
        status: 'Delivered',
        deliveryRate: 88.6,
        createdAt: hoursAgo(2),
        createdBy: 'demo',
      },
      {
        id: 'sms-103',
        title: 'OTP Security Batch — RPRFTR',
        mode: 'API',
        channel: 'SMS',
        senderId: 'RPRFTR',
        recipientCount: 14578,
        deliveredCount: 10306,
        failedCount: 4195,
        pendingCount: 77,
        message: 'Your one-time verification code is {{code}}.',
        status: 'Delivered',
        deliveryRate: 70.7,
        createdAt: hoursAgo(3),
        createdBy: 'demo',
      },
      {
        id: 'sms-104',
        title: 'Customized Notice — SWSTLN',
        mode: 'Customized',
        channel: 'SMS',
        senderId: 'SWSTLN',
        recipientCount: 12111,
        deliveredCount: 2311,
        failedCount: 9796,
        pendingCount: 4,
        message: 'Hi {{name}}, your statement {{code}} is ready.',
        status: 'Delivered',
        deliveryRate: 19.1,
        createdAt: hoursAgo(4),
        createdBy: 'demo',
      },
      {
        id: 'sms-105',
        title: 'Verification Route — ZAYLON',
        mode: 'Bulk',
        channel: 'SMS',
        senderId: 'ZAYLON',
        recipientCount: 7633,
        deliveredCount: 0,
        failedCount: 7633,
        pendingCount: 0,
        message: 'Account update alert for {{name}}.',
        status: 'Failed',
        deliveryRate: 0,
        createdAt: hoursAgo(5),
        createdBy: 'demo',
      },
      {
        id: 'sms-106',
        title: 'Salary Credit Alert — FLSLRY',
        mode: 'Compose',
        channel: 'SMS',
        senderId: 'FLSLRY',
        recipientCount: 1232,
        deliveredCount: 1114,
        failedCount: 99,
        pendingCount: 19,
        message: 'Your salary payout has been initiated.',
        status: 'Delivered',
        deliveryRate: 90.4,
        createdAt: hoursAgo(6),
        createdBy: 'demo',
      },
      {
        id: 'sms-107',
        title: 'Instant Disbursement — SLRYVB',
        mode: 'Compose',
        channel: 'SMS',
        senderId: 'SLRYVB',
        recipientCount: 239,
        deliveredCount: 223,
        failedCount: 16,
        pendingCount: 0,
        message: 'Transfer of INR {{amount}} completed.',
        status: 'Delivered',
        deliveryRate: 93.3,
        createdAt: hoursAgo(7),
        createdBy: 'demo',
      },
      {
        id: 'sms-108',
        title: 'Quick OTP — TEZRUP',
        mode: 'API',
        channel: 'SMS',
        senderId: 'TEZRUP',
        recipientCount: 156,
        deliveredCount: 141,
        failedCount: 15,
        pendingCount: 0,
        message: 'Your OTP is {{code}}. Valid for 5 minutes.',
        status: 'Delivered',
        deliveryRate: 90.4,
        createdAt: hoursAgo(8),
        createdBy: 'demo',
      },
    ],
    contactGroups: [
      {
        id: 'grp-01',
        name: 'Enterprise Billing Contacts',
        description: 'Finance & invoice notification recipients',
        contacts: [
          { name: 'Riya Kapoor', phone: '+919820451120' },
          { name: 'Vikram Nair', phone: '+919910274410' },
          { name: 'Meera Joshi', phone: '+919811409821' },
        ],
        createdAt: hoursAgo(120),
      },
      {
        id: 'grp-02',
        name: 'VIP Retail Subscribers',
        description: 'Opted-in promotional & RCS campaign audience',
        contacts: [
          { name: 'Kabir Mehta', phone: '+919765432109' },
          { name: 'Ananya Verma', phone: '+919833210455' },
        ],
        createdAt: hoursAgo(72),
      },
    ],
    entities: [
      {
        id: 'ent-01',
        entityName: 'NFPL',
        entityId: '1201159842310286',
        tmAggregator: 'N/A',
        tmDelivery: '140200000057',
        createdAt: hoursAgo(500),
      },
    ],
    blacklist: [
      {
        id: 'blk-01',
        phone: '+919800011223',
        reason: 'User opted out via STOP keyword',
        createdAt: hoursAgo(40),
      },
    ],
    templates: [
      {
        id: 'tpl-01',
        templateName: 'Loan Approval Update',
        dltTemplateId: '1707169284102938471',
        senderId: 'FUNDBL',
        category: 'Implicit',
        content: 'Dear {#var#}, your loan application {#var#} is approved.',
        createdAt: hoursAgo(200),
      },
      {
        id: 'tpl-02',
        templateName: 'Verification OTP',
        dltTemplateId: '1707169284102991204',
        senderId: 'RPRFTR',
        category: 'Implicit',
        content: 'Your one-time verification code is {#var#}. Valid for 5 minutes.',
        createdAt: hoursAgo(180),
      },
    ],
    senderIds: [
      {
        id: 'sid-01',
        senderId: 'FUNDBL',
        entityId: '1201159842310286',
        category: 'Transactional',
        purpose: 'Loan disbursement & account alerts',
        status: 'Approved',
        createdAt: hoursAgo(300),
      },
      {
        id: 'sid-02',
        senderId: 'PSPAND',
        entityId: '1201159842310286',
        category: 'Service',
        purpose: 'Payment reminders & updates',
        status: 'Approved',
        createdAt: hoursAgo(240),
      },
      {
        id: 'sid-03',
        senderId: 'RPRFTR',
        entityId: '1201159842310286',
        category: 'Transactional',
        purpose: '2FA & login verification codes',
        status: 'Approved',
        createdAt: hoursAgo(200),
      },
      {
        id: 'sid-04',
        senderId: 'PLSBRG',
        entityId: '1201159842310286',
        category: 'Service',
        purpose: 'General platform notifications',
        status: 'Approved',
        createdAt: hoursAgo(150),
      },
    ],
    clickerLinks: [
      {
        id: 'clk-01',
        title: 'Invoice Portal Shortlink',
        shortCode: 'pb.io/inv24',
        targetUrl: 'https://portal.pulsebridge.io/billing/renew',
        clicks: 4218,
        uniqueClicks: 3690,
        createdAt: hoursAgo(48),
      },
      {
        id: 'clk-02',
        title: 'WhatsApp Onboarding Guide',
        shortCode: 'pb.io/wa-start',
        targetUrl: 'https://docs.pulsebridge.io/whatsapp-setup',
        clicks: 1894,
        uniqueClicks: 1520,
        createdAt: hoursAgo(24),
      },
    ],
    apiKeys: [
      {
        id: 'key-01',
        label: 'Primary Account API Key',
        key: 'pb_live_http_9f8a21c4e7b03d12',
        type: 'HTTP',
        requestsCount: 12490,
        lastUsedAt: hoursAgo(1),
        createdAt: hoursAgo(400),
      },
      {
        id: 'key-02',
        label: 'CRM JSON Webhook Key',
        key: 'pb_live_json_4c19e882a0f7b319',
        type: 'JSON',
        requestsCount: 3820,
        lastUsedAt: hoursAgo(3),
        createdAt: hoursAgo(200),
      },
      {
        id: 'key-03',
        label: 'WooCommerce WordPress Site',
        key: 'pb_wp_plugin_7d33b19c55e2a801',
        type: 'WordPress',
        requestsCount: 642,
        lastUsedAt: hoursAgo(6),
        createdAt: hoursAgo(90),
      },
    ],
    twoFactorLogs: [
      {
        id: '2fa-01',
        phone: '+91 98204 51120',
        code: '849201',
        channel: 'SMS',
        status: 'Verified',
        createdAt: hoursAgo(1),
      },
      {
        id: '2fa-02',
        phone: '+1 415 890 3318',
        code: '310945',
        channel: 'SMS',
        status: 'Pending',
        createdAt: hoursAgo(0.5),
      },
    ],
    wordpressConfig: {
      siteUrl: 'https://shop.pulsebridge.io',
      defaultSenderId: 'FUNDBL',
      notifyOnOrder: true,
      notifyOnSignup: true,
      otpCheckout: false,
      updatedAt: hoursAgo(24),
    },
    whatsappMessages: [
      {
        id: 'wa-201',
        templateName: 'order_dispatch_update',
        recipientPhone: '+91 98204 51120',
        category: 'Utility',
        body: 'Hi Riya, your Cloud Relay setup #CR-8412 is live and verified.',
        status: 'Read',
        sentAt: hoursAgo(1),
        createdBy: 'demo',
      },
      {
        id: 'wa-202',
        templateName: 'login_security_otp',
        recipientPhone: '+1 415 890 3318',
        category: 'OTP',
        body: 'Security code 619042 requested for your PulseBridge workspace login.',
        status: 'Delivered',
        sentAt: hoursAgo(3),
        createdBy: 'demo',
      },
    ],
    cloudProjects: [
      {
        id: 'prj-301',
        name: 'Multi-Region SMS Failover Gateway',
        clientName: 'FinCore Payments',
        stack: 'Node.js · Redis · Kubernetes',
        environment: 'Production',
        progress: 100,
        updatedAt: hoursAgo(4),
        owner: 'demo',
      },
      {
        id: 'prj-302',
        name: 'WhatsApp Commerce Bot & CRM Sync',
        clientName: 'Verve Retail Group',
        stack: 'TypeScript · Express · Webhooks',
        environment: 'Staging',
        progress: 78,
        updatedAt: hoursAgo(7),
        owner: 'demo',
      },
    ],
  };
}

function migrateDb(raw: Partial<DatabaseSchema>): DatabaseSchema {
  const seed = createInitialSeed();
  const rawUsers = raw.users ?? seed.users;
  const users: UserRecord[] = rawUsers.map((u) => {
    const legacyRole = (u as { role?: string }).role;
    const normalizedRole =
      legacyRole === 'SuperAdmin' || legacyRole === 'Admin'
        ? legacyRole
        : legacyRole === 'SubUser' || legacyRole === 'Operator'
        ? 'SubUser'
        : 'Admin';

    return {
      ...u,
      mobile: u.mobile ?? '9313370539',
      validTill: u.validTill ?? '10 Oct 2027',
      companyName: u.companyName ?? 'N/A',
      contactNo: u.contactNo ?? 'N/A',
      address: u.address ?? 'N/A',
      gstNo: u.gstNo ?? 'N/A',
      role: normalizedRole,
      loginType:
        u.loginType ??
        (normalizedRole === 'SuperAdmin' ? 'Both' : 'UserPortal'),
      status: u.status ?? 'Active',
      parentUserId: u.parentUserId ?? null,
      permissions:
        Array.isArray(u.permissions) && u.permissions.length > 0
          ? u.permissions
          : [...ALL_PERMISSIONS],
      smsCredits: typeof u.smsCredits === 'number' ? u.smsCredits : backendConfig.defaultSmsCredits,
      lastLoginAt: u.lastLoginAt ?? null,
      lastLogoutAt: u.lastLogoutAt ?? null,
      totalSessionSeconds: typeof u.totalSessionSeconds === 'number' ? u.totalSessionSeconds : 0,
    };
  });

  // Ensure seeded SuperAdmin exists on migrated databases too
  if (!users.some((u) => u.role === 'SuperAdmin')) {
    users.unshift(seed.users[0]);
  }

  return {
    users,
    sessionLogs: raw.sessionLogs ?? seed.sessionLogs,
    brandConfig: raw.brandConfig ?? seed.brandConfig,
    noticeBoard: raw.noticeBoard ?? seed.noticeBoard,
    smsCampaigns: (raw.smsCampaigns ?? seed.smsCampaigns).map((c) => ({
      ...c,
      mode: c.mode ?? 'Bulk',
      deliveredCount:
        typeof c.deliveredCount === 'number'
          ? c.deliveredCount
          : c.status === 'Delivered'
          ? c.recipientCount
          : 0,
      failedCount: typeof c.failedCount === 'number' ? c.failedCount : 0,
      pendingCount:
        typeof c.pendingCount === 'number'
          ? c.pendingCount
          : c.status === 'Pending' || c.status === 'Scheduled'
          ? c.recipientCount
          : 0,
    })),
    contactGroups: raw.contactGroups ?? seed.contactGroups,
    entities: raw.entities ?? seed.entities,
    blacklist: raw.blacklist ?? seed.blacklist,
    templates: raw.templates ?? seed.templates,
    senderIds: raw.senderIds ?? seed.senderIds,
    clickerLinks: raw.clickerLinks ?? seed.clickerLinks,
    apiKeys: raw.apiKeys ?? seed.apiKeys,
    twoFactorLogs: raw.twoFactorLogs ?? seed.twoFactorLogs,
    wordpressConfig: raw.wordpressConfig ?? seed.wordpressConfig,
    whatsappMessages: raw.whatsappMessages ?? seed.whatsappMessages,
    cloudProjects: raw.cloudProjects ?? seed.cloudProjects,
  };
}

async function ensureDbFile(): Promise<DatabaseSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return migrateDb(parsed);
  } catch {
    const seed = createInitialSeed();
    await writeFileAtomic(seed);
    return seed;
  }
}

async function writeFileAtomic(data: DatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempFile, DB_FILE);
}

export async function getDb(): Promise<DatabaseSchema> {
  await writeChain;
  return ensureDbFile();
}

export async function updateDb<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const next = writeChain.then(async () => {
    const db = await ensureDbFile();
    result = await mutator(db);
    await writeFileAtomic(db);
  });
  writeChain = next.catch(() => {});
  await next;
  return result;
}
