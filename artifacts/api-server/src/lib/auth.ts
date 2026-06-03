import type { Request, Response, NextFunction } from "express";
import { db, usersTable, MEMBER_ROLES, type User, type MemberRole } from "@workspace/db";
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

// Member tiers that may browse the anonymized prospect pool's full scouting
// intel (skill matrix + film room). Parents only see their own players.
export const SCOUT_ROLES: readonly MemberRole[] = ["coach", "trainer", "agent"];

export function isSuperAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

/** Coerce an arbitrary stored value into a valid member role (defaults to parent). */
export function normalizeRole(value: unknown): MemberRole {
  return MEMBER_ROLES.includes(value as MemberRole)
    ? (value as MemberRole)
    : "parent";
}

export function deriveRoles(user: Pick<User, "email" | "isAdmin" | "role">) {
  const isSuperAdmin = isSuperAdminEmail(user.email);
  const isAdmin = isSuperAdmin || user.isAdmin;
  const role = normalizeRole(user.role);
  return {
    isSuperAdmin,
    isAdmin,
    role,
    // Admins are implicitly scouts; otherwise the tier must be a scout role.
    isScout: isAdmin || SCOUT_ROLES.includes(role),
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

/**
 * Gate an endpoint to one or more member tiers. Admins always pass. Mirrors the
 * requireAdmin pattern: 401 when unauthenticated, 403 when the role is not allowed.
 */
export function requireRole(...roles: MemberRole[]) {
  return async function (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const user = await loadSessionUser(req);
    if (!user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    const derived = deriveRoles(user);
    if (!derived.isAdmin && !roles.includes(derived.role)) {
      res.status(403).json({ error: "Insufficient role" });
      return;
    }
    req.currentUser = user;
    next();
  };
}
