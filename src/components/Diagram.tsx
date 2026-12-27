// Accessible inline-SVG diagrams for CS concepts. Theme-aware via the
// CSS variables in styles.css (--ink, --accent, --soft, ...), so every
// diagram follows light/dark mode automatically. No external deps.
import type { ReactNode } from 'react';

export type DiagramKind =
  | 'bst' | 'bfs-dfs' | 'fsm' | 'fetch-decode-execute' | 'linked-list'
  | 'stack-queue' | 'hash-table' | 'recursion-tree' | 'heap'
  | 'sorting-trace' | 'graph-representations'
  | 'binary-search' | 'binary-boundary' | 'prefix-sums' | 'intervals'
  | 'top-k-heap' | 'grid-islands' | 'two-pointers' | 'sliding-window'
  | 'bit-operations';

const INK = 'var(--ink)';
const ACCENT = 'var(--accent)';
const MUTED = 'var(--muted)';
const SOFT = 'var(--soft)';
const SURFACE = 'var(--surface)';
const NAVY = 'var(--navy)';
const GOLD = 'var(--gold)';

/* ---------- small drawing helpers ---------- */

function T({ x, y, children, size = 14, weight, fill = INK, anchor = 'middle', mono }: {
  x: number; y: number; children: ReactNode; size?: number; weight?: number;
  fill?: string; anchor?: 'middle' | 'start' | 'end'; mono?: boolean;
}) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor}
      fontFamily={mono ? 'ui-monospace, monospace' : 'inherit'} dominantBaseline="central">
      {children}
    </text>
  );
}

function Head({ x, y, angle, color = INK }: { x: number; y: number; angle: number; color?: string }) {
  const s = 10, spread = 0.42;
  const p = (a: number) => `${x - s * Math.cos(a)},${y - s * Math.sin(a)}`;
  return <polygon points={`${x},${y} ${p(angle - spread)} ${p(angle + spread)}`} fill={color} />;
}

/** Straight arrow from (x1,y1) to (x2,y2); `pad` stops the tip short of the target. */
function Arrow({ x1, y1, x2, y2, color = INK, pad = 0, dash }: {
  x1: number; y1: number; x2: number; y2: number; color?: string; pad?: number; dash?: boolean;
}) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const tx = x2 - (dx / len) * pad, ty = y2 - (dy / len) * pad;
  return (
    <g>
      <line x1={x1} y1={y1} x2={tx} y2={ty} stroke={color} strokeWidth={2}
        strokeDasharray={dash ? '5 4' : undefined} />
      <Head x={tx} y={ty} angle={Math.atan2(dy, dx)} color={color} />
    </g>
  );
}

function Edge({ x1, y1, x2, y2, color = MUTED }: { x1: number; y1: number; x2: number; y2: number; color?: string }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2} />;
}

/** Circle node with a label and an optional small order badge (top-right). */
function Node({ x, y, label, r = 21, fill = SOFT, stroke = INK, badge }: {
  x: number; y: number; label: ReactNode; r?: number; fill?: string; stroke?: string; badge?: ReactNode;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth={2} />
      <T x={x} y={y + 1} size={15} weight={700}>{label}</T>
      {badge !== undefined && (
        <g>
          <circle cx={x + r - 2} cy={y - r + 2} r={10} fill={ACCENT} />
          <T x={x + r - 2} y={y - r + 2} size={11} weight={800} fill="#fff">{badge}</T>
        </g>
      )}
    </g>
  );
}

function Box({ x, y, w, h, label, sub, fill = SOFT, stroke = INK, size = 15 }: {
  x: number; y: number; w: number; h: number; label: ReactNode; sub?: ReactNode;
  fill?: string; stroke?: string; size?: number;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={fill} stroke={stroke} strokeWidth={2} />
      <T x={x + w / 2} y={y + h / 2 + (sub ? -9 : 1)} size={size} weight={700}>{label}</T>
      {sub && <T x={x + w / 2} y={y + h / 2 + 13} size={11.5} fill={MUTED}>{sub}</T>}
    </g>
  );
}

/* ---------- the diagrams (viewBox width 420, fonts >= 11) ---------- */

function bst() {
  const n: [number, number, string][] = [
    [210, 52, '8'], [108, 122, '3'], [312, 122, '10'],
    [54, 192, '1'], [162, 192, '6'], [366, 192, '14'],
  ];
  return (
    <g>
      <T x={104} y={18} size={13} weight={700} fill={ACCENT}>left: smaller</T>
      <T x={316} y={18} size={13} weight={700} fill={NAVY}>right: bigger</T>
      <Edge x1={210} y1={52} x2={108} y2={122} /><Edge x1={210} y1={52} x2={312} y2={122} />
      <Edge x1={108} y1={122} x2={54} y2={192} /><Edge x1={108} y1={122} x2={162} y2={192} />
      <Edge x1={312} y1={122} x2={366} y2={192} />
      {n.map(([x, y, v], i) => (
        <Node key={v} x={x} y={y} label={v} r={23}
          fill={i === 0 ? ACCENT : SOFT} stroke={i === 0 ? ACCENT : INK} />
      ))}
      <T x={210} y={53} size={15} weight={800} fill="#fff">8</T>
    </g>
  );
}

