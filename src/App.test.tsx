import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';
import { topics, units } from './data/curriculum';
import { audienceLabel, ETS_ORDER, mftCurriculum, PATH_STAGES, topicTags, topicsForPath } from './data/tags';
import { chunksDoneCount, completeChunk, emptyProgress } from './lib/progress';
const styles = Object.values(
  import.meta.glob('./styles.css', { query: '?raw', import: 'default', eager: true }),
)[0] as string;

describe('curriculum data', () => {
  it('ships the full curriculum with no personal progress attached', () => {
    expect(units).toHaveLength(6);
    expect(topics).toHaveLength(52);
    expect(topics.reduce((n, t) => n + t.chunks.length, 0)).toBe(483);
    expect(topics.reduce((n, t) => n + t.questions.length, 0)).toBe(433);
    expect(topics.reduce((n, t) => n + t.cards.length, 0)).toBe(264);
    for (const topic of topics) {
      expect(topic.chunks.length).toBeGreaterThanOrEqual(9);
      expect(topic.keyPoints.length).toBeGreaterThan(0);
    }
  });
});

describe('home screen', () => {
  it('renders the quest, the path, and every level', () => {
    const html = renderToString(<App />);
    expect(html).not.toContain('<h1>CS Duolingo</h1>');
    expect(html).toContain('Today&#x27;s quest');
    expect(html).toContain('Hash Maps &amp; Sets');
    for (const stage of PATH_STAGES.mft) expect(html).toContain(stage.title);
    // Fresh learner: nothing banked, no green claimed, and no
    // below-the-path Review or Progress sections duplicating the sheets.
    expect(html.replace(/<!-- -->/g, '')).not.toContain('>banked<');
    expect(html).not.toContain('review-section');
    expect(html).not.toContain('reference-stack');
    expect(html).not.toContain('How this works');
  });
});

