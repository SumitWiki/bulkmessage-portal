import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthenticatedRequest } from './auth.ts';
import { backendConfig } from './config.ts';
import { getDb } from './db.ts';
import { adminRouter } from './routes/adminRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { brandRouter } from './routes/brandRoutes.ts';
import { dashboardRouter } from './routes/dashboardRoutes.ts';
import { publicApiRouter } from './routes/publicApiRoutes.ts';

export type PortalScope = 'host' | 'admin';

function resolveRequestPortal(req: Request, scope: PortalScope): 'www' | 'admin' {
  if (scope === 'admin') return 'admin';
  const rawHost = String(
    req.headers['x-forwarded-host'] || req.headers.host || ''
  ).toLowerCase();
  const hostname = rawHost.split(':')[0];
  if (
    hostname === 'admin.localhost' ||
    backendConfig.adminHostPrefixes.some((prefix) => hostname.startsWith(prefix))
  ) {
    return 'admin';
  }
  return 'www';
}

export function createBackendApp(portalScope: PortalScope = 'host') {
  const app = express();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Attach portal mode derived strictly from server port or subdomain host
  app.use((req: AuthenticatedRequest, _res, next) => {
    req.portalMode = resolveRequestPortal(req, portalScope);
    next();
  });

  // Subdomain & dual-port CORS support driven by backend/.env
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = new Set([
      ...backendConfig.corsOrigins,
      `https://${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}`,
      `https://${backendConfig.adminSubdomain}.${backendConfig.mainDomain}`,
      `http://${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}`,
      `http://${backendConfig.adminSubdomain}.${backendConfig.mainDomain}`,
      `http://localhost:${backendConfig.port}`,
      ...(backendConfig.adminPort
        ? [`http://localhost:${backendConfig.adminPort}`]
        : []),
    ]);

    if (
      origin &&
      (allowedOrigins.has(origin) ||
        origin.endsWith(`.${backendConfig.mainDomain}`))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (req: AuthenticatedRequest, res) => {
    res.json({
      status: 'ok',
      portal: req.portalMode ?? 'www',
      timestamp: new Date().toISOString(),
    });
  });

  // Public runtime configuration synced from backend/.env + active DB brand
  app.get('/api/config', async (req: AuthenticatedRequest, res, next) => {
    try {
      const db = await getDb();
      const detectedPortal = req.portalMode ?? 'www';

      res.json({
        mainDomain: backendConfig.mainDomain,
        adminSubdomain: backendConfig.adminSubdomain,
        wwwSubdomain: backendConfig.wwwSubdomain,
        adminHost: `${backendConfig.adminSubdomain}.${backendConfig.mainDomain}`,
        wwwHost: `${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}`,
        adminPort: backendConfig.adminPort,
        allowPublicSignup: backendConfig.allowPublicSignup,
        detectedPortal,
        brandConfig: db.brandConfig,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/download-zip', (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'public', 'pulsebridge-project.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project zip archive not found.' });
      return;
    }
    res.download(zipPath, 'pulsebridge-project.zip');
  });

  app.use('/api/v1', publicApiRouter);
  app.use('/api/brand', brandRouter);
  app.use('/api/auth', authRouter);

  // Strict Backend Isolation: Admin Console endpoints ONLY accessible on Admin Port / Admin Subdomain
  app.use(
    '/api/admin',
    (req: AuthenticatedRequest, res, next) => {
      if (req.portalMode !== 'admin') {
        res.status(403).json({
          error:
            'Admin Console API is only accessible on the dedicated Admin Panel port or subdomain.',
        });
        return;
      }
      next();
    },
    adminRouter
  );

  app.use('/api', dashboardRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message =
      err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: message });
  });

  return app;
}