function bfsDfs() {
  // Same tree in both panels: A children B,C; B child D; C child E.
  const panel = (cx: number, title: string, sub: string, order: Record<string, number>, seq: string) => {
    const pos: Record<string, [number, number]> = {
      A: [cx, 66], B: [cx - 56, 128], C: [cx + 56, 128], D: [cx - 56, 190], E: [cx + 56, 190],
    };
    return (
      <g key={title}>
        <T x={cx} y={20} size={15} weight={800}>{title}</T>
        <T x={cx} y={40} size={11.5} fill={MUTED}>{sub}</T>
        {(['AB', 'AC', 'BD', 'CE'] as const).map((e) => (
          <Edge key={e} x1={pos[e[0]][0]} y1={pos[e[0]][1]} x2={pos[e[1]][0]} y2={pos[e[1]][1]} />
        ))}
        {Object.entries(pos).map(([k, [x, y]]) => (
          <Node key={k} x={x} y={y} label={k} r={20} badge={order[k]} />
        ))}
        <T x={cx} y={238} size={13.5} weight={700} fill={ACCENT}>{seq}</T>
      </g>
    );
  };
  return (
    <g>
      {panel(105, 'BFS', 'level by level (queue)', { A: 1, B: 2, C: 3, D: 4, E: 5 }, 'A → B → C → D → E')}
      <line x1={210} y1={14} x2={210} y2={248} stroke="var(--border)" strokeWidth={2} />
      {panel(315, 'DFS', 'deep first (stack)', { A: 1, B: 2, D: 3, C: 4, E: 5 }, 'A → B → D → C → E')}
    </g>
  );
}

function fsm() {
  const y = 140;
  const loop = (x: number, label: string) => (
    <g key={x}>
      <path d={`M ${x - 15} ${y - 26} C ${x - 34} ${y - 78}, ${x + 34} ${y - 78}, ${x + 15} ${y - 26}`}
        fill="none" stroke={INK} strokeWidth={2} />
      <Head x={x + 15} y={y - 26} angle={Math.PI / 2.6} />
      <T x={x} y={y - 84} size={14} weight={700} fill={ACCENT}>{label}</T>
    </g>
  );
  return (
    <g>
      <Arrow x1={14} y1={y} x2={62} y2={y} />
      <T x={38} y={y - 18} size={12} fill={MUTED}>start</T>
      {loop(95, 'b')}{loop(225, 'a')}{loop(350, 'a, b')}
      <Arrow x1={125} y1={y} x2={192} y2={y} pad={2} />
      <T x={160} y={y - 16} size={14} weight={700} fill={ACCENT}>a</T>
      <Arrow x1={255} y1={y} x2={317} y2={y} pad={2} />
      <T x={288} y={y - 16} size={14} weight={700} fill={ACCENT}>b</T>
      <Node x={95} y={y} label="q0" r={30} />
      <Node x={225} y={y} label="q1" r={30} />
      <circle cx={350} cy={y} r={30} fill={SOFT} stroke={INK} strokeWidth={2} />
      <circle cx={350} cy={y} r={23} fill="none" stroke={ACCENT} strokeWidth={2} />
      <T x={350} y={y + 1} size={15} weight={700}>q2</T>
      <T x={350} y={y + 50} size={12} weight={700} fill={ACCENT}>accept</T>
      <T x={95} y={y + 50} size={12} fill={MUTED}>no a yet</T>
      <T x={225} y={y + 50} size={12} fill={MUTED}>just saw a</T>
    </g>
  );
}

function fetchDecodeExecute() {
  return (
    <g>
      <Box x={145} y={22} w={130} h={52} label="1 · Fetch" sub="get next instruction" fill={SOFT} stroke={ACCENT} />
      <Box x={28} y={168} w={140} h={52} label="2 · Decode" sub="work out what it means" />
      <Box x={252} y={168} w={140} h={52} label="3 · Execute" sub="do the operation" />
      <Arrow x1={168} y1={74} x2={112} y2={164} pad={4} color={ACCENT} />
      <Arrow x1={172} y1={194} x2={248} y2={194} pad={2} color={ACCENT} />
      <Arrow x1={338} y1={164} x2={282} y2={78} pad={4} color={ACCENT} />
      <T x={210} y={128} size={13} weight={700} fill={MUTED}>then repeat,</T>
      <T x={210} y={148} size={13} weight={700} fill={MUTED}>billions of times a second</T>
      <T x={210} y={246} size={12} fill={MUTED}>the program counter (PC) points to the next instruction</T>
    </g>
  );
}

function linkedList() {
  const vals = ['7', '3', '9'];
  return (
    <g>
      <T x={50} y={34} size={13} weight={700} fill={ACCENT}>head</T>
      <Arrow x1={50} y1={46} x2={50} y2={74} color={ACCENT} pad={2} />
      {vals.map((v, i) => {
        const x = 14 + i * 122;
        return (
          <g key={v}>
            <rect x={x} y={78} width={76} height={50} rx={8} fill={SOFT} stroke={INK} strokeWidth={2} />
            <line x1={x + 48} y1={78} x2={x + 48} y2={128} stroke={INK} strokeWidth={2} />
            <T x={x + 24} y={104} size={17} weight={800}>{v}</T>
            <circle cx={x + 62} cy={103} r={4} fill={ACCENT} />
            <T x={x + 24} y={146} size={11} fill={MUTED}>data</T>
            <T x={x + 62} y={146} size={11} fill={MUTED}>next</T>
            <Arrow x1={x + 66} y1={103} x2={x + 118} y2={103} color={ACCENT} pad={2} />
          </g>
        );
      })}
      <T x={398} y={104} size={14} weight={700} fill={MUTED} mono>null</T>
      <T x={210} y={182} size={12.5} fill={MUTED}>each node only knows the next one, so you walk the chain</T>
    </g>
  );
}

