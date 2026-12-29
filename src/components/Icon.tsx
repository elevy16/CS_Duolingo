/**
 * One line-icon set for the whole app (24x24, currentColor), so chrome
 * and path nodes read as one design instead of mixed system emoji.
 */
const PATHS = {
  // Navigation
  path: 'M6 19a2 2 0 1 0 0-.01M18 5a2 2 0 1 0 0-.01M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7',
  calendar: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  // Stats
  flame: 'M12 3c1 4 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1.500-4 2.500-5 0 2 1 3 2 3 .5-3-.5-6 1.500-9z',
  snow: 'M12 3v18M4.2 7.5l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 6.500l2.500-2M9.500 19.500L12 17.500l2.500 2',
  heart: 'M12 20s-8-4.800-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.200 12 20 12 20z',
  bolt: 'M13 3L5 13h6l-1 8 8-10h-6z',
  // ETS categories (path nodes)
  code: 'M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5',
  sigma: 'M17 6V4H6l6 8-6 8h11v-2',
  branch: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 7v5M12 12l-6 5M12 12l6 5',
  chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9.500 3v4M14.500 3v4M9.500 17v4M14.500 17v4M3 9.500h4M3 14.500h4M17 9.500h4M17 14.500h4',
  blocks: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7',
  database: 'M12 8c4 0 7-1.100 7-2.500S16 3 12 3 5 4.100 5 5.500 8 8 12 8zM5 5.500v13C5 19.900 8 21 12 21s7-1.100 7-2.500v-13M5 12c0 1.400 3 2.500 7 2.500s7-1.100 7-2.500',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  // Chunk kinds and tools
  book: 'M12 6c-2-1.500-5-2-8-1.500V18c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6zM12 6v13.500',
  match: 'M4 5h6v6H4zM14 13h6v6h-6zM10 8h4a3 3 0 0 1 3 3v2',
  cards: 'M8 8h11v12H8zM5 16V4h11',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  check: 'M4.500 12.500l5 5 10-11',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  redo: 'M5 12a7 7 0 1 0 2.500-5.400M7 2.500v4.500h4.500',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8',
  teach: 'M3 8l9-4 9 4-9 4zM7 10v5c3 2.500 7 2.500 10 0v-5M21 8v6',
  shuffle: 'M3 6h4l10 12h4M3 18h4l3-3.600M14 9.600L17 6h4M18 3l3 3-3 3M18 15l3 3-3 3',
  crown: 'M4 18h16M4 18L3 7l5.500 4L12 4l3.500 7L21 7l-1 11',
  exam: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.500 2M9 2h6',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  down: 'M12 4v12M7 12l5 5 5-5M5 20h14',
  up: 'M12 17V5M7 9l5-5 5 5M5 20h14',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, x, y }: { name: IconName; size?: number; x?: number; y?: number }) {
  return (
    <svg
      className={`icon icon-${name}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      x={x}
      y={y}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.200"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
