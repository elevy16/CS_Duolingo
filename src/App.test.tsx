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
    expect(topics).toHaveLength(41);
    expect(topics.reduce((n, t) => n + t.chunks.length, 0)).toBe(383);
    expect(topics.reduce((n, t) => n + t.questions.length, 0)).toBe(158);
    expect(topics.reduce((n, t) => n + t.cards.length, 0)).toBe(198);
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
    expect(html.replace(/<!-- -->/g, '')).toContain('0 of 41 topics banked');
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
    expect(segments.length).toBe(383);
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
  it('tags every one of the 41 topics with ETS category and audience', () => {
    expect(Object.keys(topicTags)).toHaveLength(41);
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

  it('interview path hides MFT-only topics, MFT path covers all 41', () => {
    const interview = topicsForPath(topics, 'interview');
    expect(interview.every((t) => topicTags[t.id].audience !== 'mft')).toBe(true);
    expect(interview.some((t) => t.id === 'hash-map')).toBe(true);
    expect(interview.some((t) => t.id === 'automata')).toBe(false);
    const mft = topicsForPath(topics, 'mft');
    expect(mft).toHaveLength(41);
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
    expect(styles).toContain('background: #e8eef5');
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
    for (const color of colors) {
      // White banner text contrast at least 4.5:1.
      expect(1.05 / (luminance(color) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('continue button has no em dash and deck starts honestly empty', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('Continue Hash Maps');
    expect(html).toContain('continue-sub');
    expect(html).not.toContain('Continue:');
    expect(html).not.toMatch(/Continue[^<]*—/);
    expect(html).toContain('Review deck');
    expect(html).toContain('Learn a topic first');
  });
});