function stackQueue() {
  const item = (x: number, y: number, w: number, v: string, hot?: boolean) => (
    <g key={v + x}>
      <rect x={x} y={y} width={w} height={38} rx={8}
        fill={hot ? ACCENT : SOFT} stroke={hot ? ACCENT : INK} strokeWidth={2} />
      <T x={x + w / 2} y={y + 20} size={v.length > 2 ? 13 : 15} weight={800} fill={hot ? '#fff' : INK}>{v}</T>
    </g>
  );
  return (
    <g>
      <T x={105} y={20} size={15} weight={800}>Stack · LIFO</T>
      <T x={105} y={40} size={11.5} fill={MUTED}>last in, first out</T>
      <Arrow x1={78} y1={56} x2={78} y2={92} color={ACCENT} pad={2} />
      <T x={62} y={72} size={12} weight={700} fill={ACCENT}>push</T>
      <Arrow x1={132} y1={92} x2={132} y2={56} color={NAVY} pad={2} />
      <T x={152} y={72} size={12} weight={700} fill={NAVY}>pop</T>
      {item(55, 96, 100, 'C  ← top', true)}
      {item(55, 138, 100, 'B')}
      {item(55, 180, 100, 'A  ← first in')}
      <path d="M 45 92 L 45 228 L 165 228 L 165 92" fill="none" stroke={MUTED} strokeWidth={2} />
      <T x={105} y={248} size={12.5} fill={MUTED}>C comes out first</T>

      <line x1={210} y1={12} x2={210} y2={256} stroke="var(--border)" strokeWidth={2} />
      <T x={315} y={20} size={15} weight={800}>Queue · FIFO</T>
      <T x={315} y={40} size={11.5} fill={MUTED}>first in, first out</T>
      <Arrow x1={382} y1={70} x2={382} y2={104} color={ACCENT} pad={2} />
      <T x={382} y={58} size={12} weight={700} fill={ACCENT}>enqueue</T>
      <Arrow x1={248} y1={152} x2={248} y2={186} color={NAVY} pad={2} />
      <T x={248} y={202} size={12} weight={700} fill={NAVY}>dequeue</T>
      {item(224, 108, 48, 'A', true)}
      {item(278, 108, 48, 'B')}
      {item(332, 108, 48, 'C')}
      <T x={248} y={166} size={11.5} fill={MUTED}>front</T>
      <T x={356} y={166} size={11.5} fill={MUTED}>back</T>
      <T x={315} y={248} size={12.5} fill={MUTED}>A comes out first, like a line</T>
    </g>
  );
}

function hashTable() {
  const rows: (string[] | null)[] = [null, ['"cat"'], null, ['"dog"', '"pig"'], ['"owl"']];
  return (
    <g>
      <T x={210} y={20} size={13.5} weight={700} mono>bucket = hash(key) % 5</T>
      {rows.map((chain, i) => {
        const y = 42 + i * 44;
        return (
          <g key={i}>
            <T x={52} y={y + 19} size={13} weight={700} fill={MUTED} mono>{i}</T>
            <rect x={70} y={y} width={64} height={38} rx={8} fill={SOFT} stroke={INK} strokeWidth={2} />
            {!chain && <T x={102} y={y + 20} size={14} fill={MUTED}>empty</T>}
            {chain?.map((v, j) => {
              const x = 162 + j * 104;
              return (
                <g key={v}>
                  <Arrow x1={j === 0 ? 134 : x - 28} y1={y + 19} x2={x - 2} y2={y + 19}
                    color={ACCENT} pad={1} />
                  <rect x={x} y={y} width={76} height={38} rx={8} fill={SURFACE}
                    stroke={chain.length > 1 ? GOLD : INK} strokeWidth={2} />
                  <T x={x + 38} y={y + 20} size={13.5} weight={700} mono>{v}</T>
                </g>
              );
            })}
          </g>
        );
      })}
      <T x={210} y={276} size={12.5} weight={700} fill={GOLD}>collision: "dog" and "pig" both hashed to bucket 3,</T>
      <T x={210} y={294} size={12.5} weight={700} fill={GOLD}>so they chain together in that one bucket</T>
    </g>
  );
}

