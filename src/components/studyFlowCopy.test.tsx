import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { GradeFeedback } from './GradeFeedback';
import { TutorPanel } from './TutorPanel';
import {
  builtInCheckFeedback,
  flagForReview,
  recallFlag,
  type FlagHandlers,
} from './ChunkPlayer';
import type { Topic } from '../lib/types';

const topic = { id: 'hash-map', title: 'Hash maps' } as Topic;

function handlers(flagged: boolean): FlagHandlers {
  return {
    isFlagged: () => flagged,
    onToggle: vi.fn(),
    isCardFlagged: () => false,
    onToggleCard: vi.fn(),
  };
}

describe('study-flow copy', () => {
  it('GradeFeedback shows the grade with no provenance hint', () => {
    const html = renderToString(
      <GradeFeedback
        grade={{
          verdict: 'partly',
          gotRight: 'You named the bucket lookup.',
          fix: 'Add what happens on a collision.',
          modelAnswer: 'Hash the key, then check the bucket.',
        }}
      />,
    );
    expect(html).toContain('Partly there');
    expect(html).toContain('You named the bucket lookup.');
    expect(html).not.toContain('graded by');
    expect(html).not.toContain('AI tutor');
  });

  it('TutorPanel opens with buttons and the ask pill, no intro paragraph', () => {
    const html = renderToString(
      <TutorPanel topicTitle="Hash maps" chunkTitle="Lookup" prompt="Why O(1)?" />,
    );
    expect(html).toContain('Tutor help');
    expect(html).not.toContain('Hint ladder');
    expect(html).not.toContain('hint or feedback');
  });

  it('built-in feedback is feedback only, with no fallback explanation', () => {
    expect(builtInCheckFeedback(['hashing'], true)).toContain('in your own words');
    expect(builtInCheckFeedback(['hashing'], false)).toContain('part of it');
    expect(builtInCheckFeedback([], false)).toContain('retry from memory');
    for (const text of [
      builtInCheckFeedback(['hashing'], true),
      builtInCheckFeedback(['hashing'], false),
      builtInCheckFeedback([], false),
    ]) {
      expect(text).not.toMatch(/could not be reached|built-in|AI tutor/i);
    }
  });

  it('no machinery copy or em dashes ship in components', () => {
    const sources = import.meta.glob('./*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
    const files = Object.entries(sources).filter(
      ([file]) => !file.includes('.test.') && !file.endsWith('Diagram.tsx'),
    );
    expect(files.length).toBeGreaterThan(5);
    for (const [file, source] of files) {
      for (const banned of [
        'could not be reached',
        'graded by your AI tutor',
        'Hint ladder, always',
        'weak spot',
        'shakiest',
        'spaced-review queue',
        'system working',
        'Built-in guidance',
        'breadcrumb',
        '—',
      ]) {
        expect(source, `${file} contains ${banned}`).not.toContain(banned);
      }
    }
  });
});

describe('completion honesty flagging', () => {
  it('flags a failed completion for review tomorrow', () => {
    const flags = handlers(false);
    const snapshot = recallFlag(topic, 'Why is lookup fast?', 'Hashing.', 'learn');
    expect(flagForReview(flags, snapshot)).toBe(true);
    expect(flags.onToggle).toHaveBeenCalledTimes(1);
    expect(flags.onToggle).toHaveBeenCalledWith(snapshot);
  });

  it('never toggles off a question that is already flagged', () => {
    const flags = handlers(true);
    const snapshot = recallFlag(topic, 'Why is lookup fast?', 'Hashing.', 'teachback');
    expect(flagForReview(flags, snapshot)).toBe(false);
    expect(flags.onToggle).not.toHaveBeenCalled();
  });

  it('does nothing without flag handlers instead of locking completion', () => {
    const snapshot = recallFlag(topic, 'Which statement is wrong?', 'Because.', 'spot');
    expect(flagForReview(undefined, snapshot)).toBe(false);
  });
});
