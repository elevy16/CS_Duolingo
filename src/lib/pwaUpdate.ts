// PWA update plumbing.
//
// Why this exists: iOS home-screen PWAs are bad at noticing a new
// service worker on their own. Closing and reopening can serve the
// precached old version many times in a row, because nothing forces
// an update check and the HTTP cache can hand back a stale sw.js.
// So the app registers the worker itself with updateViaCache:'none'
// (always revalidate sw.js against the network), actively checks for
// updates whenever the app comes back to the foreground, and shows a
// "New version" banner instead of silently swapping versions
// mid-lesson. Tapping the banner tells the waiting worker to take
// over (SKIP_WAITING) and reloads once it controls the page.

export const CHECK_UPDATE_EVENT = 'cs-duolingo:check-update';

/** How often to poll for a new version while the app stays open. */
export const UPDATE_POLL_MS = 5 * 60 * 1000;

/** Foreground checks closer together than this are coalesced. */
export const UPDATE_CHECK_THROTTLE_MS = 15 * 1000;

export function shouldCheckForUpdate(lastCheckedAt: number, now: number): boolean {
  return now - lastCheckedAt >= UPDATE_CHECK_THROTTLE_MS;
}

/**
 * Reload exactly once, and only when the user asked for the refresh.
 * A controllerchange the user did not ask for (another tab tapped
 * refresh) just means the banner should offer the reload here too.
 * The first-ever install also fires controllerchange via
 * clientsClaim; that must never reload a fresh visit.
 */
export function shouldReloadOnControllerChange(args: {
  hadController: boolean;
  refreshRequested: boolean;
  alreadyReloading: boolean;
}): boolean {
  return args.hadController && args.refreshRequested && !args.alreadyReloading;
}

/** "Dec 26, 7:42 PM" style stamp so she can tell which build she is on. */
export function formatBuildStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function requestUpdateCheck(): void {
  window.dispatchEvent(new Event(CHECK_UPDATE_EVENT));
}

export type UpdateDecision = 'ready' | 'uptodate' | 'unknown';

/** Extract the deployed build id from version.json, or null if unusable. */
export function parseRemoteBuildId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const buildId = (payload as { buildId?: unknown }).buildId;
  return typeof buildId === 'string' && buildId.trim() ? buildId : null;
}

/**
 * The service-worker check alone is not proof of freshness: iOS and
 * GitHub Pages' CDN can both answer it with a stale sw.js, which is
 * how Check for updates said "up to date" over a newer deploy. Only
 * a version.json fetched from the network matching this build earns
 * "up to date"; a different build is an update even if no worker is
 * waiting yet, and an unreachable manifest is honestly unknown.
 */
export function decideUpdateState(args: {
  currentBuildId: string;
  remoteBuildId: string | null;
  hasWaitingWorker: boolean;
}): UpdateDecision {
  if (args.hasWaitingWorker) return 'ready';
  if (!args.remoteBuildId) return 'unknown';
  return args.remoteBuildId === args.currentBuildId ? 'uptodate' : 'ready';
}

/** Cache-busting manifest URL so neither HTTP cache nor precache answers. */
export function versionManifestUrl(baseUrl: string, now: number): string {
  return `${baseUrl}version.json?check=${now}`;
}