function recursionTree() {
  // fib(4) call tree; repeated subproblems are highlighted.
  const nodes: [number, number, number][] = [ // x, y, n
    [210, 36, 4], [108, 104, 3], [322, 104, 2],
    [56, 172, 2], [164, 172, 1], [272, 172, 1], [368, 172, 0],
    [30, 240, 1], [86, 240, 0],
  ];
  const edges: [number, number][] = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [3, 8]];
  return (
    <g>
      {edges.map(([a, b]) => (
        <Edge key={`${a}-${b}`} x1={nodes[a][0]} y1={nodes[a][1] + 16} x2={nodes[b][0]} y2={nodes[b][1] - 16} />
      ))}
      {nodes.map(([x, y, n], i) => {
        const repeated = n === 2 || n === 1;
        return (
          <g key={i}>
            <rect x={x - 29} y={y - 16} width={58} height={32} rx={9}
              fill={n === 2 ? GOLD : SOFT} stroke={repeated ? GOLD : INK} strokeWidth={2} />
            <T x={x} y={y + 1} size={13} weight={700} mono fill={n === 2 ? '#fff' : INK}>
              {`fib(${n})`}
            </T>
          </g>
        );
      })}
      <T x={262} y={240} size={12.5} weight={700} fill={GOLD}>fib(2) and fib(1) get</T>
      <T x={262} y={260} size={12.5} weight={700} fill={GOLD}>recomputed — memoize them</T>
    </g>
  );
}

function heap() {
  const n: [number, number, string][] = [
    [210, 40, '90'], [112, 104, '70'], [308, 104, '80'],
    [58, 168, '30'], [166, 168, '60'], [254, 168, '50'], [362, 168, '20'],
  ];
  const edges: [number, number][] = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
  return (
    <g>
      <T x={210} y={14} size={12.5} weight={700} fill={ACCENT}>max-heap: every parent ≥ its children</T>
      {edges.map(([a, b]) => (
        <Edge key={`${a}-${b}`} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} />
      ))}
      {n.map(([x, y, v], i) => (
        <Node key={v} x={x} y={y} label={v} r={22}
          fill={i === 0 ? ACCENT : SOFT} stroke={i === 0 ? ACCENT : INK} />
      ))}
      <T x={210} y={41} size={15} weight={800} fill="#fff">90</T>
      <T x={262} y={40} size={12} weight={700} fill={ACCENT} anchor="start">← max, always at the root</T>
      {n.map(([, , v], i) => {
        const x = 42 + i * 50;
        return (
          <g key={v}>
            <rect x={x} y={222} width={48} height={40} fill={i === 0 ? ACCENT : SOFT}
              stroke={INK} strokeWidth={1.5} />
            <T x={x + 24} y={243} size={14.5} weight={700} fill={i === 0 ? '#fff' : INK}>{v}</T>
            <T x={x + 24} y={278} size={11} fill={MUTED} mono>{i}</T>
          </g>
        );
      })}
      <T x={210} y={300} size={12} fill={MUTED} mono>parent of i is (i-1)/2 · children are 2i+1 and 2i+2</T>
    </g>
  );
}

function sortingTrace() {
  // Bubble sort on [5,2,4,1]; accent = locked into its final place.
  const rows: { label: string; vals: number[]; locked: number }[] = [
    { label: 'start', vals: [5, 2, 4, 1], locked: 0 },
    { label: 'pass 1', vals: [2, 4, 1, 5], locked: 1 },
    { label: 'pass 2', vals: [2, 1, 4, 5], locked: 2 },
    { label: 'sorted', vals: [1, 2, 4, 5], locked: 4 },
  ];
  return (
    <g>
      {rows.map((row, r) => {
        const y = 26 + r * 62;
        return (
          <g key={row.label}>
            <T x={74} y={y + 12} size={13} weight={700} fill={MUTED} anchor="end">{row.label}</T>
            {row.vals.map((v, i) => {
              const x = 88 + i * 80;
              const locked = i >= row.vals.length - row.locked;
              return (
                <g key={i}>
                  <rect x={x} y={y + 24 - v * 5} width={52} height={v * 5 + 14} rx={5}
                    fill={locked ? ACCENT : SOFT} stroke={locked ? ACCENT : INK} strokeWidth={1.5} />
                  <T x={x + 26} y={y + 31} size={14} weight={800} fill={locked ? '#fff' : INK}>{v}</T>
                </g>
              );
            })}
            {r < rows.length - 1 && (
              <Arrow x1={62} y1={y + 42} x2={62} y2={y + 58} color={MUTED} pad={1} />
            )}
          </g>
        );
      })}
      <T x={210} y={282} size={12} fill={MUTED}>each pass bubbles the biggest remaining value to the end</T>
    </g>
  );
}

function graphRepresentations() {
  const pos: Record<string, [number, number]> = { A: [62, 78], B: [152, 78], C: [152, 168], D: [62, 168] };
  const edges = ['AB', 'BC', 'CD', 'AC'];
  const matrix = [
    [0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 1], [0, 0, 1, 0],
  ];
  const letters = ['A', 'B', 'C', 'D'];
  return (
    <g>
      <T x={107} y={24} size={14} weight={800}>the graph</T>
      {edges.map((e) => (
        <Edge key={e} x1={pos[e[0]][0]} y1={pos[e[0]][1]} x2={pos[e[1]][0]} y2={pos[e[1]][1]} />
      ))}
      {letters.map((k) => <Node key={k} x={pos[k][0]} y={pos[k][1]} label={k} r={20} />)}
      <T x={107} y={216} size={12} fill={MUTED}>4 vertices, 4 edges</T>

      <line x1={205} y1={12} x2={205} y2={272} stroke="var(--border)" strokeWidth={2} />
      <T x={312} y={24} size={14} weight={800}>adjacency list</T>
      {['A: B, C', 'B: A, C', 'C: A, B, D', 'D: C'].map((s, i) => (
        <T key={s} x={238} y={52 + i * 24} size={13.5} anchor="start" mono>{s}</T>
      ))}
      <T x={312} y={162} size={14} weight={800}>adjacency matrix</T>
      {letters.map((k, i) => (
        <g key={k}>
          <T x={262 + i * 30} y={184} size={12} weight={700} fill={MUTED}>{k}</T>
          <T x={240} y={207 + i * 24} size={12} weight={700} fill={MUTED}>{k}</T>
        </g>
      ))}
      {matrix.map((row, r) => row.map((v, c) => (
        <g key={`${r}-${c}`}>
          <rect x={248 + c * 30} y={194 + r * 24} width={28} height={22}
            fill={v ? ACCENT : SOFT} stroke="var(--border)" strokeWidth={1} />
          <T x={262 + c * 30} y={206 + r * 24} size={12} weight={700} fill={v ? '#fff' : MUTED}>{v}</T>
        </g>
      )))}
    </g>
  );
}

