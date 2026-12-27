import { describe, expect, it } from 'vitest';
import { buildPlanTrail } from './planTrail';

const base = {
  today: '2026-12-26',
  phases: [
    { label: 'Light stretch', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 5, focus: 'light' as const },
    { label: 'Heavy stretch', start: '2026-12-29', end: '2027-01-11', chunksPerDay: 23, focus: 'mft' as const },
  ],
  defaultChunksPerDay: 5,
  projectionFinish: '2027-01-11',
  mftDate: '2027-01-14',
  interviewDate: '2027-01-04',
  finishBy: '2027-01-11',
  doneChunks: 90,
  totalChunks: 483,
  remainingChunks: 393,
  plannedChunks: 400,
};

describe('plan trail', () => {
  it('phases become colored stretches with dates and chunks/day', () => {
    const trail = buildPlanTrail(base);
    expect(trail.segments.map((s) => s.label)).toEqual([
      'Light stretch',
      'Heavy stretch',
      'Buffer',
    ]);
    expect(trail.segments[0].chunksPerDay).toBe(5);
    expect(trail.segments[1].chunksPerDay).toBe(23);
    expect(trail.segments[1].widthPct).toBeGreaterThan(trail.segments[0].widthPct);
    expect(trail.gapChunks).toBe(0);
  });

  it('milestones carry user dates and you-are-here', () => {
    const trail = buildPlanTrail(base);
    expect(trail.milestones.map((m) => m.key)).toEqual([
      'today',
      'interview',
      'finish-by',
      'mft',
    ]);
    expect(trail.milestones[0].label).toBe('Today');
    expect(trail.milestones[0].leftPct).toBe(0);
    expect(trail.milestones[3].leftPct).toBeGreaterThan(90);
    expect(trail.donePct).toBeCloseTo((90 / 483) * 100);
  });

  it('a short plan shows a gap stretch instead of buffer', () => {
    const trail = buildPlanTrail({ ...base, plannedChunks: 300 });
    expect(trail.gapChunks).toBe(93);
    const gap = trail.segments.find((s) => s.kind === 'gap');
    expect(gap?.label).toContain('93 chunks to add');
    // Buffer days stay buffer; the gap sits before the finish flag.
    expect(trail.segments.some((s) => s.kind === 'buffer')).toBe(true);
    expect(trail.gapShare).toBeCloseTo(93 / 393);
    expect(trail.gapStones).toBe(2);
  });

  it('no phases falls back to one default-pace stretch', () => {
    const trail = buildPlanTrail({ ...base, phases: [], plannedChunks: null });
    expect(trail.segments[0].label).toBe('Default pace');
    expect(trail.segments[0].chunksPerDay).toBe(5);
  });
});

describe('plan trail scaling (screenshot regression)', () => {
  it('scales to the MFT date, not a far-off projection', () => {
    const trail = buildPlanTrail({
      ...base, phases: [], plannedChunks: 85, remainingChunks: 465,
      interviewDate: null, projectionFinish: '2027-04-01',
    });
    expect(trail.end).toBe('2027-01-14');
    const pace = trail.segments[0];
    expect(pace.label).toBe('Default pace');
    expect(pace.widthPct).toBeGreaterThan(75);
    const gap = trail.segments.find((seg) => seg.kind === 'gap');
    expect(gap?.label).toBe('380 chunks to add');
    const finish = trail.milestones.find((m) => m.key === 'finish-by');
    const mft = trail.milestones.find((m) => m.key === 'mft');
    expect(finish?.label).toBe('Finish by');
    expect(finish!.leftPct).toBeGreaterThan(75);
    expect(mft!.leftPct).toBe(100);
    expect(trail.milestones.map((m) => m.label)).toEqual(['Today', 'Finish by', 'MFT']);
  });
});

import { buildSagaLayout, buildTrailStones, sagaNodeSize, trailLinkPath } from './planTrail';

