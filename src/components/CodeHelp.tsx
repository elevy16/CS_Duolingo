import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';

/** The code blocks in some text, each with tap-a-line explanations. */
export function CodeHelp({ text }: { text: string }) {
  const found = [...text.matchAll(/```\w*\n([\s\S]*?)```/g)]
    .map((m) => m[1].trimEnd())
    .filter((code) => codeNotes[code]);
  return (
    <>
      {found.map((code) => (
        <div className="stepper" key={code}>
          <p><b>The code, line by line</b></p>
          <CodeLines code={code} notes={codeNotes[code]} />
        </div>
      ))}
    </>
  );
}
