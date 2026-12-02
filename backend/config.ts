import dotenv from 'dotenv';
import path from 'node:path';

// Load backend/.env first, then fallback to root .env without overwriting
dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const rawAdminPort = process.env.ADMIN_PORT !== undefined ? process.env.ADMIN_PORT.trim() : '4000';
const parsedAdminPort = rawAdminPort ? Number(rawAdminPort) : null;

export const backendConfig = {
  port: Number(process.env.PORT) || 3000,
  adminPort:
    parsedAdminPort && Number.isFinite(parsedAdminPort) ? parsedAdminPort : null,
  nodeEnv: process.env.NODE_ENV || 'development',
  dbFile: path.resolve(
    process.cwd(),
    process.env.DB_FILE || 'backend/data/db.json'
  ),
  authSecret:
    process.env.AUTH_SECRET || 'pulsebridge-local-dev-signing-key-2026',
  tokenTtlHours: Math.max(1, Number(process.env.TOKEN_TTL_HOURS) || 168),
  mainDomain: process.env.MAIN_DOMAIN || 'website.com',
  adminSubdomain: (process.env.ADMIN_SUBDOMAIN || 'www.admin').toLowerCase(),
  wwwSubdomain: (process.env.WWW_SUBDOMAIN || 'www').toLowerCase(),
  adminHostPrefixes: (process.env.ADMIN_HOST_PREFIXES || 'www.admin.,admin.')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  allowPublicSignup: process.env.ALLOW_PUBLIC_SIGNUP !== 'false',
  defaultSmsCredits: Number(process.env.DEFAULT_SMS_CREDITS) || 1574779,
  defaults: {
    companyName: process.env.DEFAULT_COMPANY_NAME || 'PulseBridge',
    subtitle: process.env.DEFAULT_SUBTITLE || 'CLOUD SOLUTIONS',
    headline: process.env.DEFAULT_HEADLINE || 'Empowering Communication.',
    services: [
      process.env.DEFAULT_SERVICE_1 || 'Bulk SMS & RCS',
      process.env.DEFAULT_SERVICE_2 || 'WhatsApp Business',
      process.env.DEFAULT_SERVICE_3 || 'Web & Cloud Solutions',
    ],
    clientsCount: process.env.DEFAULT_CLIENTS_COUNT || '2000+',
    projectsCount: process.env.DEFAULT_PROJECTS_COUNT || '5000+',
  },
  seedSuperAdmin: {
    username: process.env.SUPER_ADMIN_USERNAME || 'superadmin',
    password: process.env.SUPER_ADMIN_PASSWORD || 'admin1234',
    email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@website.com',
  },
  seedDemoUser: {
    username: process.env.DEMO_USERNAME || 'demo',
    password: process.env.DEMO_PASSWORD || 'demo1234',
  },
};
