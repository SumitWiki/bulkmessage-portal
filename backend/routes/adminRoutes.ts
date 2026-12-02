import crypto from 'node:crypto';
import { Router } from 'express';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  requireSuperAdmin,
  toPublicUser,
} from '../auth.ts';
import { backendConfig } from '../config.ts';
import { getDb, updateDb } from '../db.ts';
import {
  ALL_PERMISSIONS,
  type AccountStatus,
  type LoginType,
  type PermissionKey,
  type SessionLogRecord,
  type UserRecord,
  type UserRole,
} from '../types.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireSuperAdmin);

function normalizePermissions(raw: unknown): PermissionKey[] {
  if (!Array.isArray(raw)) return ['dashboard', 'compose_sms', 'reports'];
  const validSet = new Set<PermissionKey>(ALL_PERMISSIONS);
  const filtered = raw.filter(
    (p): p is PermissionKey => typeof p === 'string' && validSet.has(p as PermissionKey)
  );
  if (!filtered.includes('dashboard')) {
    filtered.unshift('dashboard');
  }
  return Array.from(new Set(filtered));
}

function withLiveSessionDuration(session: SessionLogRecord): SessionLogRecord {
  if (session.status !== 'Active') return session;
  const loginMs = Date.parse(session.loginAt);
  if (!Number.isFinite(loginMs)) return session;
  const elapsed = Math.max(0, Math.floor((Date.now() - loginMs) / 1000));
  return {
    ...session,
    durationSeconds: Math.max(session.durationSeconds, elapsed),
  };
}

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const db = await getDb();
    const liveSessions = db.sessionLogs.map(withLiveSessionDuration);
    const activeSessions = liveSessions.filter((s) => s.status === 'Active');

    res.json({
      stats: {
        totalUsers: db.users.length,
        superAdmins: db.users.filter((u) => u.role === 'SuperAdmin').length,
        admins: db.users.filter((u) => u.role === 'Admin').length,
        subUsers: db.users.filter((u) => u.role === 'SubUser').length,
        activeUsers: db.users.filter((u) => u.status === 'Active').length,
        suspendedUsers: db.users.filter((u) => u.status === 'Suspended').length,
        activeSessions: activeSessions.length,
        totalSessionLogs: liveSessions.length,
        totalSmsCredits: db.users.reduce((sum, u) => sum + (u.smsCredits ?? 0), 0),
        totalCampaigns: db.smsCampaigns.length,
        totalEntities: db.entities.length,
        totalTemplates: db.templates.length,
        totalWhatsapp: db.whatsappMessages.length,
        totalProjects: db.cloudProjects.length,
      },
      domainConfig: {
        mainDomain: backendConfig.mainDomain,
        adminSubdomain: backendConfig.adminSubdomain,
        wwwSubdomain: backendConfig.wwwSubdomain,
        adminHost: `${backendConfig.adminSubdomain}.${backendConfig.mainDomain}`,
        wwwHost: `${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}`,
        allowPublicSignup: backendConfig.allowPublicSignup,
      },
      recentSessions: liveSessions.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const db = await getDb();
    const activeByUser = new Map<string, SessionLogRecord>();
    for (const ses of db.sessionLogs) {
      if (ses.status === 'Active' && !activeByUser.has(ses.userId)) {
        activeByUser.set(ses.userId, withLiveSessionDuration(ses));
      }
    }

    const users = db.users
      .map((u) => ({
        ...toPublicUser(u),
        activeSession: activeByUser.get(u.id) ?? null,
      }))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    res.json(users);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/users', async (req: AuthenticatedRequest, res, next) => {
  try {
    const {
      username,
      fullName,
      email,
      password,
      mobile,
      companyName,
      validTill,
      role,
      loginType,
      status,
      smsCredits,
      permissions,
    } = req.body ?? {};

    if (
      typeof username !== 'string' ||
      username.trim().length < 3 ||
      typeof fullName !== 'string' ||
      !fullName.trim() ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({
        error: 'Username (3+ chars), full name, valid email, and password (6+ chars) are required.',
      });
      return;
    }

    const parsedRole: UserRole =
      role === 'SuperAdmin' || role === 'Admin' ? role : 'SubUser';
    const parsedLoginType: LoginType =
      loginType === 'AdminConsole' || loginType === 'Both'
        ? loginType
        : 'UserPortal';
    const parsedStatus: AccountStatus = status === 'Suspended' ? 'Suspended' : 'Active';
    const parsedCredits = Math.max(0, Number(smsCredits) || 0);
    const parsedPermissions =
      parsedRole === 'SuperAdmin'
        ? [...ALL_PERMISSIONS]
        : normalizePermissions(permissions);

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    const result = await updateDb<
      | { ok: true; user: ReturnType<typeof toPublicUser> }
      | { ok: false; error: string; status: number }
    >((db) => {
      const exists = db.users.some(
        (u) =>
          u.username.toLowerCase() === cleanUsername.toLowerCase() ||
          u.email.toLowerCase() === cleanEmail
      );
      if (exists) {
        return {
          ok: false,
          error: 'An account with this username or email already exists.',
          status: 409,
        };
      }

      const record: UserRecord = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        username: cleanUsername,
        fullName: fullName.trim(),
        email: cleanEmail,
        mobile: typeof mobile === 'string' && mobile.trim() ? mobile.trim() : 'N/A',
        validTill:
          typeof validTill === 'string' && validTill.trim()
            ? validTill.trim()
            : '10 Oct 2027',
        companyName:
          typeof companyName === 'string' && companyName.trim()
            ? companyName.trim()
            : 'N/A',
        contactNo:
          typeof mobile === 'string' && mobile.trim() ? mobile.trim() : 'N/A',
        address: 'N/A',
        gstNo: 'N/A',
        role: parsedRole,
        loginType: parsedLoginType,
        status: parsedStatus,
        parentUserId: req.authUser?.id ?? 'usr-super-01',
        permissions: parsedPermissions,
        smsCredits: parsedCredits,
        lastLoginAt: null,
        lastLogoutAt: null,
        totalSessionSeconds: 0,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };

      db.users.unshift(record);
      return { ok: true, user: toPublicUser(record) };
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json(result.user);
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/users/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { id } = req.params;
    const {
      fullName,
      email,
      mobile,
      companyName,
      validTill,
      role,
      loginType,
      status,
      smsCredits,
      permissions,
      newPassword,
    } = req.body ?? {};

    const result = await updateDb<
      | { ok: true; user: ReturnType<typeof toPublicUser> }
      | { ok: false; error: string; status: number }
    >((db) => {
      const target = db.users.find((u) => u.id === id);
      if (!target) {
        return { ok: false, error: 'User account not found.', status: 404 };
      }

      if (target.id === req.authUser?.id) {
        if (status === 'Suspended') {
          return {
            ok: false,
            error: 'You cannot suspend your own active Super Admin account.',
            status: 400,
          };
        }
        if (role && role !== 'SuperAdmin') {
          return {
            ok: false,
            error: 'You cannot downgrade your own Super Admin role.',
            status: 400,
          };
        }
      }

      if (typeof fullName === 'string' && fullName.trim()) {
        target.fullName = fullName.trim();
      }
      if (typeof email === 'string' && email.includes('@')) {
        target.email = email.trim().toLowerCase();
      }
      if (typeof mobile === 'string') {
        target.mobile = mobile.trim() || 'N/A';
      }
      if (typeof companyName === 'string') {
        target.companyName = companyName.trim() || 'N/A';
      }
      if (typeof validTill === 'string' && validTill.trim()) {
        target.validTill = validTill.trim();
      }
      if (role === 'SuperAdmin' || role === 'Admin' || role === 'SubUser') {
        target.role = role;
      }
      if (
        loginType === 'UserPortal' ||
        loginType === 'AdminConsole' ||
        loginType === 'Both'
      ) {
        target.loginType = loginType;
      }
      if (status === 'Active' || status === 'Suspended') {
        target.status = status;
        if (status === 'Suspended') {
          const nowIso = new Date().toISOString();
          for (const ses of db.sessionLogs) {
            if (ses.userId === target.id && ses.status === 'Active') {
              const loginMs = Date.parse(ses.loginAt) || Date.now();
              ses.durationSeconds = Math.max(0, Math.floor((Date.now() - loginMs) / 1000));
              ses.status = 'Revoked';
              ses.logoutAt = nowIso;
              ses.lastActiveAt = nowIso;
            }
          }
        }
      }
      if (smsCredits !== undefined && Number.isFinite(Number(smsCredits))) {
        target.smsCredits = Math.max(0, Number(smsCredits));
      }
      if (target.role === 'SuperAdmin') {
        target.permissions = [...ALL_PERMISSIONS];
      } else if (permissions !== undefined) {
        target.permissions = normalizePermissions(permissions);
      }
      if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
        if (newPassword.trim().length < 6) {
          return {
            ok: false,
            error: 'New password must be at least 6 characters.',
            status: 400,
          };
        }
        target.passwordHash = hashPassword(newPassword.trim());
      }

      return { ok: true, user: toPublicUser(target) };
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.json(result.user);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/users/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.authUser?.id) {
      res.status(400).json({ error: 'Cannot delete your currently signed-in account.' });
      return;
    }

    const deleted = await updateDb((db) => {
      const idx = db.users.findIndex((u) => u.id === id);
      if (idx === -1) return false;
      db.users.splice(idx, 1);
      const nowIso = new Date().toISOString();
      for (const ses of db.sessionLogs) {
        if (ses.userId === id && ses.status === 'Active') {
          ses.status = 'Revoked';
          ses.logoutAt = nowIso;
          ses.lastActiveAt = nowIso;
        }
      }
      return true;
    });

    if (!deleted) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/sessions', async (req, res, next) => {
  try {
    const db = await getDb();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'All';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const list = db.sessionLogs
      .map(withLiveSessionDuration)
      .filter((s) => {
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (
          q &&
          !s.username.toLowerCase().includes(q) &&
          !s.fullName.toLowerCase().includes(q) &&
          !s.ipAddress.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.loginAt) - Date.parse(a.loginAt));

    res.json(list);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/sessions/:id/revoke', async (req, res, next) => {
  try {
    const { id } = req.params;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const updated = await updateDb((db) => {
      const session = db.sessionLogs.find((s) => s.id === id);
      if (!session) return null;
      if (session.status === 'Active') {
        const loginMs = Date.parse(session.loginAt) || nowMs;
        const elapsed = Math.max(0, Math.floor((nowMs - loginMs) / 1000));
        session.status = 'Revoked';
        session.logoutAt = nowIso;
        session.lastActiveAt = nowIso;
        session.durationSeconds = elapsed;

        const user = db.users.find((u) => u.id === session.userId);
        if (user) {
          user.lastLogoutAt = nowIso;
          user.totalSessionSeconds = (user.totalSessionSeconds ?? 0) + elapsed;
        }
      }
      return session;
    });

    if (!updated) {
      res.status(404).json({ error: 'Session record not found.' });
      return;
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/dataset', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json({
      brandConfig: db.brandConfig,
      noticeBoard: db.noticeBoard,
      counts: {
        users: db.users.length,
        sessionLogs: db.sessionLogs.length,
        smsCampaigns: db.smsCampaigns.length,
        contactGroups: db.contactGroups.length,
        entities: db.entities.length,
        blacklist: db.blacklist.length,
        templates: db.templates.length,
        senderIds: db.senderIds.length,
        clickerLinks: db.clickerLinks.length,
        apiKeys: db.apiKeys.length,
        twoFactorLogs: db.twoFactorLogs.length,
        whatsappMessages: db.whatsappMessages.length,
        cloudProjects: db.cloudProjects.length,
      },
    });
  } catch (err) {
    next(err);
  }
});
