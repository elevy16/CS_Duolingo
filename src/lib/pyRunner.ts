/**
 * Runs the learner's Python in a background worker (Pyodide, fetched
 * from a CDN the first time), so an endless loop can be stopped.
 */
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
const LOAD_MS = 90_000;
const RUN_MS = 8_000;

export interface TestResult { call: string; expected: string; got: string; pass: boolean }
export type RunResult =
  | { kind: 'results'; results: TestResult[] }
  | { kind: 'error'; message: string };

export const HARNESS = `
import json
def _run(code, fname, tests):
    space = {}
    try:
        exec(code, space)
        if fname not in space:
            return json.dumps({"error": "NameError: there is no function called " + fname})
        out = []
        for arg, expected in tests:
            got = repr(space[fname](eval(arg)))
            out.append({"call": fname + "(" + arg + ")", "expected": expected, "got": got, "pass": got == expected})
        return json.dumps({"results": out})
    except SyntaxError as e:
        return json.dumps({"error": type(e).__name__ + " on line " + str(e.lineno) + ": " + str(e.msg)})
    except Exception as e:
        return json.dumps({"error": type(e).__name__ + ": " + str(e)})
`;

/** What the most common Python errors mean, in plain words. */
export function plainError(message: string): string {
  if (/^IndentationError|TabError/.test(message)) return 'The spacing at the start of a line is off. Lines inside def, for and if need 4 more spaces.';
  if (/^SyntaxError/.test(message)) return 'Python could not read that line. Check for a missing colon, bracket or quote, or = where you meant ==.';
  if (/^NameError/.test(message)) return 'You used a name Python does not know yet. Check the spelling, or create it first.';
  if (/^KeyError/.test(message)) return 'You looked up a key that is not in the dictionary. .get(key, 0) avoids that.';
  if (/^IndexError/.test(message)) return 'You asked for a position past the end of the list.';
  if (/^TypeError/.test(message)) return 'Two kinds of things got mixed, such as a number and text.';
  return 'Your code stopped partway.';
}

/** Phone keyboards swap in curly quotes, which Python rejects. */
export function straightQuotes(code: string): string {
  return code.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\t/g, '    ');
}

const workerSource = `
importScripts('${CDN}pyodide.js');
const ready = loadPyodide({ indexURL: '${CDN}' }).then((py) => { py.runPython(${JSON.stringify(HARNESS)}); return py; });
ready.then(() => postMessage({ ready: true }), () => postMessage({ failed: true }));
onmessage = async (e) => {
  const py = await ready;
  const run = py.globals.get('_run');
  postMessage({ out: run(e.data.code, e.data.fname, py.toPy(e.data.tests)) });
};
`;

let worker: Worker | null = null;
let loaded: Promise<Worker> | null = null;

function stop() {
  worker?.terminate();
  worker = null;
  loaded = null;
}

function load(): Promise<Worker> {
  loaded ??= new Promise<Worker>((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    const next = new Worker(url);
    worker = next;
    const fail = () => { stop(); reject(new Error('load')); };
    const timer = setTimeout(fail, LOAD_MS);
    next.onerror = () => { clearTimeout(timer); fail(); };
    next.onmessage = (e) => {
      clearTimeout(timer);
      if (e.data.ready) resolve(next);
      else fail();
    };
  });
  return loaded;
}

export async function runPython(code: string, fname: string, tests: [string, string][]): Promise<RunResult> {
  let active: Worker;
  try {
    active = await load();
  } catch {
    return { kind: 'error', message: 'Python could not load. Check your internet connection and try again.' };
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      stop();
      resolve({ kind: 'error', message: 'It ran for too long. A loop probably never ends.' });
    }, RUN_MS);
    active.onmessage = (e) => {
      clearTimeout(timer);
      const data = JSON.parse(e.data.out) as { results?: TestResult[]; error?: string };
      resolve(data.results
        ? { kind: 'results', results: data.results }
        : { kind: 'error', message: `${plainError(data.error ?? '')} (${data.error})` });
    };
    active.postMessage({ code: straightQuotes(code), fname, tests });
  });
}
