import { db, loginTokensTable } from "@workspace/db";
import { or, lt, isNotNull } from "drizzle-orm";
import { logger } from "./logger";

const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

/**
 * Delete login tokens that are no longer usable: either expired or already
 * consumed. Keeps the login_tokens table from growing unbounded.
 */
export async function cleanupLoginTokens(): Promise<number> {
  const deleted = await db
    .delete(loginTokensTable)
    .where(
      or(
        lt(loginTokensTable.expiresAt, new Date()),
        isNotNull(loginTokensTable.usedAt),
      ),
    )
    .returning({ id: loginTokensTable.id });
  return deleted.length;
}

/**
 * Run an initial cleanup and then schedule it on a recurring interval. The
 * interval is unref'd so it never keeps the process alive on its own.
 */
export function startLoginTokenCleanup(): void {
  const run = () => {
    cleanupLoginTokens()
      .then((count) => {
        if (count > 0) {
          logger.info({ count }, "Cleaned up stale login tokens");
        }
      })
      .catch((err) => {
        logger.error({ err }, "Failed to clean up login tokens");
      });
  };

  run();
  const timer = setInterval(run, CLEANUP_INTERVAL_MS);
  timer.unref();
}
