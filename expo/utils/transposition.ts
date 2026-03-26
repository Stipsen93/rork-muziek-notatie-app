import { getInstrument } from '@/constants/instruments';

const CHROMATIC_SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMATIC_FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const PREFER_FLATS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);

function noteToIndex(note: string): number {
  const sharpIdx = CHROMATIC_SHARPS.indexOf(note);
  if (sharpIdx !== -1) return sharpIdx;
  const flatIdx = CHROMATIC_FLATS.indexOf(note);
  if (flatIdx !== -1) return flatIdx;
  return -1;
}

function parseChord(chord: string): { root: string; quality: string } | null {
  if (!chord || chord.length === 0) return null;

  let root = chord[0].toUpperCase();
  let restStart = 1;

  if (chord.length > 1) {
    const second = chord[1];
    if (second === '#' || second === 'b') {
      root += second;
      restStart = 2;
    }
  }

  if (noteToIndex(root) === -1) return null;

  const quality = chord.slice(restStart);
  return { root, quality };
}

function indexToNote(index: number, useFlats: boolean): string {
  const normalized = ((index % 12) + 12) % 12;
  return useFlats ? CHROMATIC_FLATS[normalized] : CHROMATIC_SHARPS[normalized];
}

export function transposeChord(
  chord: string,
  fromInstrumentKey: string,
  toInstrumentKey: string
): string {
  if (fromInstrumentKey === toInstrumentKey) return chord;

  const parsed = parseChord(chord);
  if (!parsed) return chord;

  const fromInst = getInstrument(fromInstrumentKey);
  const toInst = getInstrument(toInstrumentKey);

  const rootIndex = noteToIndex(parsed.root);
  if (rootIndex === -1) return chord;

  const concertIndex = rootIndex + fromInst.concertOffset;
  const newRootIndex = concertIndex - toInst.concertOffset;
  const useFlats = PREFER_FLATS.has(parsed.root) || parsed.root.includes('b');
  const newRoot = indexToNote(newRootIndex, useFlats);

  return newRoot + parsed.quality;
}

export function transposeSemitones(chord: string, semitones: number): string {
  const parsed = parseChord(chord);
  if (!parsed) return chord;

  const rootIndex = noteToIndex(parsed.root);
  if (rootIndex === -1) return chord;

  const useFlats = parsed.root.includes('b');
  const newRoot = indexToNote(rootIndex + semitones, useFlats);
  return newRoot + parsed.quality;
}

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const CHORD_QUALITIES = [
  { label: 'Major', value: '' },
  { label: 'Minor', value: 'm' },
  { label: '7', value: '7' },
  { label: 'm7', value: 'm7' },
  { label: 'maj7', value: 'maj7' },
  { label: 'dim', value: 'dim' },
  { label: 'aug', value: 'aug' },
  { label: 'sus2', value: 'sus2' },
  { label: 'sus4', value: 'sus4' },
  { label: '9', value: '9' },
  { label: 'add9', value: 'add9' },
  { label: '6', value: '6' },
  { label: 'm6', value: 'm6' },
];