/** One row of array cells; `states` marks each cell live, mid, gone, or found. */
function CellRow({ y, vals, states, x0 = 28, w = 48 }: {
  y: number; vals: (string | number)[]; states: ('live' | 'mid' | 'gone' | 'found')[];
  x0?: number; w?: number;
}) {
  return (
    <g>
      {vals.map((v, i) => {
        const x = x0 + i * (w + 4);
        const s = states[i];
        const fill = s === 'mid' || s === 'found' ? ACCENT : s === 'gone' ? SURFACE : SOFT;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={42} rx={8} fill={fill}
              stroke={s === 'gone' ? MUTED : INK} strokeWidth={2}
              strokeDasharray={s === 'gone' ? '4 3' : undefined} />
            <T x={x + w / 2} y={y + 22} size={16} weight={800}
              fill={s === 'mid' || s === 'found' ? '#fff' : s === 'gone' ? MUTED : INK}>{v}</T>
            {s === 'gone' && <line x1={x + 6} y1={y + 36} x2={x + w - 6} y2={y + 6} stroke={MUTED} strokeWidth={2} />}
          </g>
        );
      })}
    </g>
  );
}

function binarySearch() {
  const vals = [1, 3, 5, 7, 9, 11, 13];
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>target 9: check the middle, discard half</T>
      <CellRow y={36} vals={vals} states={['live', 'live', 'live', 'mid', 'live', 'live', 'live']} />
      <T x={210} y={96} size={12.5} fill={MUTED}>middle is 7, too small, so 9 can only be on the right</T>
      <CellRow y={112} vals={vals} states={['gone', 'gone', 'gone', 'gone', 'live', 'mid', 'live']} />
      <T x={210} y={172} size={12.5} fill={MUTED}>middle is 11, too big, so 9 can only be on the left</T>
      <CellRow y={188} vals={vals} states={['gone', 'gone', 'gone', 'gone', 'found', 'gone', 'gone']} />
      <T x={210} y={250} size={12.5} weight={700} fill={ACCENT}>found in 3 checks, and each check halved what was left</T>
    </g>
  );
}

function binaryBoundary() {
  const vals = ['false', 'false', 'false', 'true', 'true', 'true', 'true', 'true'];
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>a check that flips once, false then true</T>
      {vals.map((v, i) => {
        const x = 14 + i * 50;
        const hot = i === 3;
        return (
          <g key={i}>
            <rect x={x} y={52} width={46} height={44} rx={8}
              fill={hot ? ACCENT : v === 'true' ? SOFT : SURFACE}
              stroke={hot ? ACCENT : INK} strokeWidth={2} />
            <T x={x + 23} y={75} size={12.5} weight={800} fill={hot ? '#fff' : v === 'true' ? INK : MUTED}>{v}</T>
            <T x={x + 23} y={114} size={11} fill={MUTED} mono>{i}</T>
          </g>
        );
      })}
      <Arrow x1={164} y1={140} x2={164} y2={102} color={ACCENT} pad={2} />
      <T x={210} y={158} size={13} weight={700} fill={ACCENT}>the boundary: first true, at index 3</T>
      <T x={210} y={182} size={12.5} fill={MUTED}>test the middle: a true sends you left, a false sends you right</T>
    </g>
  );
}

function prefixSums() {
  const nums = [2, 5, 1, 4];
  const prefix = [0, 2, 7, 8, 12];
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>running totals turn a range sum into one subtraction</T>
      <T x={66} y={58} size={12.5} weight={700} fill={MUTED}>nums</T>
      <CellRow y={38} x0={110} w={56} vals={nums} states={['live', 'mid', 'mid', 'live']} />
      <T x={66} y={122} size={12.5} weight={700} fill={MUTED}>prefix</T>
      <CellRow y={102} x0={80} w={56} vals={prefix} states={['live', 'found', 'live', 'found', 'live']} />
      <T x={210} y={172} size={13.5} weight={700} mono>sum of nums[1..2] = prefix[3] - prefix[1] = 8 - 2 = 6</T>
      <T x={210} y={198} size={12.5} fill={MUTED}>the leading 0 makes ranges starting at index 0 use the same formula</T>
    </g>
  );
}

