import { Icon } from '@/components/icon/Icon';

const symbols = [
  'planet', 'rocket', 'leaf', 'compass-3', 'flask', 'camera', 'gamepad', 'heart',
  'sun', 'moon', 'fire', 'cup', 'book-open', 'lightbulb', 'star', 'plane',
  'robot-2', 'palette', 'puzzle', 'gift', 'cloud', 'trophy', 'quill-pen', 'music',
  'brush', 'flag', 'cpu', 'code-box', 'flashlight', 'bug', 'film', 'box-3',
  'timer', 'map-pin-2', 'graduation-cap', 'customer-service-2', 'database-2', 'key', 'pie-chart', 'hammer',
  'shield-star', 'terminal-box', 'global', 'sparkling-2',
] as const;
const colors = ['--syntax-keyword', '--syntax-string', '--syntax-number', '--syntax-function', '--syntax-type', '--syntax-operator'] as const;

export function SessionTabGlyph({ id }: { id: string }) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (Math.imul(hash, 31) + id.charCodeAt(i)) >>> 0;
  const symbol = symbols[hash % symbols.length];
  const color = colors[Math.floor(hash / symbols.length) % colors.length];
  return (
    <span data-session-glyph={symbol} className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg"
      style={{ color: `var(${color})`, backgroundColor: 'color-mix(in srgb, currentColor 12%, transparent)' }}>
      <Icon name={symbol} className="size-4" />
    </span>
  );
}
