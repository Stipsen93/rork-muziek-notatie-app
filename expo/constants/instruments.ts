import { Instrument } from '@/types/music';

export const INSTRUMENTS: Instrument[] = [
  { key: 'concert', name: 'Concert Pitch (C)', shortName: 'Concert', concertOffset: 0, category: 'Concert' },
  { key: 'piano', name: 'Piano', shortName: 'Piano', concertOffset: 0, category: 'Keys' },
  { key: 'flute', name: 'Flute', shortName: 'Flute', concertOffset: 0, category: 'Woodwind' },
  { key: 'violin', name: 'Violin', shortName: 'Violin', concertOffset: 0, category: 'Strings' },
  { key: 'trumpet', name: 'Trumpet (Bb)', shortName: 'Trumpet', concertOffset: -2, category: 'Brass' },
  { key: 'cornet', name: 'Cornet (Bb)', shortName: 'Cornet', concertOffset: -2, category: 'Brass' },
  { key: 'clarinet', name: 'Clarinet (Bb)', shortName: 'Clarinet', concertOffset: -2, category: 'Woodwind' },
  { key: 'tenor_sax', name: 'Tenor Saxophone (Bb)', shortName: 'Tenor Sax', concertOffset: -2, category: 'Woodwind' },
  { key: 'soprano_sax', name: 'Soprano Saxophone (Bb)', shortName: 'Soprano Sax', concertOffset: -2, category: 'Woodwind' },
  { key: 'alto_sax', name: 'Alto Saxophone (Eb)', shortName: 'Alto Sax', concertOffset: 3, category: 'Woodwind' },
  { key: 'bari_sax', name: 'Baritone Saxophone (Eb)', shortName: 'Bari Sax', concertOffset: 3, category: 'Woodwind' },
  { key: 'eb_clarinet', name: 'Eb Clarinet', shortName: 'Eb Clar.', concertOffset: 3, category: 'Woodwind' },
  { key: 'french_horn', name: 'French Horn (F)', shortName: 'Fr. Horn', concertOffset: 5, category: 'Brass' },
  { key: 'trombone', name: 'Trombone', shortName: 'Trombone', concertOffset: 0, category: 'Brass' },
  { key: 'tuba', name: 'Tuba', shortName: 'Tuba', concertOffset: 0, category: 'Brass' },
];

export const INSTRUMENT_MAP = Object.fromEntries(
  INSTRUMENTS.map((inst) => [inst.key, inst])
);

export function getInstrument(key: string): Instrument {
  return INSTRUMENT_MAP[key] ?? INSTRUMENTS[0];
}
