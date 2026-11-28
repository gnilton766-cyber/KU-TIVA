import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { eq, and } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { developerApplications, users } from '../db/schema.ts';

export type DbUser = typeof users.$inferSelect;

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
}

const DEFAULT_INITIAL_ADMIN_EMAIL = 'gnilton766@gmail.com';

function slugifyName(name: string, uid: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const suffix = uid.slice(0, 6).toLowerCase();
  return `${base || 'membro'}-${suffix}`;
}

export async function syncFirebaseUserToDb(decoded: DecodedIdToken): Promise<DbUser> {
  const email = (decoded.email || '').toLowerCase();
  const displayName = decoded.name || (email ? email.split('@')[0] : 'Membro KU TIVA');
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || DEFAULT_INITIAL_ADMIN_EMAIL).toLowerCase();

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    let nextRole = current.role;

    if (email && email === adminEmail && current.role !== 'admin') {
      nextRole = 'admin';
    } else if (current.role === 'visitor' && email) {
      const approvedApp = await db
        .select()
        .from(developerApplications)
        .where(
          and(
            eq(developerApplications.email, email),
            eq(developerApplications.status, 'approved')
          )
        )
        .limit(1);
      if (approvedApp.length > 0) {
        nextRole = 'developer';
      }
    }

    if (nextRole !== current.role || (email && current.email !== email)) {
      const updated = await db
        .update(users)
        .set({
          role: nextRole,
          email: email || current.email,
        })
        .where(eq(users.id, current.id))
        .returning();
      return updated[0];
    }

    return current;
  }

  let initialRole: 'visitor' | 'developer' | 'admin' = 'visitor';
  if (email && email === adminEmail) {
    initialRole = 'admin';
  } else if (email) {
    const approvedApp = await db
      .select()
      .from(developerApplications)
      .where(
        and(
          eq(developerApplications.email, email),
          eq(developerApplications.status, 'approved')
        )
      )
      .limit(1);
    if (approvedApp.length > 0) {
      initialRole = 'developer';
    }
  }

  const slug = slugifyName(displayName, decoded.uid);

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email: email || `${decoded.uid}@kutiva.local`,
      name: displayName,
      slug,
      role: initialRole,
      avatarUrl: decoded.picture || null,
      location: 'Moçambique',
      skills: [],
      isDemo: false,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${decoded.uid}@kutiva.local`,
      },
    })
    .returning();

  return inserted[0];
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    return next();
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUserToDb(decoded);
  } catch (err) {
    console.warn('Optional auth token ignored:', (err as Error).message);
  }

  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Autenticação necessária. Inicie sessão primeiro.' });
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    return res.status(401).json({ error: 'Token de sessão inválido.' });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUserToDb(decoded);
    next();
  } catch (err) {
    console.error('Firebase token verification failed:', err);
    return res.status(401).json({ error: 'Sessão expirada ou inválida. Inicie sessão novamente.' });
  }
};

export const requireDeveloper = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }
  if (req.dbUser.role !== 'developer' && req.dbUser.role !== 'admin') {
    return res.status(403).json({
      error: 'Acesso restrito a desenvolvedores aprovados ou administradores.',
    });
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }
  if (req.dbUser.role !== 'admin') {
    return res.status(403).json({
      error: 'Acesso restrito a administradores da KU TIVA.',
    });
  }
  next();
};
