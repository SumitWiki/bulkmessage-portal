# PulseBridge — Messaging & Cloud Portal

Full-stack TypeScript application with strictly separated `/frontend/` and `/backend/` folders, file-based JSON storage (`/backend/data/db.json`), zero-code `.env` configuration, and **completely isolated** User Portal and Admin Panel servers/subdomains.

---

## Isolated Dual-Port & Subdomain Architecture

The User Portal and Admin Panel never mix in the same UI or port:

| Portal | Local URL (Separate Port) | Custom Subdomain URL | Allowed Users |
| :--- | :--- | :--- | :--- |
| **User Portal** | `http://localhost:3000` | `https://www.website.com` | Normal Admins & Sub-Users (`demo`, `ops.riya`) |
| **Admin Panel** | `http://localhost:4000` | `https://www.admin.website.com` (or `https://admin.website.com`) | Super Admin ONLY (`superadmin`) |

- Both share `/backend/data/db.json`, so user accounts, permissions, credits, notice board updates, and live login/logout session logs stay synced in real time.
- On `http://localhost:3000` (`www.website.com`), `/api/admin/*` routes are blocked (`403`), and zero Admin links/switchers exist in the UI.
- On `http://localhost:4000` (`www.admin.website.com`), only Super Admin authentication and Admin Panel routes (`/Dashboard`, `/Users`, `/Sessions`, `/Dataset`) exist.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Terminal prints both independent URLs:
- **User Portal:** `http://localhost:3000` (`demo` / `demo1234` or Sub-User `ops.riya` / `sub12345`)
- **Admin Panel:** `http://localhost:4000` (`superadmin` / `admin1234`)

---

## Zero-Code `.env` Configuration

Edit these files directly without changing any source code:
- **`backend/.env`**: `PORT=3000`, `ADMIN_PORT=4000`, `MAIN_DOMAIN=website.com`, `WWW_SUBDOMAIN=www`, `ADMIN_SUBDOMAIN=www.admin`, `ADMIN_HOST_PREFIXES=www.admin.,admin.`, `CORS_ORIGINS`, `ALLOW_PUBLIC_SIGNUP`, branding defaults, and seed credentials.
- **`frontend/.env`**: `VITE_ADMIN_PORT=4000`, `VITE_MAIN_DOMAIN=website.com`, `VITE_WWW_SUBDOMAIN=www`, `VITE_ADMIN_SUBDOMAIN=www.admin`, `VITE_ADMIN_HOST_PREFIXES=www.admin.,admin.`, `VITE_DEFAULT_THEME`, `VITE_ALLOW_REGISTRATION`, `VITE_SESSION_HEARTBEAT_SECONDS`.
