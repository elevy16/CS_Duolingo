import { useEffect, useRef, useState } from 'react';
import {
  CHECK_UPDATE_EVENT,
  decideUpdateState,
  parseRemoteBuildId,
  shouldCheckForUpdate,
  shouldReloadOnControllerChange,
  UPDATE_POLL_MS,
  versionManifestUrl,
} from '../lib/pwaUpdate';

type BannerState = 'hidden' | 'ready' | 'checking' | 'uptodate' | 'unknown';

const CHECK_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      window.setTimeout(() => reject(new Error('update check timed out')), ms),
    ),
  ]);
}

/**
 * Registers the service worker and surfaces updates as a tappable
 * banner. Checks run on load, whenever the app returns to the
 * foreground (visibility, focus, pageshow, back online), on a slow
 * poll while open, and on demand from the menu's Check for updates.
 *
 * A check fetches the deployed version.json from the network
 * (cache-busted, no-store) and compares its build id with this
 * build's. registration.update() resolving with no waiting worker
 * is NOT treated as proof of freshness: iOS and the GitHub Pages
 * CDN can answer that check with a stale sw.js, which is exactly
 * how this banner once said "You're up to date" over a newer
 * deploy. If the manifest cannot be fetched, the honest answer is
 * "Couldn't check", never "up to date".
 */
