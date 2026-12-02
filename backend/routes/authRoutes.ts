import crypto from 'node:crypto';
import { Router, type Request } from 'express';
import {
  type AuthenticatedRequest,
  createAuthToken,
  hashPassword,
  requireAuth,
  toPublicUser,
  verifyPassword,
} from '../auth.ts';
import { backendConfig } from '../config.ts';
import { getDb, updateDb } from '../db.ts';
import type { SessionLogRecord, UserRecord } from '../types.ts';

export const authRouter = Router();

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

function formatUserAgent(req: Request): string {
  const ua = req.headers['user-agent'];
  if (typeof ua !== 'string' || !ua.trim()) return 'Web Browser';
  return ua.slice(0, 140);
}

authRouter.post('/login', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { username, password, agreedToTerms } = req.body ?? {};
    // Portal mode is strictly determined by the server port / subdomain host, never spoofable by client payload
    const targetPortal: 'www' | 'admin' = req.portalMode === 'admin' ? 'admin' : 'www';

    if (!agreedToTerms) {
      res.status(400).json({ error: 'Please agree to the Terms & Conditions to sign in.' });
      return;
    }

    if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const normalized = username.trim().toLowerCase();
    const db = await getDb();
    const user = db.users.find(
      (u) => u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    if (user.status !== 'Active') {
      res.status(403).json({
        error: 'This account is suspended. Please contact your Super Admin.',
      });
      return;
    }

    if (targetPortal === 'admin') {
      if (user.loginType === 'UserPortal' || user.role !== 'SuperAdmin') {
        res.status(403).json({
          error: `Account "${user.username}" is not authorized for the Admin Panel (${backendConfig.adminSubdomain}.${backendConfig.mainDomain}). Sign in at ${backendConfig.wwwSubdomain}.${backendConfig.mainDomain}.`,
        });
        return;
      }
    }

    if (targetPortal === 'www' && user.loginType === 'AdminConsole') {
      res.status(403).json({
        error: `Account "${user.username}" is configured for Admin Panel (${backendConfig.adminSubdomain}.${backendConfig.mainDomain}) only.`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const sessionId = `ses-${crypto.randomUUID().slice(0, 8)}`;
    const ipAddress = extractClientIp(req);
    const userAgent = formatUserAgent(req);

    const updatedUser = await updateDb((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (!target) return null;

      target.lastLoginAt = nowIso;

      const sessionLog: SessionLogRecord = {
        id: sessionId,
        userId: target.id,
        username: target.username,
        fullName: target.fullName,
        role: target.role,
        portalType: targetPortal,
        ipAddress,
        userAgent,
        loginAt: nowIso,
        lastActiveAt: nowIso,
        logoutAt: null,
        durationSeconds: 0,
        status: 'Active',
      };

      draft.sessionLogs.unshift(sessionLog);
      if (draft.sessionLogs.length > 500) {
        draft.sessionLogs = draft.sessionLogs.slice(0, 500);
      }

      return toPublicUser(target);
    });

    if (!updatedUser) {
      res.status(500).json({ error: 'Unable to initialize session.' });
      return;
    }

    const token = createAuthToken(user, sessionId, targetPortal);
    res.json({
      token,
      user: updatedUser,
      sessionId,
      portalType: targetPortal,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.portalMode === 'admin') {
      res.status(403).json({
        error: 'Public registration is disabled on the Admin Panel.',
      });
      return;
    }

    if (!backendConfig.allowPublicSignup) {
      res.status(403).json({
        error: 'Public registration is disabled. Ask your Super Admin to create an account.',
      });
      return;
    }

    const { username, fullName, email, password, agreedToTerms } = req.body ?? {};

    if (!agreedToTerms) {
      res.status(400).json({ error: 'Please agree to the Terms & Conditions to create an account.' });
      return;
    }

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
        error: 'Provide a valid full name, email, username (3+ chars), and password (6+ chars).',
      });
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const nowIso = new Date().toISOString();
    const sessionId = `ses-${crypto.randomUUID().slice(0, 8)}`;
    const ipAddress = extractClientIp(req);
    const userAgent = formatUserAgent(req);

    const createdUser = await updateDb((db) => {
      const exists = db.users.some(
        (u) =>
          u.username.toLowerCase() === cleanUsername.toLowerCase() ||
          u.email.toLowerCase() === cleanEmail
      );
      if (exists) {
        return null;
      }

      const newUser: UserRecord = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        username: cleanUsername,
        fullName: fullName.trim(),
        email: cleanEmail,
        mobile: 'N/A',
        validTill: '10 Oct 2027',
        companyName: 'N/A',
        contactNo: 'N/A',
        address: 'N/A',
        gstNo: 'N/A',
        role: 'SubUser',
        loginType: 'UserPortal',
        status: 'Active',
        parentUserId: 'usr-super-01',
        permissions: ['dashboard', 'compose_sms', 'reports', 'manage_groups'],
        smsCredits: 10000,
        lastLoginAt: nowIso,
        lastLogoutAt: null,
        totalSessionSeconds: 0,
        passwordHash: hashPassword(password),
        createdAt: nowIso,
      };
      db.users.push(newUser);
      db.sessionLogs.unshift({
        id: sessionId,
        userId: newUser.id,
        username: newUser.username,
        fullName: newUser.fullName,
        role: newUser.role,
        portalType: 'www',
        ipAddress,
        userAgent,
        loginAt: nowIso,
        lastActiveAt: nowIso,
        logoutAt: null,
        durationSeconds: 0,
        status: 'Active',
      });
      return newUser;
    });

    if (!createdUser) {
      res.status(409).json({ error: 'An account with that username or email already exists.' });
      return;
    }

    const token = createAuthToken(createdUser, sessionId, 'www');
    res.status(201).json({
      token,
      user: toPublicUser(createdUser),
      sessionId,
      portalType: 'www',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/heartbeat', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const sid = req.authSessionId;
    if (!sid) {
      res.json({ ok: true, durationSeconds: 0 });
      return;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const updated = await updateDb((db) => {
      const session = db.sessionLogs.find((s) => s.id === sid && s.status === 'Active');
      if (!session) return null;
      session.lastActiveAt = nowIso;
      const loginMs = Date.parse(session.loginAt) || nowMs;
      session.durationSeconds = Math.max(0, Math.floor((nowMs - loginMs) / 1000));
      return {
        ok: true,
        lastActiveAt: session.lastActiveAt,
        durationSeconds: session.durationSeconds,
      };
    });

    res.json(updated ?? { ok: true, durationSeconds: 0 });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const sid = req.authSessionId;
    const userId = req.authUser?.id;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const outcome = await updateDb((db) => {
      let durationSeconds = 0;
      if (sid) {
        const session = db.sessionLogs.find((s) => s.id === sid);
        if (session && session.status === 'Active') {
          const loginMs = Date.parse(session.loginAt) || nowMs;
          durationSeconds = Math.max(0, Math.floor((nowMs - loginMs) / 1000));
          session.status = 'LoggedOut';
          session.lastActiveAt = nowIso;
          session.logoutAt = nowIso;
          session.durationSeconds = durationSeconds;
        }
      }

      if (userId) {
        const user = db.users.find((u) => u.id === userId);
        if (user) {
          user.lastLogoutAt = nowIso;
          user.totalSessionSeconds = (user.totalSessionSeconds ?? 0) + durationSeconds;
        }
      }

      return { ok: true, logoutAt: nowIso, durationSeconds };
    });

    res.json(outcome);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const { username, email, newPassword } = req.body ?? {};

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      res.status(400).json({
        error: 'Enter your username, registered email, and a new password (6+ characters).',
      });
      return;
    }

    const targetUsername = username.trim().toLowerCase();
    const targetEmail = email.trim().toLowerCase();

    const updated = await updateDb((db) => {
      const user = db.users.find(
        (u) =>
          u.username.toLowerCase() === targetUsername &&
          u.email.toLowerCase() === targetEmail
      );
      if (!user) return false;
      user.passwordHash = hashPassword(newPassword);
      return true;
    });

    if (!updated) {
      res.status(404).json({
        error: 'No account matched that username and email combination.',
      });
      return;
    }

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.authUser,
    sessionId: req.authSessionId ?? null,
    portalType: req.authPortalType ?? 'www',
  });
});

authRouter.put('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const {
      fullName,
      email,
      mobile,
      companyName,
      contactNo,
      address,
      gstNo,
      currentPassword,
      newPassword,
    } = req.body ?? {};

    if (typeof fullName === 'string' && !fullName.trim()) {
      res.status(400).json({ error: 'Full name cannot be empty.' });
      return;
    }
    if (typeof email === 'string' && !email.includes('@')) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }

    const result = await updateDb<
      | { ok: true; user: ReturnType<typeof toPublicUser> }
      | { ok: false; error: string; status: number }
    >((db) => {
      const user = db.users.find((u) => u.id === req.authUser?.id);
      if (!user) return { ok: false, error: 'User not found', status: 404 };

      if (typeof newPassword === 'string' && newPassword.length > 0) {
        if (newPassword.length < 6) {
          return {
            ok: false,
            error: 'New password must be at least 6 characters.',
            status: 400,
          };
        }
        if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, user.passwordHash)) {
          return {
            ok: false,
            error: 'Current password is incorrect.',
            status: 400,
          };
        }
        user.passwordHash = hashPassword(newPassword);
      }

      if (typeof fullName === 'string' && fullName.trim()) {
        user.fullName = fullName.trim();
      }
      if (typeof email === 'string' && email.includes('@')) {
        user.email = email.trim().toLowerCase();
      }
      if (typeof mobile === 'string') {
        user.mobile = mobile.trim() || 'N/A';
      }
      if (typeof companyName === 'string') {
        user.companyName = companyName.trim() || 'N/A';
      }
      if (typeof contactNo === 'string') {
        user.contactNo = contactNo.trim() || 'N/A';
      }
      if (typeof address === 'string') {
        user.address = address.trim() || 'N/A';
      }
      if (typeof gstNo === 'string') {
        user.gstNo = gstNo.trim() || 'N/A';
      }

      return { ok: true, user: toPublicUser(user) };
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.json({ user: result.user });
  } catch (err) {
    next(err);
  }
});
