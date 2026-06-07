import express, {
  type Express,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import router from "../routes";

/**
 * Build an Express app that mounts the REAL router (and therefore the real
 * auth middleware) but swaps the Postgres-backed session for a header-driven
 * stub. The security boundary we want to test lives in the auth middleware and
 * route handlers, not in cookie/session storage, so injecting the session
 * userId via the `x-test-user-id` header lets us exercise the real gating logic
 * against the real database without standing up the magic-link login flow.
 */
export function buildTestApp(): Express {
  const app = express();
  app.use(express.json());

  app.use((req: Request, _res: Response, next: NextFunction) => {
    const header = req.header("x-test-user-id");
    const session: {
      userId?: number;
      save: (cb?: (err?: unknown) => void) => void;
      destroy: (cb?: (err?: unknown) => void) => void;
    } = {
      ...(header ? { userId: Number(header) } : {}),
      save: (cb) => cb?.(),
      destroy: (cb) => {
        delete session.userId;
        cb?.();
      },
    };
    (req as unknown as { session: typeof session }).session = session;
    next();
  });

  app.use("/api", router);
  return app;
}
