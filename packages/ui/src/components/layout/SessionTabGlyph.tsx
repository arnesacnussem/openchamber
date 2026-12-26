const paths = [
  'M12 2 22 12 12 22 2 12ZM7 7l10 10M12 12l5-5',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M3 8h18M8 8v13',
  'M3 3h12l6 6v12H9l-6-6ZM3 15h12V3',
  'M7 3h10l5 9-5 9H7l-5-9ZM7 3l5 9-5 9M12 12h10',
  'M3 12a9 9 0 0 1 18 0v9H3ZM9 21V12a6 6 0 0 1 12 0',
  'M2 9 11 3l11 6-9 12ZM2 9h20M11 3l2 18',
  'M3 3h10v8h8v10H11v-8H3Z',
  'M3 12Q3 3 12 3h9v9q0 9-9 9H3ZM3 12h18',
  'M2 17 7 4h10l5 13-10 4ZM7 4l5 17 5-17',
  'M3 3h18v18H3ZM3 3q0 18 18 18M3 3q18 0 18 18',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M5 5l14 14M3 15h12V3',
  'M2 12 8 3h8l6 9-10 9ZM2 12l10-4 10 4M12 8v13',
  'M3 3h8v18H3ZM16 3q10 9 0 18Z',
  'M12 2 22 12 12 22 2 12ZM2 12h20M7 17l5-5 5 5',
  'M3 3h18v9a9 9 0 0 1-18 0ZM3 9h18M12 9v12',
  'M3 8h5V3h13v13h-5v5H3ZM8 8h8v8H8Z',
  'M2 13a10 10 0 0 1 20 0Z M5 17h14l-4 4H9Z',
  'M7 3h14v14l-4 4H3V7ZM3 7l14 14M7 3l14 14',
  'M2 12 7 3h10l5 9-5 9H7ZM7 3v18M17 3v18M7 12h10',
  'M3 3h9a9 9 0 0 1 0 18H3ZM3 12a9 9 0 0 1 9 9M12 3v9h9',
  'M3 3h18l-5 9 5 9H3l5-9ZM8 12h8',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 2Q3 12 12 22Q21 12 12 2',
  'M2 8 8 2l6 6-6 6ZM10 16l6-6 6 6-6 6Z',
  'M3 3h18v12l-6 6H3ZM3 9h12v12M9 9v12',
  'M2 16 9 3h6l7 13-10 5ZM2 16h20M9 3v13',
  'M3 3h18v18H3ZM3 21Q3 3 21 3M10 21q0-11 11-11',
  'M2 7h5l5-5 5 5h5v10h-5l-5 5-5-5H2ZM7 7l10 10M17 7 7 17',
  'M3 12a9 9 0 0 1 9-9v18a9 9 0 0 1-9-9ZM17 3l5 9-5 9Z',
  'M3 3h12l6 6v6l-6 6H3ZM3 12h9l9-3M12 12l3 9',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M2 12q5-8 10 0t10 0',
  'M3 7 12 2l9 5v10l-9 5-9-5ZM3 7h18L3 17h18',
  'M3 3h8v8H3ZM15 3a6 6 0 0 1 6 6h-6ZM3 15h18v6H3Z',
  'M12 2 22 12 12 22 2 12ZM7 12l5-5 5 5-5 5Z',
  'M3 3h9a9 9 0 0 1 9 9v9H3ZM3 3l18 18M3 13h10v8',
  'M6 3h12l4 6-4 12H6L2 9ZM2 9h20M6 21l6-12 6 12',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M4 6h8v12h8M12 12h10',
  'M2 12 12 2l10 10-6 9H8ZM2 12h6l4 9 4-9h6M8 12l4-10 4 10',
  'M3 3h18v18H3ZM3 15l12-12M9 21 21 9',
  'M3 9a6 6 0 0 1 12 0v12H3ZM15 3a6 6 0 0 1 6 6v12h-6M3 15h12',
  'M2 8 8 2h8l6 6v8l-6 6H8l-6-6ZM2 8h14v14M8 2v14h14',
  'M3 12a9 9 0 0 1 18 0v9H3ZM3 21l9-9 9 9M12 12V3',
  'M3 3h13l5 5v13H8l-5-5ZM3 16 16 3M8 21 21 8',
  'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M2 12h20M12 2 5 12l7 10',
  'M3 5h6v14H3ZM15 3h6v18h-6ZM9 9h6v6H9Z',
] as const;
const colors = ['--syntax-keyword', '--syntax-string', '--syntax-number', '--syntax-function', '--syntax-type', '--syntax-operator'] as const;

export function SessionTabGlyph({ id, selected }: { id: string; selected: boolean }) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (Math.imul(hash, 31) + id.charCodeAt(i)) >>> 0;
  const symbol = hash % paths.length;
  const color = colors[((hash ^ (hash >>> 16)) >>> 0) % colors.length];
  return (
    <span data-session-glyph={symbol} aria-hidden="true"
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg text-muted-foreground"
      style={selected ? { color: `var(${color})`, backgroundColor: 'color-mix(in srgb, currentColor 12%, transparent)' } : undefined}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d={paths[symbol]} />
      </svg>
    </span>
  );
}
