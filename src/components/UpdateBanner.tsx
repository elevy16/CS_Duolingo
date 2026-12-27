import { useEffect, useRef, useState } from 'react';
import {
  CHECK_UPDATE_EVENT,
  shouldCheckForUpdate,
  shouldReloadOnControllerChange,
  UPDATE_POLL_MS,
} from '../lib/pwaUpdate';

type BannerState = 'hidden' | 'ready' | 'checking' | 'uptodate';

/**
 * Registers the service worker and surfaces updates as a tappable
 * banner. Checks run on load, whenever the app returns to the
 * foreground (visibility, focus, pageshow, back online), on a slow
 * poll while open, and on demand from the menu's Check for updates.
 * That foreground check is the fix for "close and reopen ten times":
 * one reopen now asks the network for a new version immediately.
 */
export function UpdateBanner() {
  const [state, setState] = useState<BannerState>('hidden');
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const refreshRequestedRef = useRef(false);
  const reloadingRef = useRef(false);
  const lastCheckedRef = useRef(0);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let cancelled = false;
    let uptodateTimer = 0;

    const noteWaiting = () => {
      if (registrationRef.current?.waiting && navigator.serviceWorker.controller) {
        setState('ready');
        return true;
      }
      return false;
    };

    const check = async (manual = false) => {
      const registration = registrationRef.current;
      if (!registration) return;
      const now = Date.now();
      if (!manual && !shouldCheckForUpdate(lastCheckedRef.current, now)) return;
      lastCheckedRef.current = now;
      if (manual) setState((s) => (s === 'ready' ? s : 'checking'));
      try {
        await registration.update();
      } catch {
        // Offline or transient: stay quiet, next foreground retries.
        if (manual) setState((s) => (s === 'checking' ? 'hidden' : s));
        return;
      }
      if (cancelled || noteWaiting()) return;
      if (manual && !registration.installing) {
        setState('uptodate');
        window.clearTimeout(uptodateTimer);
        uptodateTimer = window.setTimeout(() => setState('hidden'), 3000);
      } else if (manual) {
        // An install is in flight; its statechange will flip to ready.
        setState((s) => (s === 'checking' ? 'hidden' : s));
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
        if (installing.state === 'installed') noteWaiting();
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
        if (!noteWaiting()) void check(true);
      })
      .catch(() => {
        // Registration failure must never break studying.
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
      window.clearTimeout(uptodateTimer);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onForeground);
      window.removeEventListener('pageshow', onForeground);
      window.removeEventListener('online', onForeground);
      window.removeEventListener(CHECK_UPDATE_EVENT, onManual);
    };
  }, []);

  if (state === 'hidden') return null;

  const refresh = () => {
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
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="update-banner" role="status">
      {state === 'ready' ? (
        <>
          <span className="update-banner-text">New version ready</span>
          <button className="update-banner-button" onClick={refresh}>
            Tap to refresh
          </button>
        </>
      ) : (
        <span className="update-banner-text">
          {state === 'checking' ? 'Checking for updates…' : "You're up to date"}
        </span>
      )}
    </div>
  );
}