describe('design batch', () => {
  it('quest card has no explanatory sentence, checkpoint starts locked with trophy', () => {
    const html = renderToString(<App />);
    expect(html).not.toContain('never owed');
    expect(html).not.toContain('small rounds done');
    expect(html).toContain('checkpoint-node trail-node locked');
    expect(html).toContain('trophy-icon');
    expect(html).toContain('home-layout');
    expect(html).toContain('path-column');
  });

  it('rings render one separated segment per chunk', () => {
    const html = renderToString(<App />);
    const segments = html.match(/stroke-dasharray/g) ?? [];
    expect(segments.length).toBe(394); // MFT Path chunks + Review ring segment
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
  it('tags every one of the 52 topics with ETS category and audience', () => {
    expect(Object.keys(topicTags)).toHaveLength(52);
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

  it('interview path hides MFT-only topics; MFT curriculum map hides interview-only', () => {
    const interview = topicsForPath(topics, 'interview');
    expect(interview.every((t) => topicTags[t.id].audience !== 'mft')).toBe(true);
    expect(interview.some((t) => t.id === 'hash-map')).toBe(true);
    expect(interview.some((t) => t.id === 'automata')).toBe(false);
    expect(interview.some((t) => t.id === 'two-pointers-sliding-window')).toBe(true);
    expect(interview.some((t) => t.id === 'dynamic-programming')).toBe(true);
    expect(topicsForPath(topics, 'mft')).toHaveLength(42);
    expect(interview).toHaveLength(39);
    // Interview core first; MFT in ETS-weight order with Systems early.
    expect(interview[0].id).toBe('hash-map');
    expect(topicsForPath(topics, 'mft')[2].id).toBe('ets-test-craft');
    const mftOrder = topicsForPath(topics, 'mft').map((t) => t.id);
    expect(mftOrder.indexOf('operating-systems')).toBeLessThan(mftOrder.indexOf('big-o'));
    for (const id of ['binary-search-patterns', 'prefix-sums', 'intervals', 'heap-top-k', 'graph-traversal-patterns', 'bit-basics', 'logic-estimation', 'system-design-basics']) {
      expect(interview.some((t) => t.id === id), id).toBe(true);
      expect(mftOrder).not.toContain(id);
    }
    expect(mftOrder).toContain('ets-test-craft');
    expect(interview.some((t) => t.id === 'ets-test-craft')).toBe(false);
    // The MFT curriculum map in the menu mirrors the MFT Path topics.
    const groups = mftCurriculum(topics);
    const mftTopics = groups.flatMap((g) => g.topics);
    expect(mftTopics).toHaveLength(42);
    expect(mftTopics.every((t) => topicTags[t.id].audience !== 'interview')).toBe(true);
    // Heaviest ETS category (Programming) leads, weights attached.
    expect(groups[0].category).toBe('Programming');
    expect(groups[0].weight).toContain('21–27%');
    expect(groups.map((g) => g.category)).toEqual(ETS_ORDER.map((e) => e.category));
  });

  it('progress is shared: chunks done on one path are green on the other', () => {
    // One progress store keyed by topic/chunk id; paths only filter which
    // topics render, so green can never diverge between the two paths.
    const hashMap = topics.find((t) => t.id === 'hash-map')!;
    let progress = emptyProgress();
    progress = completeChunk(progress, hashMap, hashMap.chunks[0].id);
    progress = completeChunk(progress, hashMap, hashMap.chunks[1].id);
    for (const mode of ['mft', 'interview'] as const) {
      const shown = topicsForPath(topics, mode).find((t) => t.id === 'hash-map')!;
      expect(shown).toBe(hashMap);
      expect(chunksDoneCount(progress, shown)).toBe(2);
      expect(progress.topics['hash-map'].chunksDone[hashMap.chunks[0].id]).toBeTruthy();
    }
    // And the MFT curriculum map reads the same store.
    const inMap = mftCurriculum(topics)
      .flatMap((g) => g.topics)
      .find((t) => t.id === 'hash-map')!;
    expect(chunksDoneCount(progress, inMap)).toBe(2);
    // Vice versa: an MFT-only topic done on the MFT Path is the same record the
    // curriculum map shows, even though Interview Path hides the topic.
    const automata = topics.find((t) => t.id === 'automata')!;
    progress = completeChunk(progress, automata, automata.chunks[0].id);
    expect(topicsForPath(topics, 'interview').some((t) => t.id === 'automata')).toBe(false);
    const automataInMap = mftCurriculum(topics)
      .flatMap((g) => g.topics)
      .find((t) => t.id === 'automata')!;
    expect(chunksDoneCount(progress, automataInMap)).toBe(1);
  });

  it('home renders dashboard, Interview/MFT toggle, chips, and bottom nav', () => {
    const html = renderToString(<App />);
    expect(html).toContain('dashboard');
    expect(html).toContain('Interview Path');
    expect(html).toContain('MFT Path');
    expect(html).not.toContain('>All<');
    // Audience notation chips are visible on path nodes.
    expect(html).toContain('MFT only');
    expect(html).toContain('>Both<');
    expect(audienceLabel('interview')).toBe('Interview only');
    expect(audienceLabel('mft')).toBe('MFT only');
    expect(audienceLabel('both')).toBe('Both');
    expect(styles).toContain('.tag-chip.audience-interview');
    expect(styles).toContain('.tag-chip.audience-mft');
    expect(styles).toContain('.tag-chip.audience-both');
    // Bottom nav replaces the hamburger list: Path / Plan / Practice /
    // More, with Practice and More opening a compact icon grid.
    expect(html).toContain('bottom-nav');
    for (const label of ['>Path<', '>Plan<', '>Practice<', '>More<']) {
      expect(html).toContain(label);
    }
    expect(html).not.toContain('aria-label="Open menu"');
    const appSource = Object.values(import.meta.glob('./App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(appSource).toContain('nav-sheet');
    expect(appSource).toContain('nav-grid');
    expect(appSource).toContain('nav-badge');
    expect(appSource).not.toContain('menu-panel');
    expect(styles).toContain('.bottom-nav');
    expect(styles).toContain('.nav-grid');
    // No explaining paragraphs where a visual should speak.
    expect(appSource).not.toContain('Bigger node, more chunks that day');
    expect(appSource).not.toContain('saga-key');
    expect(appSource).toContain('stat-chips');
    // Home is the path: quest header over the trail, pin on current node.
    expect(appSource).toContain('home-quest-header');
    expect(appSource).toContain('top-dash');
    expect(styles).toMatch(/\.top-dash \{[^}]*position: sticky;/);
    expect(appSource).toContain('topic-pin');
    expect(styles).toContain('.home-quest-header');
    // Connection chunks sit at level ends; decay fades done segments.
    expect(appSource).toContain('connection-node');
    // Connection nodes are disc-only on the trail: icon plus tiny
    // pair initials, no title/pair text beside them. The title is
    // inside the opened connection.
    expect(appSource).toContain('connection-initials');
    expect(appSource).not.toContain('<span className="topic-label">{connection.title}</span>');
    expect(appSource).toContain('<h2>{connection.title}</h2>');
    // Disc only: no rectangle behind connection/checkpoint nodes.
    expect(styles).toMatch(
      /\.connection-node\.trail-node, \.checkpoint-node\.trail-node \{[^}]*background: none; border: none; box-shadow: none;/,
    );
    // Review ring segments have wide, visible gaps.
    expect(appSource).toContain('Math.min(16, (circumference / reviewSegments) * 0.38)');
    expect(appSource).toContain('glowForTopic');
    expect(appSource).not.toContain('Coverage map by ETS category');
    expect(appSource).not.toContain('Download a backup file');
    // Plan page decluttered: saga, collapsed math, Dates, phases only.
    expect(appSource).not.toContain('Where you stand');
    expect(appSource).not.toContain('plan-headline');
    expect(appSource).not.toContain('Progress by path');
    expect(appSource).toContain('How the math works');
    expect(appSource.match(/Fix my plan/g)).toHaveLength(1);
    // Plan page: vertical saga map, one winding node per day sized by
    // effort with the count inside, phase banners, cracked gap nodes,
    // pale buffer, green checks behind, one pace line.
    expect(appSource).toContain('PlanTrailView');
    expect(appSource).toContain('buildSagaLayout');
    expect(appSource).toContain('saga-map');
    expect(appSource).toContain('saga-node');
    expect(appSource).toContain('saga-banner');
    expect(appSource).toContain('saga-crack');
    expect(appSource).toContain('saga-today-bubble');
    expect(appSource).toContain('saga-pin');
    expect(appSource).not.toContain('saga-character');
    expect(appSource).toContain('saga-check');
    expect(appSource).toContain('saga-count-badge');
    expect(appSource).toContain('saga-date-pill');
    expect(appSource).not.toContain('Side flags show');
    expect(appSource).toContain('saga-stage-marker');
    expect(appSource).toContain('stageGroups');
    expect(styles).toContain('.saga-stage-marker');
    expect(styles).toContain('.marker-interview');
    expect(styles).toContain('.marker-finish');
    // Phase labels are slim left-aligned date pills, not level
    // headers: date first in the markup, pill radius, accent edge,
    // left anchored so the trail reads continuous through them.
    expect(appSource.indexOf('shortDate(banner.start)'))
      .toBeLessThan(appSource.indexOf('{banner.label}'));
    expect(styles).toMatch(/\.saga-banner \{[^}]*border-radius: 999px;/);
    expect(styles).toContain('border-left: 6px solid var(--banner-accent)');
    expect(styles).toMatch(/\.saga-banner \{[^}]*left: 2px;[^}]*text-align: left;/);
    // Effort temperature: cool light, warm heavy; thicker trail.
    expect(styles).toMatch(/\.saga-link \{[^}]*stroke-width: 7;/);
    expect(styles).toContain('.saga-node.node-future.effort-heavy');
    // History nodes carry actual counts; rest days are not checks.
    expect(appSource).toContain('history,');
    expect(appSource).toContain('node.actualChunks');
    expect(appSource).toContain('node-rest');
    expect(appSource).not.toContain('snake-path');
    expect(appSource).not.toContain('trail-stone');
    expect(styles).toContain('.saga-node.node-kind-gap');
    expect(styles).toContain('.saga-node.node-kind-buffer');
    expect(styles).toContain('.saga-banner');
    expect(styles).toContain('.saga-decoration');
    // Meaningful landmarks only, decorative SVG: pin on today,
    // coffee on heavy stretches, moon on buffer. No random scenery,
    // no smiley character.
    for (const kind of ['sprout', 'flag', 'briefcase', 'finish-flag', 'trophy', 'pin', 'coffee', 'moon']) {
      expect(appSource).toContain(`'${kind}'`);
    }
    expect(appSource).not.toContain("'tree'");
    expect(appSource).not.toContain("'character'");
    expect(appSource).toContain('LandmarkIcon');
    expect(styles).toContain('.plan-landmark-icon');
    expect(styles).toContain('.saga-node.node-today');
    expect(styles).toContain('animation: saga-pulse');
    expect(appSource.indexOf('<PlanTrailView')).toBeLessThan(
      appSource.indexOf('How the math works'),
    );
    // Home: slim journey strip instead of the mini path or plan
    // paragraphs, balanced action row, short review explanation.
    expect(appSource).toContain('<PlanTrailView progress={progress} compact onOpenPlan=');
    expect(appSource).toContain('JourneyStrip');
    expect(appSource).toContain('journey-strip');
    expect(appSource).toContain('journey-dots');
    // No guilt chip on home: the strip itself is the neutral Plan link.
    expect(appSource).not.toContain('Tap to fix');
    expect(appSource).not.toContain('chunks short');
    expect(appSource).not.toContain('countdown-chip');
    expect(appSource).not.toContain('zoomTrailStones');
    expect(styles).toContain('.journey-strip');
    expect(styles).toContain('.journey-dots');
    expect(styles).not.toContain('.journey-gap');
    expect(styles).toContain('.saga-link.broken');
    // One Review ring on home; Mixed and Mock live in Practice only.
    expect(appSource).toContain('review-ring-button');
    expect(appSource).toContain('review-seg');
    expect(appSource).not.toContain('dashboard-actions');
    expect(appSource).not.toContain('Continue {current.short}');
    expect(appSource).not.toContain('<span className="button-main">Mock</span>');
    expect(appSource).toContain('Say it out loud');
    expect(appSource).toContain('days to interview');
    expect(appSource).toContain('days to MFT');
    // Jump arrow only while the current topic is offscreen, no visible text.
    expect(appSource).toContain('next && !currentVisible');
    expect(appSource).toContain('className="jump-arrow"');
    expect(appSource).not.toContain('Jump to {next.label}');
    expect(styles).toMatch(/\.jump-arrow \{[^}]*right: 16px;[^}]*width: 48px; height: 48px;[^}]*border-radius: 50%;/);
    expect(appSource).toContain('IntersectionObserver');
    expect(appSource).not.toContain('quest-pace pace-');
    expect(appSource).not.toContain('Shakiest first');
    expect(styles).toMatch(/\.dashboard-chip \.button-main,\s*\.dashboard-chip \.button-sub \{\s*white-space: normal; overflow: visible;/);
    expect(appSource).toContain('proposalEditing');
    expect(appSource).toContain('Total by');
    expect(appSource).toContain('days ×');
    expect(appSource).toContain('covers every chunk');
    expect(appSource).toContain('trailLinkPath');
    expect(appSource).toContain('aria-label="Dates"');
    expect(appSource).not.toContain('aria-label="MFT date"');
    expect(appSource).not.toContain('aria-label="Interview date"');
    // Chunky 3D nodes, muted future, heavy glow, green past.
    expect(styles).toMatch(/\.saga-node \{[^}]*border-radius: 50%;[^}]*box-shadow: 0 5px 0/);
    expect(styles).toContain('.saga-node.node-past');
    expect(styles).toContain('.saga-node.node-future.effort-heavy');
    expect(styles).toContain('stroke-dasharray: 0.1 11');
    expect(appSource).not.toContain('plan-stats');
    expect(styles).toContain('.mft-progress-fill');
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

  it('home top: no Continue button, one Review ring, arrow pill only', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).not.toMatch(/Continue [A-Z]/);
    expect(html).not.toContain('continue-button');
    expect(html).toContain('review-ring-button');
    expect(html).toContain('>Review<');
    expect(html).not.toContain('>Mixed<');
    expect(html).not.toContain('>Mock<');
    expect(html).toContain('journey-strip');
    expect(html).toContain('bottom-nav');
    // Quest is Learn only; no Review bar inside it.
    expect(html).toContain('>Learn<');
    expect(html).not.toContain('due and flagged');
    // Sticky top dash carries streak/freezes/hearts/XP; no chunk
    // count line in the quest; Review ring stays beside the quest.
    expect(html).toContain('top-dash');
    expect(html).not.toContain('quest-progress-line');
    expect(html).not.toContain('green overall');
    expect(html.indexOf('top-dash')).toBeLessThan(html.indexOf('review-ring-button'));
    // The sticky dash is the very top thing, above the title and
    // the Interview/MFT path toggle.
    expect(html.indexOf('top-dash')).toBeLessThan(html.indexOf('app-header'));
    expect(html.indexOf('top-dash')).toBeLessThan(html.indexOf('path-toggle'));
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
    for (const id of ['two-pointers-sliding-window', 'dynamic-programming', 'binary-search-patterns', 'prefix-sums', 'intervals', 'heap-top-k', 'graph-traversal-patterns', 'bit-basics', 'logic-estimation', 'system-design-basics', 'ets-test-craft']) {
      const topic = topics.find((t) => t.id === id)!;
      expect(topic.unit).toBeTruthy();
      expect(topicTags[id].audience).toBe(id === 'ets-test-craft' ? 'mft' : 'interview');
      expect(topic.chunks.map((c) => c.kind)).toEqual([
        'learn', 'learn', 'learn', 'matching', 'flashcards', 'spot',
        'practice', 'teachback', 'interview',
      ]);
      expect(topic.questions.length).toBeGreaterThanOrEqual(4);
      expect(topic.cards.length).toBeGreaterThanOrEqual(5);
    }
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('MFT only');
    expect(html).not.toContain('Cover the whole ETS test');
    expect(html).not.toContain('Learn the topics interviews actually ask');
    expect(html).not.toContain('Chips mark every topic');
    // Export/Import live in the More sheet as data rows, not on home.
    expect(html).not.toContain('Export progress');
    const appSource2 = Object.values(import.meta.glob('./App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(appSource2).toContain('Save a progress file');
    expect(appSource2).toContain('Replace from a file');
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

  it('dashboard is compact: one Review ring, no action row towers', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('review-ring-button');
    expect(html).not.toContain('dashboard-secondary-grid');
    expect(html).not.toContain('>Boss<');
    expect(html).not.toContain('>Teach<');
    expect(html).not.toContain('>Glossary<');
    expect(html).not.toContain('>Coding<');
    expect(html).not.toContain('>MFT sim<');
    expect(html).toContain('>Review<');
    expect(html).not.toContain('>Mixed<');
    expect(html).not.toContain('>Mock<');
    expect(html).toContain('journey-strip');
    // No confidence ranking anywhere on the home screen.
    expect(html.toLowerCase()).not.toContain('confident');
    // Long labels that overflowed narrow phone columns are gone.
    expect(html).not.toContain('Coding patterns');
    expect(html).not.toContain('MFT simulation');
    expect(styles).toContain('grid-template-columns: repeat(3, minmax(0, 1fr))');
    expect(styles).toContain('.dashboard-actions .primary.continue-button');
    expect(styles).toMatch(/\.dashboard-chip \{[^}]*min-width: 0;[^}]*overflow: hidden;/);
    expect(styles).toMatch(/\.dashboard-chip \.button-main \{[^}]*text-overflow: ellipsis;/);
    expect(styles).toMatch(/\.dashboard-chip\.review-deck-button:disabled \{[^}]*opacity: 0\.5;/);
  });

  it('path panel stretches full width so the path cannot squish left', () => {
    // Regression: align-items: start survived from the old desktop grid
    // into the flex column, shrink-wrapping the panel to banner width.
    expect(styles).toContain('.home-layout { align-items: stretch; }');
    expect(styles).toContain('.path-column { width: 100%; }');
    expect(styles).toContain('.path-column .unit, .path-column .path { width: 100%; }');
  });
});

describe('MFT date setup and countdown', () => {
  it('fresh learner sees the skippable first-run date setup', () => {
    const html = renderToString(<App />).replace(/<!-- -->/g, '');
    expect(html).toContain('When is your MFT?');
    expect(html).toContain('Not sure yet');
    expect(html).toContain('type="date"');
    expect(styles).toContain('.mft-countdown');
    expect(styles).toContain('.plan-card');
    expect(styles).toContain('.effort-option');
    // Bottom nav is viewport-fixed and thumb-reachable; the sheet
    // above it fits the phone width.
    expect(styles).toMatch(/\.bottom-nav \{[^}]*position: fixed/);
    expect(styles).toContain('max-width: calc(100vw - 20px)');
    expect(styles).toContain('overflow-x: hidden');
    const appSource = Object.values(
      import.meta.glob('./App.tsx', { query: '?raw', import: 'default', eager: true }),
    )[0] as string;
    expect(appSource).not.toContain('menu-wrap');
  });

  it('short applied plan offers one-tap fix with preview, and gap line separates average from heavy', () => {
    const appSource = Object.values(
      import.meta.glob('./App.tsx', { query: '?raw', import: 'default', eager: true }),
    )[0] as string;
    expect(appSource).toContain('>\n            Fix my plan\n');
    expect(appSource).not.toContain('Fix my plan to finish everything');
    expect(appSource).toContain('fixAppliedPlan(plan.phases');
    expect(appSource).not.toContain('the new math before anything applies');
    expect(appSource).toContain('if every day were equal${plan.pace.heavyRequiredPerDay');
    expect(appSource).not.toContain('chunks short · needs ~${plan.pace.requiredPerDay}/day`');
    expect(styles).toContain('.plan-fix-button');
  });
});

describe('audit dec26: path, nav, grouping, copy', () => {
  const appSource = Object.values(
    import.meta.glob('./App.tsx', { query: '?raw', import: 'default', eager: true }),
  )[0] as string;

  it('home path connector is a measured S-curve, not a straight line', () => {
    expect(styles).not.toContain('.path::before');
    expect(appSource).toContain('PathTrail');
    expect(appSource).toContain('data-trail-anchor');
    expect(appSource).toContain('path-connector');
    // Same dotted language as the plan saga, green only behind done nodes.
    expect(styles).toMatch(/\.path-link \{[^}]*stroke-dasharray: 0\.1 11;/);
    expect(styles).toContain('.path-link.done');
    // Anchors on topic discs, connection badges, and checkpoint badges.
    expect(appSource.match(/data-trail-anchor/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it('jump arrow, update banner, sheet, and nav stack without overlap', () => {
    // Nav at the bottom, jump arrow above it in the right corner, banner above that.
    expect(styles).toMatch(/\.jump-arrow \{[^}]*bottom: calc\(92px \+ env\(safe-area-inset-bottom\)\); z-index: 52;/);
    expect(styles).toMatch(/\.update-banner \{[^}]*bottom: calc\(152px \+ env\(safe-area-inset-bottom\)\); z-index: 56;/);
    expect(styles).toMatch(/\.bottom-nav \{[^}]*z-index: 55;/);
    expect(styles).toMatch(/\.nav-sheet \{[^}]*bottom: calc\(92px \+ env\(safe-area-inset-bottom\)\); z-index: 54;/);
    expect(appSource).toContain('!currentVisible && !navSheet && !pendingImport');
  });

  it('bottom nav persists on browse surfaces, hidden in focused sessions', () => {
    for (const surface of ["browseChrome('path')", "browseChrome('plan')", "browseChrome('practice')", "browseChrome('more')"]) {
      expect(appSource).toContain(surface);
    }
    // Topic and coding list are browse; chunk/checkpoint/mock/boss/
    // simulation branches render no chrome.
    expect(appSource).toContain("nav={browseChrome('practice')}");
    const sessionBranch = (name: string) => {
      const start = appSource.indexOf(`view.name === '${name}'`);
      const end = appSource.indexOf("view.name ===", start + 10);
      return appSource.slice(start, end === -1 ? undefined : end);
    };
    for (const name of ['chunk', 'checkpoint', 'mock', 'boss', 'simulation']) {
      expect(sessionBranch(name), name).not.toContain('browseChrome');
    }
    // Correct active state plumbing.
    expect(appSource).toContain("aria-current={active === 'path' ? 'page' : undefined}");
    expect(appSource).toContain("aria-current={active === 'plan' ? 'page' : undefined}");
  });

  it('practice and more are grouped with stable slots and sublabels', () => {
    for (const heading of ['Due now', 'Perform', 'Test yourself', 'Reference', 'Your data', 'App']) {
      expect(appSource).toContain(`>${heading}<`);
    }
    // Flagged/Retest/Mixed render disabled at zero instead of vanishing.
    expect(appSource).toContain("disabled: flaggedCount === 0");
    expect(appSource).toContain("disabled: openErrors === 0");
    expect(appSource).toContain('disabled: !mixed');
    expect(appSource).toContain("'None flagged'");
    expect(appSource).toContain("'No open errors'");
    // Sublabels on the opaque tiles; data/app are list rows, not tiles.
    for (const sub of ['Say it out loud', 'Explain a topic', '66 questions · 2 hours', 'Coverage by category', 'Save a progress file', 'Replace from a file', 'Check for a new version']) {
      expect(appSource).toContain(sub);
    }
    expect(appSource).toContain('nav-row');
    expect(styles).toContain('.nav-group-heading');
    // Import is keyboard reachable: a real button, input not display:none.
    expect(appSource).toContain('importInputRef.current?.click()');
    expect(styles).not.toMatch(/\.import-input \{ display: none/);
  });

  it('plan and quest copy carries no machinery or guilt vocabulary', () => {
    for (const banned of ['slack', 'shortfall', 'absorb', 'carry forward', 'Honest check', 'Confidence check', 'weak spot', 'Gap:', 'chunks short']) {
      expect(appSource, banned).not.toContain(banned);
    }
    expect(appSource).not.toContain('plan.framing');
    expect(appSource).not.toContain('recalcLine');
    expect(appSource).not.toContain('planLine');
    // One pace line, inside the collapsed math.
    expect(appSource.match(/The pace:/g)).toHaveLength(1);
    expect(appSource.indexOf('How the math works')).toBeLessThan(appSource.indexOf('The pace:'));
    // Quest popup is a result, not an algorithm explanation.
    expect(appSource).toContain("questSummary.chunksToday} chunk");
  });

  it('one naming set: Path, Plan, Stage; topic page keeps its identity', () => {
    expect(appSource).not.toContain('← Home');
    expect(appSource).not.toContain('Your plan');
    expect(appSource).not.toContain('levelLabel');
    expect(appSource).toContain('topic-stage-banner');
    expect(appSource).toContain('findStage');
    expect(appSource).toContain('CHUNK_KIND_LABELS');
    for (const label of ["'Teach-back'", "'Spot it'", "'Flashcards'"]) {
      expect(appSource).toContain(label);
    }
    // Audience chip once on the topic page header, not on every chunk row.
    expect(appSource.match(/chunk-audience/g)).toHaveLength(1);
    // Path top declutter: pin only (no bubble), label beside the disc,
    // check badge is the one status indicator, slim one-line banner.
    expect(appSource).not.toContain('You are here');
    expect(appSource).not.toContain('topic-today-bubble');
    expect(appSource).not.toContain('path-intro-line');
    expect(appSource).not.toContain('stage.tagline');
    expect(appSource).toContain('topic-meta');
    expect(appSource).not.toContain('<span className="banked">banked</span>');
    expect(styles).toContain('.topic-meta.meta-left');
    expect(styles).toContain('.topic-meta.meta-right');
    // Plan today node is the pin, not solid green.
    expect(styles).toMatch(/\.saga-node\.node-today \{[^}]*background: var\(--surface\);/);
    expect(styles).not.toMatch(/\.saga-node\.node-today \{[^}]*background: #4ade80/);
  });
});
