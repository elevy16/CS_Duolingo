import { describe, expect, it } from 'vitest';
import {
  answerFlaggedQuestion,
  dueFlaggedQuestions,
  emptyProgress,
  heartsToday,
  isFlagged,
  migrateProgress,
  toggleFlaggedQuestion,
  weakSpots,
} from './progress';
import type { FlaggedQuestion, Topic } from './types';

const snapshot: Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'> = {
  topicId: 'hash-map',
  topicTitle: 'Hash Maps & Sets',
  question: 'Trace this pseudocode. counts starts empty.',
  choices: ['3', '2'],
  correct: '3',
  explanation: 'Get-with-default counting.',
  source: 'practice',
};

describe('come back to this flag', () => {
  it('flags into review tomorrow, shaky, with no heart or XP penalty', () => {
    const before = emptyProgress();
    const p = toggleFlaggedQuestion(before, snapshot, '2026-12-25');
    expect(isFlagged(p, 'hash-map', snapshot.question)).toBe(true);
    expect(p.flaggedQuestions).toHaveLength(1);
    expect(p.flaggedQuestions![0].due).toBe('2026-12-26');
    expect(p.topics['hash-map'].shaky).toBe(true);
    expect(p.xp).toBe(before.xp);
    expect(heartsToday(p, '2026-12-25')).toBe(heartsToday(before, '2026-12-25'));
    expect(p.roundsByDay).toEqual({});
    // Not due the same day; due tomorrow.
    expect(dueFlaggedQuestions(p, '2026-12-25')).toHaveLength(0);
    expect(dueFlaggedQuestions(p, '2026-12-26')).toHaveLength(1);
  });

  it('toggles off completely on a second tap', () => {
    const flagged = toggleFlaggedQuestion(emptyProgress(), snapshot, '2026-12-25');
    const p = toggleFlaggedQuestion(flagged, snapshot, '2026-12-25');
    expect(p.flaggedQuestions).toHaveLength(0);
    expect(isFlagged(p, 'hash-map', snapshot.question)).toBe(false);
    expect(p.topics['hash-map'].shaky).toBe(false);
  });

  it('same question flagged from a checkpoint is the same flag', () => {
    const flagged = toggleFlaggedQuestion(emptyProgress(), snapshot, '2026-12-25');
    const p = toggleFlaggedQuestion(
      flagged,
      { ...snapshot, source: 'checkpoint' },
      '2026-12-25',
    );
    expect(p.flaggedQuestions).toHaveLength(0);
  });

  it('pulls a banked topic review to tomorrow, never pushes it later', () => {
    const base = emptyProgress();
    base.topics['hash-map'] = {
      chunksDone: {},
      reviewDue: '2026-12-30',
      reviewIntervalDays: 7,
      timesReviewed: 1,
      shaky: false,
      bankedOn: '2026-12-20',
      ease: 2.5,
      reviewStreak: 1,
    };
    const p = toggleFlaggedQuestion(base, snapshot, '2026-12-25');
    expect(p.topics['hash-map'].reviewDue).toBe('2026-12-26');
    const sooner = toggleFlaggedQuestion(
      { ...base, topics: { 'hash-map': { ...base.topics['hash-map'], reviewDue: '2026-12-25' } } },
      snapshot,
      '2026-12-25',
    );
    expect(sooner.topics['hash-map'].reviewDue).toBe('2026-12-25');
  });

  it('clears only on a correct unflagged review answer', () => {
    const flagged = toggleFlaggedQuestion(emptyProgress(), snapshot, '2026-12-25');
    const id = flagged.flaggedQuestions![0].id;
    // Right but still flagged: returns tomorrow.
    const still = answerFlaggedQuestion(flagged, id, true, true, '2026-12-26');
    expect(still.flaggedQuestions).toHaveLength(1);
    expect(still.flaggedQuestions![0].due).toBe('2026-12-27');
    expect(still.topics['hash-map'].shaky).toBe(true);
    // Wrong and unflagged: still returns tomorrow.
    const wrong = answerFlaggedQuestion(flagged, id, false, false, '2026-12-26');
    expect(wrong.flaggedQuestions).toHaveLength(1);
    expect(wrong.flaggedQuestions![0].due).toBe('2026-12-27');
    // Right and unflagged: clears, shaky clears with it.
    const cleared = answerFlaggedQuestion(flagged, id, true, false, '2026-12-26');
    expect(cleared.flaggedQuestions).toHaveLength(0);
    expect(cleared.topics['hash-map'].shaky).toBe(false);
  });

  it('shows the topic as a weak spot while flagged', () => {
    const topic = { id: 'hash-map' } as Topic;
    const p = toggleFlaggedQuestion(emptyProgress(), snapshot, '2026-12-25');
    expect(weakSpots(p, [topic]).map((t) => t.id)).toEqual(['hash-map']);
  });

  it('migrates old progress without flagged questions and keeps valid flags', () => {
    const old = { ...emptyProgress() } as Record<string, unknown>;
    delete old.flaggedQuestions;
    expect(migrateProgress(old).flaggedQuestions).toEqual([]);
    const flagged = toggleFlaggedQuestion(emptyProgress(), snapshot, '2026-12-25');
    const roundTripped = migrateProgress(JSON.parse(JSON.stringify(flagged)));
    expect(roundTripped.flaggedQuestions).toHaveLength(1);
    const junk = migrateProgress({
      ...flagged,
      flaggedQuestions: [{ id: 3 }, null, flagged.flaggedQuestions![0]],
    });
    expect(junk.flaggedQuestions).toHaveLength(1);
  });
});