export function UpdateBanner() {
  const [state, setState] = useState<BannerState>('hidden');
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const refreshRequestedRef = useRef(false);
  const reloadingRef = useRef(false);
  const lastCheckedRef = useRef(0);
  const checkInFlightRef = useRef(false);
  const pendingManualRef = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let cancelled = false;
    let noticeTimer = 0;

    const showNotice = (next: 'uptodate' | 'unknown') => {
      setState(next);
      window.clearTimeout(noticeTimer);
      noticeTimer = window.setTimeout(
        () => setState((s) => (s === next ? 'hidden' : s)),
        3000,
      );
    };

    const hasWaiting = () =>
      Boolean(registrationRef.current?.waiting && navigator.serviceWorker.controller);

    /** Wait for an installing worker to become waiting (or give up). */
    const waitForInstall = (registration: ServiceWorkerRegistration) =>
      new Promise<void>((resolve) => {
        const installing = registration.installing;
        if (!installing || hasWaiting()) {
          resolve();
          return;
        }
        const done = () => {
          window.clearTimeout(timer);
          installing.removeEventListener('statechange', onState);
          resolve();
        };
        const onState = () => {
          if (installing.state === 'installed' || installing.state === 'redundant') done();
        };
        const timer = window.setTimeout(done, CHECK_TIMEOUT_MS);
        installing.addEventListener('statechange', onState);
      });

    const fetchRemoteBuildId = async (): Promise<string | null> => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
      try {
        const response = await fetch(versionManifestUrl(import.meta.env.BASE_URL, Date.now()), {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return null;
        return parseRemoteBuildId(await response.json());
      } catch {
        return null;
      } finally {
        window.clearTimeout(timer);
      }
    };

    const check = async (manual = false): Promise<void> => {
      const registration = registrationRef.current;
      if (!registration) {
        // Menu tapped before registration finished: run it after.
        if (manual) pendingManualRef.current = true;
        return;
      }
      if (checkInFlightRef.current) {
        if (manual) pendingManualRef.current = true;
        return;
      }
      const now = Date.now();
      if (!manual && !shouldCheckForUpdate(lastCheckedRef.current, now)) return;
      lastCheckedRef.current = now;
      checkInFlightRef.current = true;
      if (manual) setState((s) => (s === 'ready' ? s : 'checking'));
      try {
        // Force both signals: the network manifest (truth about what
        // is deployed) and a worker update check (so a waiting
        // worker exists to take over on refresh when possible).
        const [remoteBuildId] = await Promise.all([
          fetchRemoteBuildId(),
          withTimeout(registration.update(), CHECK_TIMEOUT_MS).catch(() => undefined),
        ]);
        await waitForInstall(registration);
        if (cancelled) return;
        const decision = decideUpdateState({
          currentBuildId: __BUILD_ID__,
          remoteBuildId,
          hasWaitingWorker: hasWaiting(),
        });
        if (decision === 'ready') {
          setState('ready');
        } else if (manual) {
          showNotice(decision);
        }
      } finally {
        checkInFlightRef.current = false;
        if (!cancelled && pendingManualRef.current) {
          pendingManualRef.current = false;
          void check(true);
        }
      }
    };

    const onControllerChange = () => {
      if (
        shouldReloadOnControllerChange({
          hadController,
          refreshRequested: refreshRequestedRef.current,
          alreadyReloading: reloadingRef.current,
        })
      ) {
        reloadingRef.current = true;
        window.location.reload();
      } else if (hadController) {
        // A new worker took over without our tap (another tab).
        // This page is still the old build; offer the refresh.
        setState('ready');
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const watchInstalling = (registration: ServiceWorkerRegistration) => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && hasWaiting()) setState('ready');
      });
    };

    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
        // Never let the HTTP cache answer for sw.js; that stale copy
        // is exactly what made updates invisible for many reopens.
        updateViaCache: 'none',
      })
      .then((registration) => {
        if (cancelled) return;
        registrationRef.current = registration;
        registration.addEventListener('updatefound', () => watchInstalling(registration));
        watchInstalling(registration);
        if (hasWaiting()) {
          setState('ready');
        } else if (pendingManualRef.current) {
          pendingManualRef.current = false;
          void check(true);
        } else {
          // Silent on load: only speak up if a newer build exists.
          void check();
        }
      })
      .catch(() => {
        // Registration failure must never break studying, but a
        // manual check still deserves an honest answer.
        if (pendingManualRef.current) {
          pendingManualRef.current = false;
          showNotice('unknown');
        }
      });

    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    const onForeground = () => void check();
    const onManual = () => void check(true);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onForeground);
    window.addEventListener('pageshow', onForeground);
    window.addEventListener('online', onForeground);
    window.addEventListener(CHECK_UPDATE_EVENT, onManual);
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') void check();
    }, UPDATE_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      window.clearTimeout(noticeTimer);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onForeground);
      window.removeEventListener('pageshow', onForeground);
      window.removeEventListener('online', onForeground);
      window.removeEventListener(CHECK_UPDATE_EVENT, onManual);
    };
  }, []);

  if (state === 'hidden') return null;

  const refresh = async () => {
    refreshRequestedRef.current = true;
    const waiting = registrationRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      // If controllerchange somehow never fires, reload anyway.
      window.setTimeout(() => {
        if (!reloadingRef.current) {
          reloadingRef.current = true;
          window.location.reload();
        }
      }, 3000);
      return;
    }
    // The manifest says a newer build is deployed but no worker is
    // waiting (the stale-check case). Force it: drop the worker and
    // its caches, then reload past the HTTP cache. Progress lives
    // in localStorage and is untouched.
    try {
      await registrationRef.current?.unregister();
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      // Reload regardless; the network copy is the newer build.
    }
    reloadingRef.current = true;
    const url = new URL(window.location.href);
    url.searchParams.set('update', String(Date.now()));
    window.location.replace(url.toString());
  };

  return (
    <div className="update-banner" role="status">
      {state === 'ready' ? (
        <>
          <span className="update-banner-text">New version ready</span>
          <button className="update-banner-button" onClick={() => void refresh()}>
            Tap to refresh
          </button>
        </>
      ) : (
        <span className="update-banner-text">
          {state === 'checking'
            ? 'Checking for updates…'
            : state === 'uptodate'
              ? "You're up to date"
              : "Couldn't check for updates"}
        </span>
      )}
    </div>
  );
}
