import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { LessonText, hasDiagramMarker } from './LessonText';

describe('LessonText markdown-lite renderer', () => {
  it('renders bold terms, headings, inline code, and code fences', () => {
    const html = renderToString(
      <LessonText
        text={
          'A **hash map** stores a value for each key, like `phones["Maya"]`.\n\n### The contrast\n\n```\nphones = {"Maya": "555-0100"}\n```\n\n**So remember:** a map remembers information attached to a key.'
        }
      />,
    );
    expect(html).toContain('<strong class="lesson-term">hash map</strong>');
    expect(html).toContain('lesson-heading');
    expect(html).toContain('The contrast');
    expect(html).toContain('lesson-code-inline');
    expect(html).toContain('lesson-code');
    expect(html).toContain('lesson-summary');
    expect(html).not.toContain('**');
  });

  it('never injects raw HTML from a lesson body', () => {
    const html = renderToString(
      <LessonText text={'Watch out: <script>alert(1)</script> and <b>not bold</b>.'} />,
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>not bold</b>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('places the diagram at the [[diagram]] marker', () => {
    const text = 'First paragraph.\n\n[[diagram]]\n\nSecond paragraph.';
    const html = renderToString(<LessonText text={text} diagram={<div>DIAGRAM</div>} />);
    expect(hasDiagramMarker(text)).toBe(true);
    expect(html.indexOf('First')).toBeLessThan(html.indexOf('DIAGRAM'));
    expect(html.indexOf('DIAGRAM')).toBeLessThan(html.indexOf('Second'));
    expect(html).not.toContain('[[diagram]]');
  });
});
