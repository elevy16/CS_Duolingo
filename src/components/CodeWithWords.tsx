import { useEffect, useState, type ReactNode } from 'react';
import { codeWords, wordsIn } from '../data/codeWords';
import { twins } from '../data/codeCoach';

const MET = 'code-words-met';
/** A word counts as new for the first few pieces of code it shows up in. */
const NEW_FOR = 3;

const readMet = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(MET) ?? '{}'); } catch { return {}; }
};

/**
 * Question code with its new words underlined: the function's name, and
 * any code word not met often yet. Tapping one explains that word only,
 * so the question is still yours to solve.
 */
export function CodeWithWords({ code }: { code: string }) {
  const twin = twins[code];
  const lines = code.split('\n');
  const here = codeWords.filter((w) => lines.some((line) => wordsIn(line).includes(w)));
  const [fresh] = useState(() => { const met = readMet(); return here.filter((w) => (met[w.id] ?? 0) < NEW_FOR); });
  const [open, setOpen] = useState<string | null>(null);
  const ids = here.map((w) => w.id).join(' ');
  useEffect(() => {
    if (!ids) return;
    const met = readMet();
    for (const id of ids.split(' ')) met[id] = (met[id] ?? 0) + 1;
    try { localStorage.setItem(MET, JSON.stringify(met)); } catch { /* words stay new */ }
  }, [ids]);

  const wanted = [
    ...(twin?.name && twin.how ? [{ id: 'name', match: new RegExp(`\\b${twin.name}\\b`) }] : []),
    ...fresh.map((w) => ({ id: w.id, match: w.id === 'equals' ? /(?<![<>!=+\-*/])={1,2}(?!=)/ : w.match })),
  ];
  const marked = new Set<string>();
  const renderLine = (line: string) => {
    const indent = line.length - line.trimStart().length;
    const found: { id: string; from: number; to: number }[] = [];
    for (const { id, match } of wanted) {
      if (marked.has(id)) continue;
      const hit = match.exec(line.trim());
      if (!hit) continue;
      const from = indent + hit.index;
      const to = from + hit[0].trimEnd().length;
      if (found.some((f) => from < f.to && to > f.from)) continue;
      marked.add(id);
      found.push({ id, from, to });
    }
    const nodes: ReactNode[] = [];
    let last = 0;
    for (const { id, from, to } of found.sort((a, b) => a.from - b.from)) {
      nodes.push(line.slice(last, from),
        <button type="button" key={id} className="term" aria-expanded={open === id}
          onClick={() => setOpen(open === id ? null : id)}>
          {line.slice(from, to)}
        </button>);
      last = to;
    }
    nodes.push(line.slice(last));
    return nodes;
  };

  const word = fresh.find((w) => w.id === open);
  return (
    <>
      <pre className="code-block question-code">
        {lines.map((line, i) => <span key={i}>{renderLine(line)}{i < lines.length - 1 ? '\n' : ''}</span>)}
      </pre>
      {open === 'name' && twin?.how && (
        <div className="term-what" aria-live="polite">
          {twin.how.map((line) => <div key={line}>{line}</div>)}
        </div>
      )}
      {word && (
        <p className="term-what" aria-live="polite">
          <b>{word.label}:</b> {word.what}
        </p>
      )}
    </>
  );
}