describe('vertical saga map', () => {
  it('one node per day with effort counts, past/today/future, gap cracked before flag', () => {
    const trail = buildPlanTrail({
      ...base, phases: [], plannedChunks: 85, remainingChunks: 465,
      interviewDate: '2027-01-04', projectionFinish: '2027-04-01',
    });
    const stones = buildTrailStones(trail, '2026-12-28');
    expect(stones[0].date).toBe('2026-12-26');
    expect(stones[stones.length - 1].date).toBe('2027-01-14');
    expect(stones.find((s) => s.date === '2026-12-26')?.state).toBe('past');
    expect(stones.find((s) => s.date === '2026-12-28')?.state).toBe('today');
    expect(stones.find((s) => s.date === '2026-12-28')?.chunksPerDay).toBe(5);
    expect(stones.find((s) => s.date === '2027-01-04')?.milestone).toBe('interview');
    const gapStones = stones.filter((s) => s.kind === 'gap');
    expect(gapStones).toHaveLength(7);
    expect(gapStones.every((s) => s.chunksPerDay === null)).toBe(true);
    const finishIdx = stones.findIndex((s) => s.milestones.includes('finish-by'));
    expect(stones[finishIdx - 1].kind).toBe('gap');
    const buffer = stones.find((s) => s.date === '2027-01-14');
    expect(buffer?.kind).toBe('buffer');
    expect(buffer?.chunksPerDay).toBeNull();
    expect(buffer?.milestones).toContain('mft');
  });

  it('node size grows with effort; landmarks big, buffer small', () => {
    const node = (chunksPerDay: number | null, extra = {}) => ({
      chunksPerDay, kind: 'phase' as const, milestones: [], state: 'future' as const,
      actualChunks: null, ...extra,
    });
    expect(sagaNodeSize(node(4))).toBeLessThan(sagaNodeSize(node(20)));
    expect(sagaNodeSize(node(20))).toBeLessThan(sagaNodeSize(node(35)));
    expect(sagaNodeSize(node(35))).toBeGreaterThanOrEqual(64);
    // Interview day stays light in effort but its landmark is big.
    expect(sagaNodeSize(node(5, { milestones: ['interview'] }))).toBeGreaterThanOrEqual(68);
    expect(sagaNodeSize(node(null, { kind: 'buffer' }))).toBeLessThan(sagaNodeSize(node(4)));
    expect(sagaNodeSize(node(4, { state: 'today' }))).toBeGreaterThanOrEqual(52);
  });

  it('layout winds vertically with phase banners and bend decorations', () => {
    const trail = buildPlanTrail({
      ...base,
      phases: [
        { label: 'Light until final', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 4, focus: 'light' as const },
        { label: 'Heavy before interview', start: '2026-12-29', end: '2027-01-03', chunksPerDay: 35, focus: 'interview' as const },
        { label: 'Interview day', start: '2027-01-04', end: '2027-01-04', chunksPerDay: 5, focus: 'interview' as const },
        { label: 'Heavy until the MFT', start: '2027-01-05', end: '2027-01-11', chunksPerDay: 35, focus: 'mft' as const },
      ],
      plannedChunks: 472, remainingChunks: 465,
    });
    const saga = buildSagaLayout(trail, '2026-12-26');
    // One banner per phase plus the buffer stretch.
    expect(saga.banners.map((b) => b.label)).toEqual([
      'Light until final',
      'Heavy before interview',
      'Interview day',
      'Heavy until the MFT',
      'Buffer',
    ]);
    expect(saga.banners[0].chunksPerDay).toBe(4);
    expect(saga.banners[1].chunksPerDay).toBe(35);
    // Nodes descend and swing left and right of center.
    const ys = saga.nodes.map((n) => n.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(Math.max(...saga.nodes.map((n) => n.xPct))).toBeGreaterThan(50);
    expect(Math.min(...saga.nodes.map((n) => n.xPct))).toBeLessThan(50);
    expect(saga.height).toBeGreaterThan(ys[ys.length - 1]);
    // Heavy nodes are bigger than light ones; counts ride along.
    const light = saga.nodes.find((n) => n.date === '2026-12-27')!;
    const heavy = saga.nodes.find((n) => n.date === '2026-12-30')!;
    expect(heavy.sizePx).toBeGreaterThan(light.sizePx);
    expect(heavy.chunksPerDay).toBe(35);
    // Landmarks: briefcase, flag, trophy days are the big nodes.
    for (const [date, key] of [
      ['2027-01-04', 'interview'],
      ['2027-01-11', 'finish-by'],
      ['2027-01-14', 'mft'],
    ] as const) {
      const landmark = saga.nodes.find((n) => n.date === date)!;
      expect(landmark.milestones).toContain(key);
      expect(landmark.sizePx).toBeGreaterThanOrEqual(68);
    }
    // Buffer nodes after the flag are pale and small, trophy aside.
    const buffer = saga.nodes.find((n) => n.date === '2027-01-12')!;
    expect(buffer.kind).toBe('buffer');
    expect(buffer.sizePx).toBeLessThan(light.sizePx);
    // Sparse meaningful icons only: coffee where a heavy stretch
    // begins. Buffer nodes carry their own moon; no stray second moon.
    const decorated = saga.nodes.filter((n) => n.decoration !== null);
    expect(decorated.map((n) => n.decoration)).toEqual(['coffee', 'coffee']);
    expect(decorated.every((n) => n.milestones.length === 0)).toBe(true);
    expect(decorated.every((n) => Math.abs(n.decorationXPct - n.xPct) > 30)).toBe(true);
    // The Today bubble clears the phase label above it: the label
    // sits at the banner y, the bubble well below it.
    const todayNode = saga.nodes.find((n) => n.state === 'today')!;
    expect(todayNode.y - saga.banners[0].y).toBeGreaterThan(110);
  });

  it('a short plan gets a gap banner and cracked nodes before the flag', () => {
    const trail = buildPlanTrail({ ...base, plannedChunks: 300 });
    const saga = buildSagaLayout(trail, base.today);
    const gapBanner = saga.banners.find((b) => b.kind === 'gap');
    expect(gapBanner?.label).toContain('93 chunks to add');
    const gapNodes = saga.nodes.filter((n) => n.kind === 'gap');
    expect(gapNodes.length).toBe(trail.gapStones);
    const finish = saga.nodes.find((n) => n.milestones.includes('finish-by'))!;
    expect(gapNodes.every((n) => n.y < finish.y)).toBe(true);
    expect(gapBanner!.y).toBeLessThan(finish.y);
  });
});

describe('proportional gap and curved trail', () => {
  it('gap stones scale with the missing share', () => {
    const small = buildPlanTrail({ ...base, plannedChunks: 380 });
    const large = buildPlanTrail({ ...base, plannedChunks: 85, remainingChunks: 465 });
    expect(small.gapStones).toBe(1);
    expect(large.gapStones).toBe(7);
    expect(large.gapShare).toBeGreaterThan(small.gapShare);
  });

  it('links are smooth cubic curves, not straight lines', () => {
    const points = [
      { xPct: 7, y: 30 }, { xPct: 30, y: 30 },
      { xPct: 55, y: 78 }, { xPct: 30, y: 78 },
    ];
    expect(trailLinkPath(points, 1)).toMatch(/^M 30 30 C /);
    expect(trailLinkPath(points, 1)).toContain('55 78');
  });
});

describe('saga level markers', () => {
  const phases = [
    { label: 'Light until final', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 4, focus: 'light' as const },
    { label: 'Heavy before interview', start: '2026-12-29', end: '2027-01-03', chunksPerDay: 35, focus: 'interview' as const },
    { label: 'Interview day', start: '2027-01-04', end: '2027-01-04', chunksPerDay: 5, focus: 'interview' as const },
    { label: 'Heavy until the MFT', start: '2027-01-05', end: '2027-01-11', chunksPerDay: 35, focus: 'mft' as const },
  ];
  const levels = [
    { label: 'Level 1', title: 'Core Structures', remainingChunks: 60 },
    { label: 'Level 2', title: 'Algorithms That Come Up', remainingChunks: 64 },
    { label: 'Level 3', title: 'Patterns in Practice', remainingChunks: 56 },
    { label: 'Level 4', title: 'Talking Like an Engineer', remainingChunks: 67 },
    { label: 'Level 5', title: 'Systems You Will Be Asked About', remainingChunks: 103 },
    { label: 'MFT-only', title: 'the rest of the ETS map', remainingChunks: 115 },
  ];

  it('projects level crossings from cumulative planned chunks', () => {
    const trail = buildPlanTrail({ ...base, phases, plannedChunks: 472, remainingChunks: 465 });
    const saga = buildSagaLayout(trail, '2026-12-26', levels);
    const texts = saga.levelMarkers.map((m) => m.text);
    // 12 light + 35/day: Level 1 (60) falls Dec 30, Level 2 (124) Jan 1,
    // Level 3 (180) Jan 3, so by the Jan 4 interview she is into Level 4.
    // Just the level being entered; the flag icon carries the rest.
    expect(texts).toContain('Level 2');
    expect(texts).toContain('Level 3');
    expect(texts.some((t) => t.includes('starts'))).toBe(false);
    expect(texts.some((t) => t.startsWith('By interview: into Level 4'))).toBe(true);
    // 472 planned against 465 remaining: flag says all levels done.
    expect(texts.some((t) => t.includes('At the flag: all levels done'))).toBe(true);
    // Never said twice in one notation.
    expect(texts.some((t) => /all levels done.*all levels done/i.test(t))).toBe(false);
    // Markers sit on the side opposite their node.
    for (const marker of saga.levelMarkers) {
      const node = saga.nodes.find((n) => n.id === marker.nodeId)!;
      expect(marker.y).toBe(node.y);
      if (node.xPct > 50) expect(marker.side).toBe('left');
      if (node.xPct < 50) expect(marker.side).toBe('right');
    }
    // One notation per node, never stacked duplicates.
    expect(new Set(saga.levelMarkers.map((m) => m.nodeId)).size)
      .toBe(saga.levelMarkers.length);
  });

  it('a short plan honestly says how far it gets and what remains', () => {
    const trail = buildPlanTrail({
      ...base,
      phases: phases.map((p) => ({ ...p, chunksPerDay: p.chunksPerDay === 35 ? 20 : p.chunksPerDay })),
      plannedChunks: 277,
      remainingChunks: 465,
    });
    const saga = buildSagaLayout(trail, '2026-12-26', levels);
    const finish = saga.levelMarkers.find((m) => m.kind === 'finish');
    expect(finish?.text).toContain('At the flag: into Level 5');
    expect(finish?.text).toContain('188 chunks to add');
    const interview = saga.levelMarkers.find((m) => m.kind === 'interview');
    expect(interview?.text).toContain('By interview: into Level 3');
  });

  it('no level groups means no markers; banners stay slim in layout', () => {
    const trail = buildPlanTrail({ ...base, phases, plannedChunks: 472, remainingChunks: 465 });
    const saga = buildSagaLayout(trail, '2026-12-26');
    expect(saga.levelMarkers).toEqual([]);
    // First node is today: slim label plus clear pin/bubble room,
    // so the bubble is never covered by the label above it.
    expect(saga.nodes[0].y - saga.banners[0].y).toBeGreaterThan(110);
    expect(saga.nodes[0].y - saga.banners[0].y).toBeLessThan(150);
  });
});

describe('saga history days', () => {
  it('yesterday shows as a done node with its actual count', () => {
    const trail = buildPlanTrail({
      ...base,
      phases: [
        { label: 'Light until final', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 4, focus: 'light' as const },
        { label: 'Heavy', start: '2026-12-29', end: '2027-01-11', chunksPerDay: 35, focus: 'mft' as const },
      ],
      plannedChunks: 472, remainingChunks: 465,
      history: { '2026-12-24': 6, '2026-12-25': 9, '2026-12-26': 1 },
    });
    expect(trail.start).toBe('2026-12-24');
    const saga = buildSagaLayout(trail, '2026-12-26');
    const yesterday = saga.nodes.find((n) => n.date === '2026-12-25')!;
    expect(yesterday.state).toBe('past');
    expect(yesterday.done).toBe(true);
    expect(yesterday.actualChunks).toBe(9);
    expect(yesterday.kind).toBe('history');
    // History gets one So far label, then the plan labels follow.
    expect(saga.banners[0].label).toBe('So far');
    expect(saga.banners[1].label).toBe('Light until final');
    // Today still clears its phase label and bubble space.
    const todayNode = saga.nodes.find((n) => n.state === 'today')!;
    const lightBanner = saga.banners[1];
    expect(todayNode.y - lightBanner.y).toBeGreaterThan(110);
  });

  it('a missed day inside the window is a rest node, not a check', () => {
    const trail = buildPlanTrail({
      ...base, phases: [], plannedChunks: 400,
      history: { '2026-12-23': 5, '2026-12-25': 7 },
    });
    const stones = buildTrailStones(trail, '2026-12-26');
    const missed = stones.find((s) => s.date === '2026-12-24')!;
    expect(missed.state).toBe('past');
    expect(missed.done).toBe(false);
    expect(missed.actualChunks).toBe(0);
    // Old history beyond the window does not stretch the map.
    const old = buildPlanTrail({
      ...base, phases: [], plannedChunks: 400,
      history: { '2026-12-10': 12 },
    });
    expect(old.start).toBe('2026-12-26');
  });
});
