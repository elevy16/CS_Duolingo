import { describe, expect, it } from 'vitest';

const sources = import.meta.glob(
  [
    '../App.tsx',
    '../components/ChunkPlayer.tsx',
    '../components/LearningModes.tsx',
    '../components/TutorPanel.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

function source(name: string): string {
  return Object.entries(sources).find(([path]) => path.endsWith(name))![1];
}

describe('ask and flag everywhere', () => {
  it('every chunk kind carries the ask pill and a come-back flag', () => {
    const chunkPlayer = source('ChunkPlayer.tsx');
    // Flashcards and matching render the shared tools directly.
    expect(chunkPlayer).toContain('placeholder="Ask about this card…"');
    expect(chunkPlayer).toContain('placeholder="Ask about this matching…"');
    expect(chunkPlayer).toContain('isCardFlagged');
    // Practice and spot-the-mistake ask through MultipleChoice.
    expect(chunkPlayer).toContain('placeholder="Ask about this question…"');
    // Learn, teach-back, and interview flag their free-text prompt and
    // ask through the tutor panel's always-visible pill.
    expect(chunkPlayer).toContain("flagSource=\"learn\"");
    expect(chunkPlayer).toContain("flagSource=\"interview\"");
    expect(chunkPlayer).toContain("'teachback'");
    expect(source('TutorPanel.tsx')).toContain('ask pill is always visible');
  });

  it('review, deck, checkpoint, mixed, errors, coding, and two-minute carry both tools', () => {
    const app = source('App.tsx');
    for (const placeholder of [
      'Ask about this card…',
      'Ask about this question…',
      'Ask about this pattern…',
      'Ask about this topic…',
    ]) {
      expect(app).toContain(`placeholder="${placeholder}"`);
    }
    expect(app).toContain('flagSource="review"');
    expect(app).toContain("source: 'error'");
    expect(app).toContain("source: 'coding'");
    expect(app).toContain("'two-minute'");
    // Still-learning count is visible, never silently dropped.
    expect(app).toContain('still learning');
    expect(app).toContain('Still learning');
  });

  it('mock feedback, boss, and fake student carry the tools', () => {
    const modes = source('LearningModes.tsx');
    expect(modes).toContain('placeholder="Ask about this problem…"');
    expect(modes).toContain("source: 'mock'");
    expect(modes).toContain("source: 'boss'");
    expect(modes).toContain("'fake-student'");
    expect(modes).toContain('isFlagged');
  });

  it('glossary is compact rows, definition-only expand, no ask or per-term flag', () => {
    const modes = source('LearningModes.tsx');
    const glossary = modes.slice(
      modes.indexOf('export function Glossary'),
      modes.indexOf('Your traps'),
    );
    // Stage naming, matching the rest of the app.
    expect(glossary).toContain('Stage ${entry.level}');
    expect(glossary).not.toContain('Level ${entry.level}');
    // Tap to expand, one open term at a time, definition only: no ask
    // bubble at all in the glossary.
    expect(glossary).toContain('aria-expanded={open}');
    expect(glossary).toContain('setExpanded(open ? null : key)');
    expect(glossary).toContain('{open && <p className="lesson-text">{entry.definition}</p>}');
    expect(glossary).not.toContain('Ask about this term');
    expect(glossary).not.toContain('StudyTools');
    // No come-back flag on glossary terms.
    expect(glossary).not.toContain('isCardFlagged');
    expect(glossary).not.toContain('onToggleCard');
    expect(glossary).not.toContain('flag=');
  });
});