function intervals() {
  const x = (hour: number) => 50 + (hour - 8) * 52;
  const bar = (y: number, from: number, to: number, label: string, hot?: boolean) => (
    <g>
      <rect x={x(from)} y={y} width={x(to) - x(from)} height={30} rx={8}
        fill={hot ? ACCENT : SOFT} stroke={hot ? ACCENT : INK} strokeWidth={2} />
      <T x={(x(from) + x(to)) / 2} y={y + 16} size={13} weight={800} fill={hot ? '#fff' : INK}>{label}</T>
    </g>
  );
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>overlapping intervals merge into one block</T>
      {bar(38, 9, 11, '9 to 11')}
      {bar(76, 10, 12, '10 to 12')}
      {bar(76, 13, 14, '13-14')}
      <Arrow x1={x(10.5)} y1={114} x2={x(10.5)} y2={136} color={ACCENT} pad={2} />
      <T x={x(11.4)} y={126} size={12} weight={700} fill={ACCENT} anchor="start">they overlap, so merge</T>
      {bar(142, 9, 12, '9 to 12', true)}
      {bar(142, 13, 14, '13-14')}
      {[8, 9, 10, 11, 12, 13, 14].map((h) => (
        <T key={h} x={x(h)} y={192} size={11.5} fill={MUTED} mono>{h}</T>
      ))}
      <T x={210} y={216} size={12.5} fill={MUTED}>sorted by start, each interval only has to check the last kept block</T>
    </g>
  );
}

function topKHeap() {
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>keep the 3 largest: a min-heap of size 3</T>
      <T x={105} y={48} size={12.5} weight={700} fill={MUTED}>stream so far: 4, 9, 2, 7, 5</T>
      <Edge x1={105} y1={104} x2={58} y2={162} /><Edge x1={105} y1={104} x2={152} y2={162} />
      <Node x={105} y={104} label="5" r={23} fill={ACCENT} stroke={ACCENT} />
      <T x={105} y={105} size={15} weight={800} fill="#fff">5</T>
      <Node x={58} y={162} label="7" r={23} />
      <Node x={152} y={162} label="9" r={23} />
      <T x={105} y={206} size={12.5} weight={700} fill={ACCENT}>top is 5, the weakest survivor</T>
      <line x1={222} y1={36} x2={222} y2={216} stroke="var(--border)" strokeWidth={2} />
      <Box x={252} y={58} w={140} h={46} label="next item: 8" sub="8 beats the top, 5" />
      <Arrow x1={322} y1={108} x2={322} y2={132} color={ACCENT} pad={2} />
      <Box x={252} y={138} w={140} h={46} label="evict 5, keep 8" sub="heap now holds 7, 8, 9" fill={SOFT} stroke={ACCENT} />
      <T x={210} y={238} size={12.5} fill={MUTED}>anything that cannot beat the top is ignored, so memory stays at K</T>
    </g>
  );
}

function gridIslands() {
  // 1 and 2 are two land islands, 0 is water.
  const grid = [
    [1, 1, 0, 2],
    [1, 0, 0, 2],
    [0, 0, 2, 2],
    [0, 0, 0, 0],
  ];
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>a grid is a graph: cells are nodes, neighbors are edges</T>
      {grid.map((row, r) => row.map((v, c) => {
        const x = 118 + c * 48, y = 38 + r * 48;
        return (
          <g key={`${r}-${c}`}>
            <rect x={x} y={y} width={44} height={44} rx={7}
              fill={v === 1 ? ACCENT : v === 2 ? NAVY : SURFACE}
              stroke={v === 0 ? MUTED : INK} strokeWidth={1.5} />
            {v > 0 && <T x={x + 22} y={y + 23} size={14} weight={800} fill="#fff">{v}</T>}
          </g>
        );
      }))}
      <T x={210} y={248} size={12.5} fill={MUTED}>flood each unvisited land cell once: 2 floods, so 2 islands</T>
    </g>
  );
}

function twoPointers() {
  const vals = [2, 5, 8, 11, 14];
  const row = (y: number, left: number, note: string) => (
    <g>
      <CellRow y={y} x0={56} w={56} vals={vals}
        states={vals.map((_, i) => (i === left || i === 4 ? 'mid' : 'live'))} />
      <T x={56 + left * 60 + 28} y={y - 12} size={13} weight={800} fill={ACCENT}>L</T>
      <T x={56 + 4 * 60 + 28} y={y - 12} size={13} weight={800} fill={NAVY}>R</T>
      <T x={210} y={y + 64} size={12.5} fill={MUTED}>{note}</T>
    </g>
  );
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>pair sum, target 19: sorted order says which end moves</T>
      {row(52, 0, '2 + 14 = 16, too small, so L moves right')}
      {row(152, 1, '5 + 14 = 19, found, and 2 never needed another check')}
    </g>
  );
}

function slidingWindow() {
  const letters = ['a', 'b', 'c', 'a'];
  const row = (y: number, from: number, to: number, note: string) => (
    <g>
      <CellRow y={y} x0={92} w={56} vals={letters}
        states={letters.map((_, i) => (i >= from && i <= to ? 'mid' : 'gone'))} />
      <T x={210} y={y + 64} size={12.5} fill={MUTED}>{note}</T>
    </g>
  );
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>longest stretch with no repeats: grow, then shrink</T>
      {row(40, 0, 2, 'window a b c, and the next a would repeat')}
      {row(140, 1, 3, 'shrink from the left past the old a, then take the new one')}
      <T x={210} y={232} size={12.5} weight={700} fill={ACCENT}>both ends only move forward, so the scan is O(n)</T>
    </g>
  );
}

