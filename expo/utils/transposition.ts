import { getInstrument } from '@/constants/instruments';

const CHROMATIC_SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMATIC_FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const PREFER_FLATS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);

function normalizeChordString(input: string): string {
  return input
    .trim()
    .replace(/\u266F/g, '#')
    .replace(/\u266D/g, 'b')
    .replace(/\u266E/g, '');
}

function noteToIndex(note: string): number {
  const sharpIdx = CHROMATIC_SHARPS.indexOf(note);
  if (sharpIdx !== -1) return sharpIdx;
  const flatIdx = CHROMATIC_FLATS.indexOf(note);
  if (flatIdx !== -1) return flatIdx;
  return -1;
}

function parseChord(chord: string): { root: string; quality: string } | null {
  if (!chord || chord.length === 0) return null;

  const normalized = normalizeChordString(chord);
  if (normalized.length === 0) return null;

  let root = normalized[0].toUpperCase();
  let restStart = 1;

  if (normalized.length > 1) {
    const second = normalized[1];
    if (second === '#' || second === 'b') {
      root += second;
      restStart = 2;
    }
  }

  if (noteToIndex(root) === -1) return null;

  const quality = normalized.slice(restStart);
  return { root, quality };
}

function indexToNote(index: number, useFlats: boolean): string {
  const normalized = ((index % 12) + 12) % 12;
  return useFlats ? CHROMATIC_FLATS[normalized] : CHROMATIC_SHARPS[normalized];
}

function transposeSingleNote(
  root: string,
  fromOffset: number,
  toOffset: number
): string {
  const rootIndex = noteToIndex(root);
  if (rootIndex === -1) return root;

  const concertIndex = rootIndex + fromOffset;
  const newRootIndex = concertIndex - toOffset;
  const useFlats = PREFER_FLATS.has(root) || root.includes('b');
  return indexToNote(newRootIndex, useFlats);
}

function transposeQualityBassNote(
  quality: string,
  fromOffset: number,
  toOffset: number
): string {
  const slashIdx = quality.indexOf('/');
  if (slashIdx === -1) return quality;

  const beforeSlash = quality.slice(0, slashIdx);
  const afterSlash = quality.slice(slashIdx + 1);

  if (!afterSlash || afterSlash.length === 0) return quality;

  const bassParsed = parseChord(afterSlash);
  if (!bassParsed) return quality;

  const newBassRoot = transposeSingleNote(bassParsed.root, fromOffset, toOffset);
  return beforeSlash + '/' + newBassRoot + bassParsed.quality;
}

function splitConcatenatedNotes(input: string): string[] | null {
  const notes: string[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i].toUpperCase();
    if (ch >= 'A' && ch <= 'G') {
      let note = ch;
      if (i + 1 < input.length && (input[i + 1] === '#' || input[i + 1] === 'b')) {
        note += input[i + 1];
        i += 2;
      } else {
        i += 1;
      }
      if (noteToIndex(note) !== -1) {
        notes.push(note);
      } else {
        return null;
      }
    } else {
      return null;
    }
  }
  return notes.length > 1 ? notes : null;
}

function isOnlyNotes(quality: string): boolean {
  if (!quality || quality.length === 0) return false;
  let i = 0;
  while (i < quality.length) {
    const ch = quality[i].toUpperCase();
    if (ch >= 'A' && ch <= 'G') {
      if (i + 1 < quality.length && (quality[i + 1] === '#' || quality[i + 1] === 'b')) {
        i += 2;
      } else {
        i += 1;
      }
    } else {
      return false;
    }
  }
  return true;
}

export function transposeChord(
  chord: string,
  fromInstrumentKey: string,
  toInstrumentKey: string
): string {
  if (fromInstrumentKey === toInstrumentKey) return chord;

  const normalized = normalizeChordString(chord);
  
  const fromInst = getInstrument(fromInstrumentKey);
  const toInst = getInstrument(toInstrumentKey);

  const concatenated = splitConcatenatedNotes(normalized);
  if (concatenated) {
    return concatenated
      .map((note) => transposeSingleNote(note, fromInst.concertOffset, toInst.concertOffset))
      .join('');
  }

  const parsed = parseChord(normalized);
  if (!parsed) {
    console.log('[Transpose] Could not parse chord:', JSON.stringify(chord));
    return chord;
  }

  if (parsed.quality && isOnlyNotes(parsed.quality)) {
    const allNotes = splitConcatenatedNotes(normalized);
    if (allNotes) {
      return allNotes
        .map((note) => transposeSingleNote(note, fromInst.concertOffset, toInst.concertOffset))
        .join('');
    }
  }

  const newRoot = transposeSingleNote(parsed.root, fromInst.concertOffset, toInst.concertOffset);
  const newQuality = transposeQualityBassNote(parsed.quality, fromInst.concertOffset, toInst.concertOffset);

  return newRoot + newQuality;
}

export function transposeSemitones(chord: string, semitones: number): string {
  const normalized = normalizeChordString(chord);
  const parsed = parseChord(normalized);
  if (!parsed) return chord;

  const rootIndex = noteToIndex(parsed.root);
  if (rootIndex === -1) return chord;

  const useFlats = parsed.root.includes('b');
  const newRoot = indexToNote(rootIndex + semitones, useFlats);

  const slashIdx = parsed.quality.indexOf('/');
  if (slashIdx !== -1) {
    const beforeSlash = parsed.quality.slice(0, slashIdx);
    const afterSlash = parsed.quality.slice(slashIdx + 1);
    const bassParsed = parseChord(afterSlash);
    if (bassParsed) {
      const bassIdx = noteToIndex(bassParsed.root);
      if (bassIdx !== -1) {
        const newBass = indexToNote(bassIdx + semitones, useFlats);
        return newRoot + beforeSlash + '/' + newBass + bassParsed.quality;
      }
    }
  }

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
