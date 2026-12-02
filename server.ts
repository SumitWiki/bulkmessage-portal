import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backendConfig } from './backend/config.ts';
import { createBackendApp } from './backend/app.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = backendConfig.port;
const ADMIN_PORT = backendConfig.adminPort;
const isProduction = backendConfig.nodeEnv === 'production';

async function attachFrontend(
  app: ReturnType<typeof createBackendApp>,
  viteMiddleware: express.RequestHandler | null
) {
  if (viteMiddleware) {
    app.use(viteMiddleware);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }
}

async function startServer() {
  let viteMiddleware: express.RequestHandler | null = null;
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteMiddleware = vite.middlewares;
  }

  // Primary User Portal (www.website.com / localhost:3000)
  // Also auto-detects www.admin.* or admin.* Host headers behind reverse proxy
  const userPortalApp = createBackendApp('host');
  await attachFrontend(userPortalApp, viteMiddleware);

  userPortalApp.listen(PORT, '0.0.0.0', () => {
    console.log(
      `User Portal  (${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}):  http://localhost:${PORT}`
    );
  });

  // Dedicated Admin Panel Port (www.admin.website.com / localhost:4000)
  if (ADMIN_PORT && ADMIN_PORT !== PORT) {
    const adminPortalApp = createBackendApp('admin');
    await attachFrontend(adminPortalApp, viteMiddleware);

    const adminServer = adminPortalApp.listen(ADMIN_PORT, '0.0.0.0', () => {
      console.log(
        `Admin Panel  (${backendConfig.adminSubdomain}.${backendConfig.mainDomain}): http://localhost:${ADMIN_PORT}`
      );
    });
    adminServer.on('error', (err) => {
      console.warn(
        `Admin port ${ADMIN_PORT} could not bind (${err.message}). Subdomain routing still active on port ${PORT}.`
      );
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
