import { AskTutor } from './AskTutor';
import { ComeBackFlag } from './ComeBackFlag';

/**
 * The two quiet tools every study screen carries, so confusion always
 * has somewhere to go: an ask pill with this card or question as
 * context, and a come-back flag that brings it back tomorrow with no
 * penalty. Screens that already have a TutorPanel render only the flag
 * (the panel keeps its own always-visible ask pill).
 */
export interface StudyFlag {
  flagged: boolean;
  onToggle: () => void;
  flaggedLabel?: string;
}

export function StudyTools({
  topicTitle,
  chunkTitle,
  prompt,
  context,
  placeholder = 'Ask about this…',
  flag,
  ask = true,
}: {
  topicTitle: string;
  chunkTitle?: string;
  prompt?: string;
  context?: string;
  placeholder?: string;
  flag?: StudyFlag;
  /** False on timed exam screens, where asking would break the test. */
  ask?: boolean;
}) {
  return (
    <div className="study-tools">
      {flag && (
        <ComeBackFlag
          flagged={flag.flagged}
          onToggle={flag.onToggle}
          flaggedLabel={flag.flaggedLabel}
        />
      )}
      {ask && (
        <AskTutor
          key={`${topicTitle}::${chunkTitle ?? ''}::${prompt ?? ''}`}
          topicTitle={topicTitle}
          chunkTitle={chunkTitle}
          prompt={prompt}
          context={context}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}
