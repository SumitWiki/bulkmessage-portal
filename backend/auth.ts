import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { backendConfig } from './config.ts';
import { getDb } from './db.ts';
import type { PermissionKey, PublicUser, UserRecord } from './types.ts';

export interface AuthenticatedRequest extends Request {
  portalMode?: 'www' | 'admin';
  authUser?: PublicUser;
  authSessionId?: string;
  authPortalType?: 'www' | 'admin';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  return rest;
}

export interface TokenPayload {
  sub: string;
  username: string;
  sid?: string;
  portal?: 'www' | 'admin';
  exp: number;
}

export function createAuthToken(
  user: UserRecord,
  sessionId?: string,
  portalType: 'www' | 'admin' = 'www'
): string {
  const payload: TokenPayload = {
    sub: user.id,
    username: user.username,
    sid: sessionId,
    portal: portalType,
    exp: Date.now() + backendConfig.tokenTtlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', backendConfig.authSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = crypto
    .createHmac('sha256', backendConfig.authSecret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as TokenPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  if (payload.portal && req.portalMode && payload.portal !== req.portalMode) {
    res.status(401).json({
      error: 'This session belongs to a different portal. Please sign in here.',
    });
    return;
  }

  const db = await getDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  if (user.status !== 'Active') {
    res.status(403).json({
      error: 'Account suspended. Contact your Super Admin for access.',
    });
    return;
  }

  if (payload.sid) {
    const session = db.sessionLogs.find((s) => s.id === payload.sid);
    if (session && session.status !== 'Active') {
      res.status(401).json({
        error:
          session.status === 'Revoked'
            ? 'Your session was ended by Super Admin. Please sign in again.'
            : 'Session logged out. Please sign in again.',
      });
      return;
    }
  }

  req.authUser = toPublicUser(user);
  req.authSessionId = payload.sid;
  req.authPortalType = payload.portal ?? 'www';
  next();
}

export function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser || req.authUser.role !== 'SuperAdmin') {
    res.status(403).json({
      error: 'Super Admin privileges are required to access the Admin Console.',
    });
    return;
  }
  next();
}

export function requirePermission(permission: PermissionKey) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.authUser;
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (user.role === 'SuperAdmin' || user.permissions.includes(permission)) {
      next();
      return;
    }
    res.status(403).json({
      error: `Permission "${permission}" is required for this module. Ask your Super Admin to enable it.`,
    });
  };
}
