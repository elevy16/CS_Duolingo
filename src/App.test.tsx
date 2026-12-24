import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';
import { topics, units } from './data/curriculum';
const styles = Object.values(
  import.meta.glob('./styles.css', { query: '?raw', import: 'default', eager: true }),
)[0] as string;

describe('curriculum data', () => {
  it('ships the full curriculum with no personal progress attached', () => {
    expect(units).toHaveLength(6);
    expect(topics).toHaveLength(41);
    expect(topics.reduce((n, t) => n + t.chunks.length, 0)).toBe(383);
    expect(topics.reduce((n, t) => n + t.questions.length, 0)).toBe(96);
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
    expect(html).toContain('#c3cad4');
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
