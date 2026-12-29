import { formatMftDate, type PlanAnalytics } from '../lib/plan';
import { diffDaysISO, fitPlanToTest } from '../lib/planPhases';
import { chunksPlannedOn, placeCamps, pointAt, shareBy, TRAIL, weekOf, type Point } from '../lib/summit';
import type { Progress } from '../lib/types';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const line = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

/** A flag or camp label that stays inside the picture on either side. */
function Marker({ at, label, className }: { at: Point; label: string; className: string }) {
  const left = at[0] > 160;
  return (
    <g className={className} transform={`translate(${at[0]} ${at[1]})`}>
      <path d="M0 0V-24h15l-4 5 4 5H0" className="summit-flag" />
      <circle r="4" />
      <text x={left ? -8 : 20} y="-12" textAnchor={left ? 'end' : 'start'}>{label}</text>
    </g>
  );
}

export function SummitClimb({ plan, progress, today }: { plan: PlanAnalytics; progress: Progress; today: string }) {
  const doneByDay: Record<string, number> = {};
  for (const topic of Object.values(progress.topics)) {
    for (const date of Object.values(topic.chunksDone ?? {})) doneByDay[date] = (doneByDay[date] ?? 0) + 1;
  }
  // Upcoming days show the same fitted numbers the daily quest will ask for.
  const schedule = {
    today,
    ...fitPlanToTest({
      remainingChunks: plan.remainingChunks + (doneByDay[today] ?? 0),
      phases: plan.phases,
      defaultChunksPerDay: plan.effort,
      today,
      mftDate: plan.mftDate,
    }),
  };
  const math = {
    ...schedule,
    doneChunks: plan.doneChunks,
    totalChunks: plan.totalChunks,
    doneToday: doneByDay[today] ?? 0,
  };
  const here = pointAt(plan.totalChunks ? plan.doneChunks / plan.totalChunks : 0);
  const percent = Math.round((plan.doneChunks / Math.max(1, plan.totalChunks)) * 100);
  const interview = progress.interviewDate && progress.interviewDate >= today ? progress.interviewDate : null;
  const camps = schedule.phases.filter((p) => p.end >= today);
  const interviewPoint = interview ? pointAt(shareBy(interview, math)).point : null;
  const badges = placeCamps(
    camps.flatMap((phase, i) => {
      if (phase.start <= today) return [];
      const share = shareBy(phase.start, math);
      const { point } = pointAt(share);
      // A camp you are practically standing on would hide under your dot.
      const underYou = Math.hypot(point[0] - here.point[0], point[1] - here.point[1]) < 24;
      return share >= 0.97 || underYou ? [] : [{ number: i + 1, point }];
    }),
    interviewPoint ? [interviewPoint] : [],
  );
  const summitLabel = plan.mftDate ? `MFT · ${formatMftDate(plan.mftDate)}` : 'Your summit';
  const headline = plan.daysLeft !== null && plan.daysLeft > 0
    ? `${plan.daysLeft} days to the summit`
    : plan.daysLeft === 0 ? 'Summit day' : 'Pick your summit date';
  const reach = plan.mftDate && plan.daysLeft !== null && plan.daysLeft > 0
    ? shareBy(plan.mftDate, math)
    : null;

  return (
    <div className="summit">
      <header className="summit-head">
        <h3>{headline}</h3>
        <p>
          {plan.doneChunks} of {plan.totalChunks} chunks · {percent}% climbed
          {plan.pace && <> · {plan.pace.onPace ? 'on pace' : 'goals raised to finish on time'}</>}
        </p>
      </header>

      <svg viewBox="0 0 320 400" className="summit-scene" role="img"
        aria-label={`Summit climb: ${percent}% of the way. ${headline}.`}>
        <g className="summit-stars">
          {[[30, 40], [70, 92], [268, 52], [292, 118], [44, 168], [250, 160]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />
          ))}
        </g>
        <path className="summit-far" d="M0 300 70 170 130 260 232 130 320 270V400H0z" />
        <path className="summit-mountain" d="M160 56 320 372V400H0v-28z" />
        <path className="summit-snow" d="M160 56 196 127 178 116 164 132 147 115 124 127z" />
        <path className="summit-trail" d={line(TRAIL)} />
        <path className="summit-climbed" d={line(here.passed)} />
        {badges.map((camp) => {
          const label = camp.numbers.length > 1
            ? `${camp.numbers[0]}–${camp.numbers[camp.numbers.length - 1]}`
            : `${camp.numbers[0]}`;
          const width = camp.numbers.length > 1 ? 34 : 20;
          return (
            <g key={label} className="summit-camp" transform={`translate(${camp.point[0]} ${camp.point[1]})`}>
              <rect x={-width / 2} y="-10" width={width} height="20" rx="10" />
              <text y="4" textAnchor="middle">{label}</text>
            </g>
          );
        })}
        {interview && interviewPoint && (
          <Marker className="summit-interview" at={interviewPoint}
            label={`Interview · ${formatMftDate(interview)}`} />
        )}
        <Marker className="summit-goal" at={TRAIL[TRAIL.length - 1]} label={summitLabel} />
        <g className="summit-you" transform={`translate(${here.point[0]} ${here.point[1]})`}>
          <circle className="summit-you-halo" r="17" />
          <circle className="summit-you-dot" r="10" />
          <text y="27" textAnchor="middle">You</text>
        </g>
      </svg>

      {reach !== null && reach < 0.999 && (
        <p className="summit-note">At this pace you reach {Math.round(reach * 100)}% by test day.</p>
      )}

      <div className="summit-week" aria-label="This week">
        <p>This week</p>
        <ul>
          {weekOf(today).map((date, i) => {
            const done = doneByDay[date] ?? 0;
            const after = plan.mftDate !== null && diffDaysISO(plan.mftDate, date) >= 0;
            const planned = after ? 0 : chunksPlannedOn(date, schedule);
            const state = date === today ? 'today' : date > today ? 'ahead' : done > 0 ? 'done' : 'rest';
            const value = date < today ? done
              : date === today ? (planned && done >= planned ? '✓' : `${done}/${planned}`)
              : planned || '–';
            return (
              <li key={date} className={`summit-day ${state}`}
                aria-label={`${formatMftDate(date)}: ${date <= today ? `${done} done` : `${planned} planned`}`}>
                <span aria-hidden="true">{state === 'done' ? '✓' : state === 'rest' ? '·' : value}</span>
                <small aria-hidden="true">{DAY_LETTERS[i]}</small>
              </li>
            );
          })}
        </ul>
      </div>

      {camps.length > 0 && (
        <ol className="summit-camps">
          {camps.map((phase, i) => (
            <li key={phase.start} className={phase.start <= today ? 'current' : undefined}>
              <span>{i + 1}</span>
              <div>
                <strong>{phase.label}</strong>
                <small>
                  {formatMftDate(phase.start)} – {formatMftDate(phase.end)} · {phase.chunksPerDay} a day
                </small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
