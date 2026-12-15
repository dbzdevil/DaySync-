export interface VersionManifest {
  version: string;
  builtAt?: string;
}

export interface ReloadAttemptRecord {
  version: string;
  atMs: number;
}

const RELOAD_COOLDOWN_KEY = 'dayvault_auto_update_attempt_v1';
export const DEFAULT_RELOAD_COOLDOWN_MS = 15_000;

export function getCurrentAppVersion(): string {
  try {
    if (typeof __APP_BUILD_VERSION__ === 'string' && __APP_BUILD_VERSION__.trim()) {
      return __APP_BUILD_VERSION__.trim();
    }
  } catch {
    // Fallback for test environments where Vite define is not injected
  }
  return 'dev';
}

export function getCurrentAppBuiltAt(): string | null {
  try {
    if (typeof __APP_BUILT_AT__ === 'string' && __APP_BUILT_AT__.trim()) {
      return __APP_BUILT_AT__.trim();
    }
  } catch {
    // Ignore in test environments
  }
  return null;
}

export function parseVersionManifest(input: unknown): VersionManifest | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate.version !== 'string' || !candidate.version.trim()) {
    return null;
  }
  const version = candidate.version.trim();
  const builtAt =
    typeof candidate.builtAt === 'string' && candidate.builtAt.trim()
      ? candidate.builtAt.trim()
      : undefined;
  return { version, builtAt };
}

export function hasNewBuildVersion(
  currentVersion: string,
  remote: VersionManifest | null
): boolean {
  if (!remote || !remote.version.trim()) return false;
  const current = currentVersion.trim();
  if (!current || current === 'dev') return false;
  return remote.version.trim() !== current;
}

export function canAutoReloadSafely(
  targetVersion: string,
  lastAttempt: ReloadAttemptRecord | null,
  nowMs: number,
  cooldownMs: number = DEFAULT_RELOAD_COOLDOWN_MS
): boolean {
  if (!targetVersion.trim()) return false;
  if (!lastAttempt) return true;
  if (lastAttempt.version !== targetVersion) return true;
  return nowMs - lastAttempt.atMs >= cooldownMs;
}

export function readLastReloadAttempt(): ReloadAttemptRecord | null {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_COOLDOWN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReloadAttemptRecord>;
    if (typeof parsed.version === 'string' && typeof parsed.atMs === 'number') {
      return { version: parsed.version, atMs: parsed.atMs };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function recordReloadAttempt(version: string, nowMs: number = Date.now()): void {
  try {
    window.sessionStorage.setItem(
      RELOAD_COOLDOWN_KEY,
      JSON.stringify({ version, atMs: nowMs })
    );
  } catch {
    // Ignore storage errors
  }
}

export function isUserActivelyEditing(
  activeElement: Element | null,
  hasOpenModal: boolean
): boolean {
  if (hasOpenModal) return true;
  if (!activeElement) return false;
  const tag = activeElement.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if ((activeElement as HTMLElement).isContentEditable) {
    return true;
  }
  return false;
}

export async function fetchLatestVersionManifest(
  endpoint: string = '/version.json'
): Promise<VersionManifest | null> {
  try {
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${endpoint}${separator}t=${Date.now()}`;
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return parseVersionManifest(data);
  } catch {
    return null;
  }
}

/**
 * Safely applies a pushed app update without ever clearing localStorage user data.
 * Clears stale Cache Storage entries, triggers service worker activation if present,
 * and reloads cleanly to the newest deployed build.
 */
export async function applyAppUpdateCleanly(targetVersion: string): Promise<void> {
  recordReloadAttempt(targetVersion, Date.now());

  try {
    if (typeof caches !== 'undefined' && caches.keys) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Ignore cache API errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (reg) => {
          try {
            await reg.update();
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          } catch {
            // Ignore per-registration errors
          }
        })
      );
    }
  } catch {
    // Ignore service worker errors
  }

  window.location.reload();
}
