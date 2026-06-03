import type { Request, Response, NextFunction } from "express";
import { db, usersTable, type User } from "@workspace/db";
import { eq } from "drizzle-orm";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      currentUser?: User;
    }
  }
}

export const SUPER_ADMIN_EMAIL = "josephtatepo@gmail.com";

export function isSuperAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

export function deriveRoles(user: Pick<User, "email" | "isAdmin">) {
  const isSuperAdmin = isSuperAdminEmail(user.email);
  return {
    isSuperAdmin,
    isAdmin: isSuperAdmin || user.isAdmin,
  };
}

async function loadSessionUser(req: Request): Promise<User | null> {
  const userId = req.session.userId;
  if (!userId) return null;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  return user ?? null;
}

/**
 * Optional auth: populates req.currentUser when a valid session exists,
 * but never rejects the request. Use for endpoints with visibility rules
 * that differ for owners/admins vs. the public.
 */
export async function attachUser(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await loadSessionUser(req);
  if (user) req.currentUser = user;
  next();
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await loadSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  req.currentUser = user;
  next();
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await loadSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  if (!deriveRoles(user).isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  req.currentUser = user;
  next();
}

export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await loadSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  if (!deriveRoles(user).isSuperAdmin) {
    res.status(403).json({ error: "Super admin access required" });
    return;
  }
  req.currentUser = user;
  next();
}
