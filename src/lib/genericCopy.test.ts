import { describe, expect, it } from 'vitest';

/**
 * Consumer-generic copy guard: UI text, prompts, and plan examples
 * must never hardcode one learner's name, dates, school, employer, or
 * calendar. Dates are user-entered; examples use placeholders the
 * learner replaces with their own. (README author credit is exempt:
 * it is not UI copy.)
 */

const sources = import.meta.glob(['../**/*.{ts,tsx,json}', '../../api/*.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const uiFiles = Object.entries(sources).filter(
  ([path]) => !/\.test\./.test(path),
);

describe('generic consumer copy', () => {
  it('scans the app and tutor source', () => {
    expect(uiFiles.length).toBeGreaterThan(20);
  });

  it('no personal names, schools, employers, or observances in source copy', () => {
    const banned = /\b(Esther|Levy|SpaceX|Touro|Shabbos|piano)\b/i;
    for (const [path, copy] of uiFiles) {
      expect(copy, path).not.toMatch(banned);
    }
  });

  it('no hardcoded ISO dates in source copy; dates are user-entered', () => {
    for (const [path, copy] of uiFiles) {
      // The Anthropic API version header is a protocol constant, not a
      // learner date; everything else must be user-entered.
      const cleaned = copy.replace(/'anthropic-version': '[^']+'/g, '');
      expect(cleaned, path).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
    }
  });

  it('no month names in UI or prompt copy', () => {
    const months =
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/;
    for (const [path, copy] of uiFiles.filter(([p]) => !p.includes('/data/'))) {
      expect(copy, path).not.toMatch(months);
    }
  });

  it('path descriptions are the exact one-liners, no big paragraph', () => {
    const app = uiFiles.find(([path]) => path.endsWith('/App.tsx'))?.[1] ?? '';
    expect(app).toContain(
      'Learn the topics interviews actually ask about, and practice saying them out loud.',
    );
    expect(app).toContain(
      'Cover the whole ETS test, in the order and weight it is tested.',
    );
    expect(app).not.toContain('Chips mark every topic');
  });

  it('plan suggestion chips use placeholders the learner replaces', () => {
    const app = uiFiles.find(([path]) => path.endsWith('/App.tsx'))?.[1] ?? '';
    expect(app).toContain('[your busy stretch ends]');
    expect(app).toContain('[date]');
    expect(app).toContain('[date or event]');
  });
});
