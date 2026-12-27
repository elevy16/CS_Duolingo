import { describe, expect, it } from 'vitest';
import {
  decideUpdateState,
  formatBuildStamp,
  parseRemoteBuildId,
  shouldCheckForUpdate,
  shouldReloadOnControllerChange,
  UPDATE_CHECK_THROTTLE_MS,
  versionManifestUrl,
} from './pwaUpdate';

describe('pwa update checks', () => {
  it('checks on foreground return but coalesces rapid repeats', () => {
    expect(shouldCheckForUpdate(0, UPDATE_CHECK_THROTTLE_MS)).toBe(true);
    expect(shouldCheckForUpdate(1000, 1000 + UPDATE_CHECK_THROTTLE_MS - 1)).toBe(false);
    expect(shouldCheckForUpdate(1000, 1000 + UPDATE_CHECK_THROTTLE_MS)).toBe(true);
  });

  it('reloads only once and only for a refresh the user tapped', () => {
    expect(
      shouldReloadOnControllerChange({
        hadController: true,
        refreshRequested: true,
        alreadyReloading: false,
      }),
    ).toBe(true);
    // First install claims the page: never reload a fresh visit.
    expect(
      shouldReloadOnControllerChange({
        hadController: false,
        refreshRequested: true,
        alreadyReloading: false,
      }),
    ).toBe(false);
    // Another tab refreshed: offer the banner here, do not yank the page.
    expect(
      shouldReloadOnControllerChange({
        hadController: true,
        refreshRequested: false,
        alreadyReloading: false,
      }),
    ).toBe(false);
    expect(
      shouldReloadOnControllerChange({
        hadController: true,
        refreshRequested: true,
        alreadyReloading: true,
      }),
    ).toBe(false);
  });

  it('only calls it up to date when the network build matches this build', () => {
    // The bug: a stale service-worker check said up to date over a
    // newer deploy. A different deployed build is an update even
    // with no waiting worker.
    expect(
      decideUpdateState({
        currentBuildId: '2026-12-26T00:00:00.000Z',
        remoteBuildId: '2026-12-27T00:00:00.000Z',
        hasWaitingWorker: false,
      }),
    ).toBe('ready');
    expect(
      decideUpdateState({
        currentBuildId: '2026-12-27T00:00:00.000Z',
        remoteBuildId: '2026-12-27T00:00:00.000Z',
        hasWaitingWorker: false,
      }),
    ).toBe('uptodate');
    // Unreachable manifest: honest unknown, never up to date.
    expect(
      decideUpdateState({
        currentBuildId: '2026-12-27T00:00:00.000Z',
        remoteBuildId: null,
        hasWaitingWorker: false,
      }),
    ).toBe('unknown');
    expect(
      decideUpdateState({
        currentBuildId: '2026-12-27T00:00:00.000Z',
        remoteBuildId: null,
        hasWaitingWorker: true,
      }),
    ).toBe('ready');
  });

  it('parses the version manifest and cache-busts its URL', () => {
    expect(parseRemoteBuildId({ buildId: 'abc' })).toBe('abc');
    expect(parseRemoteBuildId({ buildId: '' })).toBeNull();
    expect(parseRemoteBuildId({})).toBeNull();
    expect(parseRemoteBuildId(null)).toBeNull();
    expect(parseRemoteBuildId('abc')).toBeNull();
    expect(versionManifestUrl('/CS_Duolingo/', 123)).toBe(
      '/CS_Duolingo/version.json?check=123',
    );
  });

  it('formats the build stamp and survives a bad value', () => {
    expect(formatBuildStamp('2026-12-26T19:42:00')).toContain('Dec 26');
    expect(formatBuildStamp('not-a-date')).toBe('not-a-date');
  });
});

describe('pwa update wiring', () => {
  const read = (glob: Record<string, unknown>) => Object.values(glob)[0] as string;
  it('registers manually with no HTTP cache for sw.js and foreground checks', () => {
    const banner = read(import.meta.glob('../components/UpdateBanner.tsx', { query: '?raw', import: 'default', eager: true }));
    expect(banner).toContain("updateViaCache: 'none'");
    expect(banner).toContain('visibilitychange');
    expect(banner).toContain('pageshow');
    expect(banner).toContain('New version ready');
    expect(banner).toContain('Tap to refresh');
    expect(banner).toContain("postMessage({ type: 'SKIP_WAITING' })");
    // Force-checks the deployed build over the network and never
    // claims up to date from the worker check alone.
    expect(banner).toContain("cache: 'no-store'");
    expect(banner).toContain('versionManifestUrl');
    expect(banner).toContain('decideUpdateState');
    expect(banner).toContain("Couldn't check for updates");
    expect(banner).toContain('unregister()');
  });
  it('vite config prompts instead of autoUpdate and stamps the build', () => {
    const config = read(import.meta.glob('../../vite.config.ts', { query: '?raw', import: 'default', eager: true }));
    expect(config).toContain("registerType: 'prompt'");
    expect(config).toContain('injectRegister: false');
    expect(config).toContain('clientsClaim: true');
    expect(config).toContain('skipWaiting: false');
    expect(config).toContain('__BUILD_ID__');
    expect(config).toContain("'version.json'");
    expect(config).not.toContain("registerType: 'autoUpdate'");
  });
});
