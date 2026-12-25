// Accessible inline-SVG diagrams for CS concepts. Theme-aware via the
// CSS variables in styles.css (--ink, --accent, --soft, ...), so every
// diagram follows light/dark mode automatically. No external deps.
import type { ReactNode } from 'react';

export type DiagramKind =
  | 'bst' | 'bfs-dfs' | 'fsm' | 'fetch-decode-execute' | 'linked-list'
  | 'stack-queue' | 'hash-table' | 'recursion-tree' | 'heap'
  | 'sorting-trace' | 'graph-representations';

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
