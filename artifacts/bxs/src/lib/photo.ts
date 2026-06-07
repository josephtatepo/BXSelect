const STORAGE_BASE = "/api/storage";

/**
 * Resolve a player's avatar into a usable <img> src.
 * - Uploaded photos are stored as object paths (e.g. `/objects/uploads/uuid`)
 *   and served through the storage route.
 * - Pasted external URLs are used as-is.
 * - Missing photos fall back to a generated initials avatar.
 */
export function resolvePlayerPhoto(
  avatarUrl: string | null | undefined,
  alias: string,
  size = 400,
): string {
  const trimmed = avatarUrl?.trim();
  if (!trimmed) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(alias || "Player")}&background=111&color=ff5500&size=${size}`;
  }
  if (trimmed.startsWith("/objects/")) {
    return `${STORAGE_BASE}${trimmed}`;
  }
  return trimmed;
}

export function initialsAvatar(alias: string, size = 400): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(alias || "Player")}&background=111&color=ff5500&size=${size}`;
}
