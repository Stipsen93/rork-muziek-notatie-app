export interface ChordPlacement {
  id: string;
  chord: string;
  charIndex: number;
  octave?: -1 | 0 | 1;
}

export type LineType = 'normal' | 'blank';

export interface LyricLine {
  id: string;
  text: string;
  chords: ChordPlacement[];
  lineType?: LineType;
  measureStart?: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  sourceInstrument: string;
  sourceKey?: string;
  lines: LyricLine[];
  folderIds: string[];
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  isPublic: boolean;
  createdAt: number;
}

export interface Instrument {
  key: string;
  name: string;
  shortName: string;
  concertOffset: number;
  category: string;
}

export interface UserProfile {
  name: string;
  defaultInstrument: string;
}

export interface PublicUser {
  id: string;
  name: string;
  instrument: string;
  songCount: number;
}

export interface PublicSong extends Song {
  ownerName: string;
  ownerId: string;
}
