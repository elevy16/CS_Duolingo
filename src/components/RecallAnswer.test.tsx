import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RecallAnswer } from './RecallAnswer';
import { topics } from '../data/curriculum';

describe('flagged recall answers', () => {
  const big = topics.find((t) => t.id === 'big-o')!;
  const saved = big.keyPoints.join(' ');

  it('answers the interview question itself', () => {
    const html = renderToStaticMarkup(<RecallAnswer entry={{ topicId: 'big-o', question: big.interviewQuestion, explanation: saved }} />);
    expect(html).toContain('10 billion');
  });

  it('lists saved key points as separate sentences', () => {
    const html = renderToStaticMarkup(<RecallAnswer entry={{ topicId: 'big-o', question: 'x', explanation: saved }} />);
    expect(html.match(/<li>/g)).toHaveLength(big.keyPoints.length);
    expect(html).toContain('comparing all pairs.</li>');
  });
});
