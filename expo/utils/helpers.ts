export function generateId(): string {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const s = (n: number) => Array.from({ length: n }, hex).join('');
  return `${s(8)}-${s(4)}-4${s(3)}-${hex().replace(/[^89ab]/, '8')}${s(3)}-${s(12)}`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export function lyricsToLines(text: string): { id: string; text: string; chords: [] }[] {
  return text.split('\n').map((line) => ({
    id: generateId(),
    text: line,
    chords: [],
  }));
}

export const CHAR_WIDTH = 8.4;
export const MONO_FONT_SIZE = 14;