function bitOperations() {
  const rows: { label: string; bits: string; hot?: boolean }[] = [
    { label: 'a', bits: '1100' },
    { label: 'b', bits: '1010' },
    { label: 'a AND b', bits: '1000', hot: true },
    { label: 'a OR b', bits: '1110', hot: true },
    { label: 'a XOR b', bits: '0110', hot: true },
  ];
  return (
    <g>
      <T x={210} y={18} size={14} weight={800}>bit operations decide each column on its own</T>
      {rows.map((row, r) => {
        const y = 36 + r * 44;
        return (
          <g key={row.label}>
            <T x={128} y={y + 19} size={13.5} weight={700} anchor="end" mono
              fill={row.hot ? ACCENT : MUTED}>{row.label}</T>
            {row.bits.split('').map((bit, i) => {
              const x = 142 + i * 44;
              const on = bit === '1';
              return (
                <g key={i}>
                  <rect x={x} y={y} width={40} height={38} rx={7}
                    fill={on ? (row.hot ? ACCENT : SOFT) : SURFACE}
                    stroke={on ? INK : MUTED} strokeWidth={1.5} />
                  <T x={x + 20} y={y + 20} size={15} weight={800} mono
                    fill={on && row.hot ? '#fff' : on ? INK : MUTED}>{bit}</T>
                </g>
              );
            })}
          </g>
        );
      })}
      <T x={210} y={268} size={12.5} fill={MUTED}>AND keeps bits in both, OR keeps bits in either, XOR keeps bits that differ</T>
    </g>
  );
}

/* ---------- registry + component ---------- */

