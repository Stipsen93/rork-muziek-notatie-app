import { PublicSong, PublicUser } from '@/types/music';

export const MOCK_USERS: PublicUser[] = [
  { id: 'u1', name: 'Jazz Master Mike', instrument: 'alto_sax', songCount: 12 },
  { id: 'u2', name: 'Trumpet Tony', instrument: 'trumpet', songCount: 8 },
  { id: 'u3', name: 'Clara Clarinet', instrument: 'clarinet', songCount: 5 },
  { id: 'u4', name: 'Brass Band Bob', instrument: 'french_horn', songCount: 15 },
];

export const MOCK_PUBLIC_SONGS: PublicSong[] = [
  {
    id: 'pub1',
    title: 'Fly Me to the Moon',
    artist: 'Frank Sinatra',
    sourceInstrument: 'alto_sax',
    folderIds: [],
    isPublic: true,
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now() - 86400000 * 3,
    ownerName: 'Jazz Master Mike',
    ownerId: 'u1',
    lines: [
      {
        id: 'l1',
        text: 'Fly me to the moon',
        chords: [
          { id: 'c1', chord: 'Am', charIndex: 0 },
          { id: 'c2', chord: 'Dm', charIndex: 10 },
        ],
      },
      {
        id: 'l2',
        text: 'Let me play among the stars',
        chords: [
          { id: 'c3', chord: 'G7', charIndex: 0 },
          { id: 'c4', chord: 'C', charIndex: 15 },
        ],
      },
      {
        id: 'l3',
        text: 'Let me see what spring is like',
        chords: [
          { id: 'c5', chord: 'F', charIndex: 0 },
          { id: 'c6', chord: 'Bm7b5', charIndex: 16 },
        ],
      },
      {
        id: 'l4',
        text: 'On Jupiter and Mars',
        chords: [
          { id: 'c7', chord: 'E7', charIndex: 0 },
          { id: 'c8', chord: 'Am', charIndex: 11 },
        ],
      },
    ],
  },
  {
    id: 'pub2',
    title: 'Autumn Leaves',
    artist: 'Joseph Kosma',
    sourceInstrument: 'trumpet',
    folderIds: [],
    isPublic: true,
    createdAt: Date.now() - 86400000 * 5,
    updatedAt: Date.now() - 86400000 * 5,
    ownerName: 'Trumpet Tony',
    ownerId: 'u2',
    lines: [
      {
        id: 'l5',
        text: 'The falling leaves',
        chords: [
          { id: 'c9', chord: 'Cm', charIndex: 0 },
          { id: 'c10', chord: 'F7', charIndex: 8 },
        ],
      },
      {
        id: 'l6',
        text: 'Drift by my window',
        chords: [
          { id: 'c11', chord: 'Bb', charIndex: 0 },
          { id: 'c12', chord: 'Eb', charIndex: 9 },
        ],
      },
    ],
  },
  {
    id: 'pub3',
    title: 'Take Five',
    artist: 'Dave Brubeck',
    sourceInstrument: 'alto_sax',
    folderIds: [],
    isPublic: true,
    createdAt: Date.now() - 86400000 * 7,
    updatedAt: Date.now() - 86400000 * 7,
    ownerName: 'Jazz Master Mike',
    ownerId: 'u1',
    lines: [
      {
        id: 'l7',
        text: 'Da da da da da',
        chords: [
          { id: 'c13', chord: 'Ebm', charIndex: 0 },
          { id: 'c14', chord: 'Bbm7', charIndex: 9 },
        ],
      },
      {
        id: 'l8',
        text: 'Da da da da da da',
        chords: [
          { id: 'c15', chord: 'Ebm', charIndex: 0 },
          { id: 'c16', chord: 'Bbm7', charIndex: 12 },
        ],
      },
    ],
  },
  {
    id: 'pub4',
    title: 'Summertime',
    artist: 'George Gershwin',
    sourceInstrument: 'clarinet',
    folderIds: [],
    isPublic: true,
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000 * 2,
    ownerName: 'Clara Clarinet',
    ownerId: 'u3',
    lines: [
      {
        id: 'l9',
        text: 'Summertime and the livin is easy',
        chords: [
          { id: 'c17', chord: 'Am', charIndex: 0 },
          { id: 'c18', chord: 'E7', charIndex: 15 },
        ],
      },
      {
        id: 'l10',
        text: 'Fish are jumpin and the cotton is high',
        chords: [
          { id: 'c19', chord: 'Am', charIndex: 0 },
          { id: 'c20', chord: 'Dm', charIndex: 20 },
        ],
      },
    ],
  },
];
