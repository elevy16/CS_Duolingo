import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';
import { topics, units } from './data/curriculum';
import { ETS_ORDER, topicTags, topicsForPath } from './data/tags';
const styles = Object.values(
  import.meta.glob('./styles.css', { query: '?raw', import: 'default', eager: true }),
)[0] as string;

describe('curriculum data', () => {
  it('ships the full curriculum with no personal progress attached', () => {
    expect(units).toHaveLength(6);
    expect(topics).toHaveLength(43);
    expect(topics.reduce((n, t) => n + t.chunks.length, 0)).toBe(402);
    expect(topics.reduce((n, t) => n + t.questions.length, 0)).toBe(168);
    expect(topics.reduce((n, t) => n + t.cards.length, 0)).toBe(210);
    for (const topic of topics) {
      expect(topic.chunks.length).toBeGreaterThanOrEqual(9);
      expect(topic.keyPoints.length).toBeGreaterThan(0);
    }
  });
});

describe('home screen', () => {
  it('renders the quest, the path, and every level', () => {
    const html = renderToString(<App />);
    expect(html).toContain('CS Duolingo');
    expect(html).toContain('Today&#x27;s quest');
    expect(html).toContain('Hash Maps &amp; Sets');
    for (const unit of units) expect(html).toContain(unit.title);
    // Fresh learner: nothing banked, no green claimed.
    expect(html.replace(/<!-- -->/g, '')).toContain('0 of 43 topics banked');
  });
});

describe('design batch', () => {
  it('quest card has no explanatory sentence, checkpoint starts locked with trophy', () => {
    const html = renderToString(<App />);
    expect(html).not.toContain('never owed');
    expect(html).not.toContain('small rounds done');
    expect(html).toContain('checkpoint-node locked');
    expect(html).toContain('trophy-icon');
    expect(html).toContain('home-layout');
    expect(html).toContain('path-column');
  });

  it('rings render one separated segment per chunk', () => {
    const html = renderToString(<App />);
    const segments = html.match(/stroke-dasharray/g) ?? [];
    expect(segments.length).toBe(402);
    expect(html).toContain('stroke-linecap="butt"');
    expect(html).toContain('#b9c9da');
    // Exactly one current topic gets the larger ring.
    expect(html.match(/topic-node current/g)).toHaveLength(1);
  });
});

describe('dark mode contrast', () => {
  it('buttons and form controls inherit themed text color', () => {
    // Regression: Safari buttons default to black text, which was
    // unreadable on dark-mode backgrounds (black-on-dark labels).
    expect(styles).toMatch(/button, input, textarea, select \{[^}]*color: inherit/);
    expect(styles).toContain('color-scheme: light');
    expect(styles).toContain('color-scheme: dark');
    expect(styles).toMatch(/\.topic-label,[^}]*color: var\(--ink\)/);
  });
});

describe('topic tags and two paths', () => {
  it('tags every one of the 43 topics with ETS category and audience', () => {
    expect(Object.keys(topicTags)).toHaveLength(43);
    const categories = new Set(ETS_ORDER.map((e) => e.category));
    for (const topic of topics) {
      const tags = topicTags[topic.id];
      expect(tags, topic.id).toBeDefined();
      expect(categories.has(tags.ets)).toBe(true);
      expect(['interview', 'mft', 'both']).toContain(tags.audience);
    }
    // Spot-check the mapping against the ETS outline.
    expect(topicTags['automata'].ets).toBe('Algorithms & Complexity');
    expect(topicTags['automata'].audience).toBe('mft');
    expect(topicTags['sql'].ets).toBe('Information Management');
    expect(topicTags['hash-map'].audience).toBe('both');
    expect(topicTags['digital-logic'].ets).toBe('Systems');
  });

  it('interview path hides MFT-only topics, MFT path hides interview-only', () => {
    const interview = topicsForPath(topics, 'interview');
    expect(interview.every((t) => topicTags[t.id].audience !== 'mft')).toBe(true);
    expect(interview.some((t) => t.id === 'hash-map')).toBe(true);
    expect(interview.some((t) => t.id === 'automata')).toBe(false);
    expect(interview.some((t) => t.id === 'two-pointers-sliding-window')).toBe(true);
    expect(interview.some((t) => t.id === 'dynamic-programming')).toBe(true);
    const mft = topicsForPath(topics, 'mft');
    expect(mft).toHaveLength(41);
    expect(mft.every((t) => topicTags[t.id].audience !== 'interview')).toBe(true);
    // Heaviest ETS category (Programming) leads the MFT path.
    expect(topicTags[mft[0].id].ets).toBe('Programming');
  });

  it('home renders the dashboard row and path toggle', () => {
    const html = renderToString(<App />);
    expect(html).toContain('dashboard');
    expect(html).toContain('Interview Path');
    expect(html).toContain('MFT Path');
  });
});

describe('blueprint palette', () => {
  it('uses blueprint variables and keeps dark-mode inherit fix', () => {
    expect(styles).toContain('--navy: #1b3a5c');
    expect(styles).toContain('background: #dbe4f0');
    expect(styles).toMatch(/button, input, textarea, select \{[^}]*color: inherit/);
    expect(styles).toContain('color-scheme: dark');
  });
});

