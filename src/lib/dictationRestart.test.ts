import { describe, expect, it } from 'vitest';

const sources = import.meta.glob(
  [
    '../components/useDictation.ts',
    '../components/AnswerBox.tsx',
    '../components/ChunkPlayer.tsx',
    '../components/VoiceFlashcard.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

function source(name: string): string {
  return Object.entries(sources).find(([path]) => path.endsWith(name))![1];
}

/**
 * Regression guard for the teach-back mic failure: dictation worked on
 * piece 1, then pressing the mic on piece 2 and talking produced
 * nothing. The stale recognizer had carried across the piece change,
 * so the tap toggled it off instead of starting.
 */
describe('dictation restart across questions', () => {
  it('teach-back and free-text get a fresh answer box per question', () => {
    const chunkPlayer = source('ChunkPlayer.tsx');
    expect(chunkPlayer).toContain('key={`piece-${index}`}');
    expect(chunkPlayer).toContain('key={prompt}');
  });

  it('reset stops any live recognition instead of leaving it running', () => {
    const hook = source('useDictation.ts');
    const reset = hook.slice(hook.indexOf('function reset'));
    expect(reset).toContain('wantListeningRef.current = false');
    expect(reset).toContain('retireCurrent(true)');
    expect(reset).toContain('listeningRef.current = false');
  });

  it('an externally cleared answer resets even while listening', () => {
    const answerBox = source('AnswerBox.tsx');
    expect(answerBox).toContain("(!listening || value === '')");
    expect(answerBox).toContain('dictation.reset(value)');
  });

  it('every start and pause-restart uses a fresh recognition instance', () => {
    const hook = source('useDictation.ts');
    // One construction site, inside launch(), called for first start,
    // watchdog retry, and pause-restart alike.
    expect(hook.match(/new Recognition\(\)/g)).toHaveLength(1);
    expect(hook).toContain('launch(0)');
    expect(hook).toContain('launch(attempt + 1)');
    // The ended instance is retired, never restarted in place.
    expect(hook).not.toContain('startRecognition(recognition)');
  });

  it('stale instance events cannot touch the live session', () => {
    const hook = source('useDictation.ts');
    expect(hook).toContain('generationRef');
    expect(hook).toContain('const isCurrent = () =>');
    expect(hook).toContain('if (!isCurrent()) return;');
  });

  it('starting is visible and a dead start retries then reports', () => {
    const hook = source('useDictation.ts');
    expect(hook).toContain('START_WATCHDOG_MS');
    expect(hook).toContain('MAX_START_ATTEMPTS');
    expect(hook).toContain('The microphone did not start.');
    expect(source('AnswerBox.tsx')).toContain('Starting microphone…');
    expect(source('VoiceFlashcard.tsx')).toContain('Starting microphone…');
  });

  it('starting the mic drops keyboard focus; stopping does not pop it up on phones', () => {
    const answerBox = source('AnswerBox.tsx');
    expect(answerBox).toContain('textareaRef.current?.blur()');
    expect(answerBox).toContain("window.matchMedia?.('(pointer: fine)').matches");
  });

  it('finishing releases the microphone so the next card can hear', () => {
    const hook = source('useDictation.ts');
    const finish = hook.slice(
      hook.indexOf('function finishListening'),
      hook.indexOf('function handleResult'),
    );
    expect(finish).toContain('retireCurrent(true)');
  });
});
