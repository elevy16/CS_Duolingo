/**
 * The "come back to this" bookmark. One quiet tap, before or after
 * answering, no dialog and no penalty: it tells the app "I may have
 * gotten this right, but I do not really understand it yet," and the
 * question returns in review tomorrow. Tapping again unflags it.
 */
export function ComeBackFlag({
  flagged,
  onToggle,
  flaggedLabel = 'Coming back tomorrow',
}: {
  flagged: boolean;
  onToggle: () => void;
  flaggedLabel?: string;
}) {
  return (
    <div className="flag-row">
      <button
        type="button"
        className={flagged ? 'flag-button flagged' : 'flag-button'}
        aria-pressed={flagged}
        aria-label={
          flagged
            ? 'Flagged to come back in review. Tap to unflag.'
            : 'Come back to this in review tomorrow'
        }
        title={
          flagged
            ? 'This returns in review tomorrow. Tap to unflag.'
            : 'Right answer, shaky understanding? Flag it and it returns in review tomorrow. No penalty.'
        }
        onClick={onToggle}
      >
        <svg
          viewBox="0 0 24 24"
          className="flag-icon"
          aria-hidden="true"
          fill={flagged ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
        </svg>
        <span>{flagged ? flaggedLabel : 'Come back to this'}</span>
      </button>
    </div>
  );
}