const DIAGRAMS: Record<DiagramKind, {
  title: string; desc: string; caption: string; height: number; body: () => ReactNode;
}> = {
  'bst': {
    title: 'Binary search tree ordering',
    desc: 'Tree with root 8, left child 3 with children 1 and 6, and right child 10 with right child 14.',
    caption: 'In a binary search tree, everything in the left subtree is smaller than the node and everything in the right subtree is bigger, so each comparison throws away half the tree.',
    height: 228, body: bst,
  },
  'bfs-dfs': {
    title: 'Breadth-first versus depth-first search',
    desc: 'The same small graph searched two ways: BFS visits A, B, C, D, E level by level, while DFS visits A, B, D, C, E by going deep first.',
    caption: 'BFS explores level by level using a queue, which finds the shortest path in an unweighted graph, while DFS dives down one branch using a stack before backtracking.',
    height: 258, body: bfsDfs,
  },
  'fsm': {
    title: 'Finite state machine',
    desc: 'Three states q0, q1, and accepting state q2. Reading a moves q0 to q1, reading b moves q1 to q2, and q2 accepts.',
    caption: 'This finite state machine accepts exactly the strings that contain "ab" somewhere: q2 is drawn with a double circle because it is the accept state.',
    height: 212, body: fsm,
  },
  'fetch-decode-execute': {
    title: 'Fetch-decode-execute cycle',
    desc: 'Three boxes in a cycle: fetch the next instruction, decode what it means, then execute it and repeat.',
    caption: 'For every instruction, the CPU fetches it from memory, decodes what it means, and executes it, and this cycle repeats billions of times per second.',
    height: 262, body: fetchDecodeExecute,
  },
  'linked-list': {
    title: 'Singly linked list',
    desc: 'Head points to node 7, whose next points to node 3, whose next points to node 9, whose next is null.',
    caption: 'Each linked-list node stores its data plus a next pointer to the following node, and the last node points to null to mark the end of the list.',
    height: 200, body: linkedList,
  },
  'stack-queue': {
    title: 'Stack versus queue',
    desc: 'A stack holding A, B, C with C on top, next to a queue holding A at the front, then B, then C at the back.',
    caption: 'A stack is last-in-first-out, so C pops off first, while a queue is first-in-first-out, so A leaves first just like the front of a line.',
    height: 264, body: stackQueue,
  },
  'hash-table': {
    title: 'Hash table with a collision',
    desc: 'Five buckets; cat is in bucket 1, dog and pig collide in bucket 3 and chain together, and owl is in bucket 4.',
    caption: 'A hash function turns each key into a bucket number, and when two keys land in the same bucket that collision is handled here by chaining them in a small list.',
    height: 308, body: hashTable,
  },
  'recursion-tree': {
    title: 'Recursion call tree for fib(4)',
    desc: 'fib(4) calls fib(3) and fib(2), which call smaller cases down to fib(1) and fib(0), with fib(2) and fib(1) repeated.',
    caption: 'The call tree for fib(4) shows the same subproblems, fib(2) and fib(1), being recomputed over and over, which is exactly the waste memoization removes.',
    height: 282, body: recursionTree,
  },
  'heap': {
    title: 'Max-heap as a tree and as an array',
    desc: 'Max-heap tree with 90 at the root and children 70 and 80, stored in the array 90, 70, 80, 30, 60, 50, 20.',
    caption: 'In a max-heap every parent is at least as big as its children, so the maximum sits at the root, and the whole tree packs neatly into an array with no pointers.',
    height: 314, body: heap,
  },
  'sorting-trace': {
    title: 'Bubble sort trace',
    desc: 'Bars for 5, 2, 4, 1 becoming 2, 4, 1, 5 after one pass, then 2, 1, 4, 5, then sorted as 1, 2, 4, 5.',
    caption: 'Bubble sort repeatedly swaps neighboring values that are out of order, so after each pass the biggest remaining value is locked into place at the end, unlike merge sort, which splits the list in half, sorts each half, and merges them back together.',
    height: 296, body: sortingTrace,
  },
  'graph-representations': {
    title: 'Adjacency list versus adjacency matrix',
    desc: 'A four-vertex graph shown as an adjacency list naming each vertex\'s neighbors and as a 4 by 4 matrix of ones and zeros.',
    caption: 'An adjacency list stores only the edges that exist, which suits sparse graphs, while an adjacency matrix stores a cell for every pair of vertices, which makes checking one edge instant.',
    height: 300, body: graphRepresentations,
  },
  'binary-search': {
    title: 'Binary search discarding half each time',
    desc: 'Searching for 9 in 1, 3, 5, 7, 9, 11, 13: the middle 7 is too small so the left half is discarded, then the middle 11 is too big so the right is discarded, leaving 9.',
    caption: 'Binary search compares the target with the middle of the sorted data and throws away the half that cannot contain it, so the search space halves at every step and a million items need only about twenty checks.',
    height: 264, body: binarySearch,
  },
  'binary-boundary': {
    title: 'Finding the boundary where a check flips',
    desc: 'Eight positions labeled false, false, false, then true five times, with an arrow at index 3, the first true.',
    caption: 'When a check is false up to some point and true ever after, binary search finds the boundary where it flips: a true middle sends the search left and a false middle sends it right, with no sorted array required.',
    height: 196, body: binaryBoundary,
  },
  'prefix-sums': {
    title: 'Prefix sums answering a range with one subtraction',
    desc: 'The numbers 2, 5, 1, 4 with running totals 0, 2, 7, 8, 12 below them; the sum of the middle two numbers is 8 minus 2, which is 6.',
    caption: 'A prefix sum array stores the running total up to each position, starting with a leading zero, so the sum of any range is one subtraction of two totals instead of a fresh scan.',
    height: 212, body: prefixSums,
  },
  'intervals': {
    title: 'Merging overlapping intervals',
    desc: 'Meetings from 9 to 11 and 10 to 12 overlap and merge into one block from 9 to 12, while a meeting from 13 to 14 stays separate.',
    caption: 'Sorted by start time, intervals only need comparing with the last kept block: if the next start falls before the current end they overlap and merge into the earlier start and later end.',
    height: 230, body: intervals,
  },
  'top-k-heap': {
    title: 'Top K with a bounded min-heap',
    desc: 'A min-heap of size 3 holding 5, 7, and 9 with 5 on top; the next stream item 8 beats 5, so 5 is evicted and the heap holds 7, 8, and 9.',
    caption: 'Keeping the K largest items in a min-heap of size K puts the weakest survivor on top, so each new item only has to beat that top to earn a place and memory never grows past K.',
    height: 252, body: topKHeap,
  },
  'grid-islands': {
    title: 'Islands in a grid as connected components',
    desc: 'A four by four grid with one island of three land cells at the top left and a second island of four land cells on the right, surrounded by water.',
    caption: 'A grid is a graph in costume, with cells as nodes and up, down, left, and right neighbors as edges, so each island is a connected component found by flooding unvisited land once.',
    height: 262, body: gridIslands,
  },
  'two-pointers': {
    title: 'Two pointers finding a pair sum',
    desc: 'In the sorted list 2, 5, 8, 11, 14 with target 19, the end pointers give 2 plus 14 equals 16, too small, so the left pointer moves right and 5 plus 14 equals 19.',
    caption: 'With pointers at both ends of sorted data, a sum that is too small moves the left pointer right and a sum that is too big moves the right pointer left, because sorted order proves the discarded value cannot pair with anything.',
    height: 240, body: twoPointers,
  },
  'sliding-window': {
    title: 'Sliding window shrinking past a repeat',
    desc: 'The window holds a, b, c and the next letter a repeats, so the left end shrinks past the old a and the window becomes b, c, a.',
    caption: 'A sliding window grows on the right and shrinks on the left instead of restarting, and because both ends only move forward each element enters and leaves at most once, keeping the scan linear.',
    height: 246, body: slidingWindow,
  },
  'bit-operations': {
    title: 'AND, OR, and XOR column by column',
    desc: 'For a equals 1100 and b equals 1010, AND gives 1000, OR gives 1110, and XOR gives 0110.',
    caption: 'Bitwise AND keeps bits set in both numbers, OR keeps bits set in either, and XOR keeps bits that differ, with every column decided independently in a single constant-time operation.',
    height: 282, body: bitOperations,
  },
};

export function Diagram({ kind }: { kind: DiagramKind }) {
  const d = DIAGRAMS[kind];
  const titleId = `diagram-${kind}-title`;
  const descId = `diagram-${kind}-desc`;
  return (
    <figure className="diagram">
      <svg viewBox={`0 0 420 ${d.height}`} role="img" aria-label={d.title}
        aria-labelledby={`${titleId} ${descId}`}>
        <title id={titleId}>{d.title}</title>
        <desc id={descId}>{d.desc}</desc>
        {d.body()}
      </svg>
      <figcaption className="diagram-caption">{d.caption}</figcaption>
    </figure>
  );
}
