import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';
import { topics, units } from './data/curriculum';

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