describe('round 3: banners, deck entry, continue button', () => {
  it('level banners are distinct vibrant hues with readable white text', () => {
    const colors = units.map((u) => u.color);
    expect(new Set(colors).size).toBe(6);
    const luminance = (hex: string) => {
      const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const linear = channels.map((c) =>
        c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
      );
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    for (const unit of units) {
      // White banner text on every level, at least 4.5:1.
      const text = luminance('#ffffff');
      const bg = luminance(unit.color);
      const ratio = (Math.max(text, bg) + 0.05) / (Math.min(text, bg) + 0.05);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('continue button has no em dash and deck starts honestly empty', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('Continue Hash Maps');
    expect(html).toContain('continue-sub');
    expect(html).not.toContain('Continue:');
    expect(html).not.toMatch(/Continue[^<]*—/);
    expect(html).toContain('Review deck');
    expect(html).toContain('Learn first');
  });
});


describe('round 4: palette, interview-only topics, transfer, freezes', () => {
  it('banners are a designed journey on slate, keeping violet and pink', () => {
    // No yellow/mustard, burnt orange, or dull teal; no bannerText
    // special case, white text carries every level.
    const banned = [
      '#0f766e', '#b84a1b', '#96600a', '#a21caf', '#d61c69', '#b832e0',
      '#facc15', '#eab308', '#ca8a04', '#047857', '#0369a1', '#dc2626',
    ];
    for (const unit of units) {
      expect(banned).not.toContain(unit.color);
      expect(unit).not.toHaveProperty('bannerText');
    }
    expect(units.map((u) => u.color)).toEqual([
      '#7c3aed', '#c2187a', '#d92b4f', '#12805c', '#1273b8', '#4263eb',
    ]);
    expect(styles).toContain('background: #dbe4f0');
  });

  it('interview-only topics have full chunks and are labeled on the path', () => {
    for (const id of ['two-pointers-sliding-window', 'dynamic-programming']) {
      const topic = topics.find((t) => t.id === id)!;
      expect(topic.unit).toBe('algorithms');
      expect(topicTags[id].audience).toBe('interview');
      expect(topic.chunks.map((c) => c.kind)).toEqual([
        'learn', 'learn', 'learn', 'flashcards', 'matching', 'spot',
        'practice', 'teachback', 'interview',
      ]);
      expect(topic.questions.length).toBeGreaterThanOrEqual(4);
      expect(topic.cards.length).toBeGreaterThanOrEqual(5);
    }
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('interview only');
    expect(html).toContain('Export progress');
    expect(html).toContain('Import progress');
    expect(html).toContain('Streak freezes');
  });
});

describe('desktop layout fixes', () => {
  it('sticky dashboard is opaque and stacked above the transformed path nodes', () => {
    // Regression: zigzag topic nodes have transforms, which painted them
    // over the sticky dashboard so text overlapped text while scrolling.
    expect(styles).toContain('.dashboard { background: var(--surface); }');
    expect(styles).toMatch(/\.dashboard \{\s+position: sticky; top: 12px; z-index: 30;/);
    expect(styles).not.toMatch(/\.dashboard \{[^}]*background: transparent/);
  });

  it('dashboard is compact: full-width continue, equal short-label chips, no towers', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('dashboard-secondary-grid');
    expect(html).toContain('Review deck');
    expect(html).toContain('>Coding<');
    expect(html).toContain('>MFT sim<');
    expect(html).toContain('>Mock<');
    expect(html).toContain('>Boss<');
    expect(html).toContain('>Teach<');
    expect(html).toContain('>Glossary<');
    // Boss starts locked for a new learner: banked count shown, chip disabled.
    expect(html).toContain('0/4 banked');
    // No confidence ranking anywhere on the home screen.
    expect(html.toLowerCase()).not.toContain('confident');
    // Long labels that overflowed narrow phone columns are gone.
    expect(html).not.toContain('Coding patterns<');
    expect(html).not.toContain('MFT simulation<');
    expect(styles).toContain('grid-template-columns: repeat(3, minmax(0, 1fr))');
    expect(styles).toContain('.dashboard-actions .primary.continue-button');
    expect(styles).toMatch(/\.dashboard-chip \{[^}]*min-width: 0;[^}]*overflow: hidden;/);
    expect(styles).toMatch(/\.dashboard-chip \.button-main \{[^}]*text-overflow: ellipsis;/);
    expect(styles).toMatch(/\.dashboard-chip\.review-deck-button:disabled \{[^}]*opacity: 0\.5;/);
  });

  it('path panel stretches full width so the MFT path cannot squish left', () => {
    // Regression: align-items: start survived from the old desktop grid
    // into the flex column, shrink-wrapping the panel to banner width.
    expect(styles).toContain('.home-layout { align-items: stretch; }');
    expect(styles).toContain('.path-column { width: 100%; }');
    expect(styles).toContain('.path-column .unit, .path-column .path { width: 100%; }');
  });
});
