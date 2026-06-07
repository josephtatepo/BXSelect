import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "@workspace/db";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const secret = process.env.SESSION_SECRET;
if (!secret) {
  throw new Error("SESSION_SECRET environment variable is required.");
}

const PgStore = connectPgSimple(session);

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Create the connect-pg-simple session table explicitly.
 *
 * The API server is bundled with esbuild, which breaks connect-pg-simple's
 * `createTableIfMissing` (it reads a bundled `table.sql` via __dirname that no
 * longer resolves in the bundle). We run the canonical DDL ourselves at
 * startup instead — idempotent, so it is safe in both dev and production.
 */
export async function ensureSessionTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "session" (
      "sid" varchar NOT NULL,
      "sess" json NOT NULL,
      "expire" timestamp(6) NOT NULL,
      CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
    );
  `);
  await pool.query(
    `CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");`,
  );
}

export const sessionMiddleware = session({
  store: new PgStore({
    pool,
  }),
  secret,
  // resave must be true for rolling sessions so the refreshed expiry is
  // persisted to the store on every request.
  resave: true,
  saveUninitialized: false,
  // Rolling 7-day session: refresh the expiry on each request so active
  // users stay logged in. Idle users still expire 7 days after last activity.
  rolling: true,
  cookie: {
    httpOnly: true,
    // Cross-site cookie. The app is served inside Replit's cross-origin
    // preview iframe (and may be embedded elsewhere), where a SameSite=Lax
    // cookie is NOT sent on reload/return — so the user appears logged out
    // even though their session is still valid in the store. SameSite=None
    // lets the session cookie travel in embedded/cross-site contexts.
    sameSite: "none",
    // SameSite=None requires Secure. This is always satisfied: the Replit
    // proxy terminates HTTPS in both dev preview and production, and
    // `trust proxy` (set in app.ts) lets express-session see the secure
    // connection via X-Forwarded-Proto.
    secure: true,
    // Partitioned (CHIPS) so the cookie survives Chrome's third-party-cookie
    // blocking while the app runs embedded in the preview iframe.
    partitioned: true,
    maxAge: SEVEN_DAYS_MS,
    path: "/",
  },
});
