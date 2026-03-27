import { LyricLine } from '@/types/music';

export interface RecommendedSong {
  id: string;
  title: string;
  artist: string;
  instrument: string;
  lines: LyricLine[];
}

export const RECOMMENDED_SONGS: RecommendedSong[] = [
  {
    id: 'rec-1',
    title: 'Amazing Grace',
    artist: 'Traditional',
    instrument: 'trumpet',
    lines: [
      { id: 'r1l1', text: 'Amazing grace how sweet the sound', chords: [{ id: 'r1c1', chord: 'G', charIndex: 0 }, { id: 'r1c2', chord: 'C', charIndex: 14 }] },
      { id: 'r1l2', text: 'That saved a wretch like me', chords: [{ id: 'r1c3', chord: 'G', charIndex: 0 }, { id: 'r1c4', chord: 'D', charIndex: 16 }] },
      { id: 'r1l3', text: 'I once was lost but now am found', chords: [{ id: 'r1c5', chord: 'G', charIndex: 0 }, { id: 'r1c6', chord: 'C', charIndex: 18 }] },
      { id: 'r1l4', text: 'Was blind but now I see', chords: [{ id: 'r1c7', chord: 'G', charIndex: 0 }, { id: 'r1c8', chord: 'D', charIndex: 14 }] },
    ],
  },
  {
    id: 'rec-2',
    title: 'When The Saints Go Marching In',
    artist: 'Traditional',
    instrument: 'trumpet',
    lines: [
      { id: 'r2l1', text: 'Oh when the saints go marching in', chords: [{ id: 'r2c1', chord: 'C', charIndex: 0 }, { id: 'r2c2', chord: 'G', charIndex: 18 }] },
      { id: 'r2l2', text: 'Oh when the saints go marching in', chords: [{ id: 'r2c3', chord: 'Am', charIndex: 0 }, { id: 'r2c4', chord: 'F', charIndex: 18 }] },
      { id: 'r2l3', text: 'Oh Lord I want to be in that number', chords: [{ id: 'r2c5', chord: 'C', charIndex: 0 }, { id: 'r2c6', chord: 'G7', charIndex: 20 }] },
      { id: 'r2l4', text: 'When the saints go marching in', chords: [{ id: 'r2c7', chord: 'C', charIndex: 0 }, { id: 'r2c8', chord: 'F', charIndex: 18 }] },
    ],
  },
  {
    id: 'rec-3',
    title: 'Danny Boy',
    artist: 'Frederic Weatherly',
    instrument: 'flute',
    lines: [
      { id: 'r3l1', text: 'Oh Danny boy the pipes the pipes are calling', chords: [{ id: 'r3c1', chord: 'C', charIndex: 0 }, { id: 'r3c2', chord: 'F', charIndex: 14 }, { id: 'r3c3', chord: 'C', charIndex: 30 }] },
      { id: 'r3l2', text: 'From glen to glen and down the mountainside', chords: [{ id: 'r3c4', chord: 'Am', charIndex: 0 }, { id: 'r3c5', chord: 'G', charIndex: 20 }] },
      { id: 'r3l3', text: 'The summers gone and all the flowers are dying', chords: [{ id: 'r3c6', chord: 'C', charIndex: 0 }, { id: 'r3c7', chord: 'F', charIndex: 20 }] },
      { id: 'r3l4', text: 'Tis you tis you must go and I must bide', chords: [{ id: 'r3c8', chord: 'G', charIndex: 0 }, { id: 'r3c9', chord: 'C', charIndex: 26 }] },
    ],
  },
  {
    id: 'rec-4',
    title: 'Summertime',
    artist: 'George Gershwin',
    instrument: 'alto_sax',
    lines: [
      { id: 'r4l1', text: 'Summertime and the livin is easy', chords: [{ id: 'r4c1', chord: 'Am', charIndex: 0 }, { id: 'r4c2', chord: 'E7', charIndex: 15 }] },
      { id: 'r4l2', text: 'Fish are jumpin and the cotton is high', chords: [{ id: 'r4c3', chord: 'Am', charIndex: 0 }, { id: 'r4c4', chord: 'Dm', charIndex: 20 }] },
      { id: 'r4l3', text: 'Oh your daddy is rich and your mama is good lookin', chords: [{ id: 'r4c5', chord: 'F', charIndex: 0 }, { id: 'r4c6', chord: 'E7', charIndex: 28 }] },
      { id: 'r4l4', text: 'So hush little baby dont you cry', chords: [{ id: 'r4c7', chord: 'Am', charIndex: 0 }, { id: 'r4c8', chord: 'E7', charIndex: 18 }] },
    ],
  },
  {
    id: 'rec-5',
    title: 'My Heart Will Go On',
    artist: 'Celine Dion',
    instrument: 'flute',
    lines: [
      { id: 'r5l1', text: 'Every night in my dreams', chords: [{ id: 'r5c1', chord: 'E', charIndex: 0 }, { id: 'r5c2', chord: 'B', charIndex: 12 }] },
      { id: 'r5l2', text: 'I see you I feel you', chords: [{ id: 'r5c3', chord: 'A', charIndex: 0 }, { id: 'r5c4', chord: 'B', charIndex: 10 }] },
      { id: 'r5l3', text: 'That is how I know you go on', chords: [{ id: 'r5c5', chord: 'E', charIndex: 0 }, { id: 'r5c6', chord: 'B', charIndex: 16 }] },
      { id: 'r5l4', text: 'Near far wherever you are', chords: [{ id: 'r5c7', chord: 'C#m', charIndex: 0 }, { id: 'r5c8', chord: 'B', charIndex: 14 }] },
    ],
  },
  {
    id: 'rec-6',
    title: 'Careless Whisper',
    artist: 'George Michael',
    instrument: 'alto_sax',
    lines: [
      { id: 'r6l1', text: 'I feel so unsure', chords: [{ id: 'r6c1', chord: 'Dm', charIndex: 0 }, { id: 'r6c2', chord: 'Gm', charIndex: 8 }] },
      { id: 'r6l2', text: 'As I take your hand and lead you to the dance floor', chords: [{ id: 'r6c3', chord: 'Bb', charIndex: 0 }, { id: 'r6c4', chord: 'Am', charIndex: 28 }] },
      { id: 'r6l3', text: 'As the music dies something in your eyes', chords: [{ id: 'r6c5', chord: 'Dm', charIndex: 0 }, { id: 'r6c6', chord: 'Gm', charIndex: 22 }] },
      { id: 'r6l4', text: 'Calls to mind a silver screen and all its sad goodbyes', chords: [{ id: 'r6c7', chord: 'Bb', charIndex: 0 }, { id: 'r6c8', chord: 'Am', charIndex: 30 }] },
    ],
  },
  {
    id: 'rec-7',
    title: 'Moon River',
    artist: 'Henry Mancini',
    instrument: 'clarinet',
    lines: [
      { id: 'r7l1', text: 'Moon river wider than a mile', chords: [{ id: 'r7c1', chord: 'C', charIndex: 0 }, { id: 'r7c2', chord: 'Am', charIndex: 12 }] },
      { id: 'r7l2', text: 'Im crossing you in style some day', chords: [{ id: 'r7c3', chord: 'F', charIndex: 0 }, { id: 'r7c4', chord: 'C', charIndex: 18 }] },
      { id: 'r7l3', text: 'Oh dream maker you heart breaker', chords: [{ id: 'r7c5', chord: 'F', charIndex: 0 }, { id: 'r7c6', chord: 'Dm', charIndex: 16 }] },
      { id: 'r7l4', text: 'Wherever youre goin im goin your way', chords: [{ id: 'r7c7', chord: 'G7', charIndex: 0 }, { id: 'r7c8', chord: 'C', charIndex: 22 }] },
    ],
  },
  {
    id: 'rec-8',
    title: 'The Pink Panther Theme',
    artist: 'Henry Mancini',
    instrument: 'tenor_sax',
    lines: [
      { id: 'r8l1', text: 'Da dum da dum da dum da dum da dum', chords: [{ id: 'r8c1', chord: 'Em', charIndex: 0 }, { id: 'r8c2', chord: 'G', charIndex: 16 }] },
      { id: 'r8l2', text: 'Da dum da daaaa da da da dum', chords: [{ id: 'r8c3', chord: 'C', charIndex: 0 }, { id: 'r8c4', chord: 'Em', charIndex: 14 }] },
      { id: 'r8l3', text: 'Da dum da dum da dum da dum da dum', chords: [{ id: 'r8c5', chord: 'Em', charIndex: 0 }, { id: 'r8c6', chord: 'B7', charIndex: 16 }] },
    ],
  },
  {
    id: 'rec-9',
    title: 'What A Wonderful World',
    artist: 'Louis Armstrong',
    instrument: 'trumpet',
    lines: [
      { id: 'r9l1', text: 'I see trees of green red roses too', chords: [{ id: 'r9c1', chord: 'F', charIndex: 0 }, { id: 'r9c2', chord: 'Am', charIndex: 16 }] },
      { id: 'r9l2', text: 'I see them bloom for me and you', chords: [{ id: 'r9c3', chord: 'Bb', charIndex: 0 }, { id: 'r9c4', chord: 'Am', charIndex: 16 }] },
      { id: 'r9l3', text: 'And I think to myself', chords: [{ id: 'r9c5', chord: 'Gm', charIndex: 0 }, { id: 'r9c6', chord: 'F', charIndex: 10 }] },
      { id: 'r9l4', text: 'What a wonderful world', chords: [{ id: 'r9c7', chord: 'A7', charIndex: 0 }, { id: 'r9c8', chord: 'Dm', charIndex: 10 }, { id: 'r9c9', chord: 'F', charIndex: 16 }] },
    ],
  },
  {
    id: 'rec-10',
    title: 'Baker Street',
    artist: 'Gerry Rafferty',
    instrument: 'alto_sax',
    lines: [
      { id: 'r10l1', text: 'Winding your way down on Baker Street', chords: [{ id: 'r10c1', chord: 'A', charIndex: 0 }, { id: 'r10c2', chord: 'D', charIndex: 20 }] },
      { id: 'r10l2', text: 'Light in your head and dead on your feet', chords: [{ id: 'r10c3', chord: 'A', charIndex: 0 }, { id: 'r10c4', chord: 'E', charIndex: 20 }] },
      { id: 'r10l3', text: 'Well another crazy day you drink the night away', chords: [{ id: 'r10c5', chord: 'D', charIndex: 0 }, { id: 'r10c6', chord: 'A', charIndex: 28 }] },
    ],
  },
  {
    id: 'rec-11',
    title: 'Feeling Good',
    artist: 'Nina Simone',
    instrument: 'trumpet',
    lines: [
      { id: 'r11l1', text: 'Birds flying high you know how I feel', chords: [{ id: 'r11c1', chord: 'Gm', charIndex: 0 }, { id: 'r11c2', chord: 'Gm/F', charIndex: 18 }] },
      { id: 'r11l2', text: 'Sun in the sky you know how I feel', chords: [{ id: 'r11c3', chord: 'Eb', charIndex: 0 }, { id: 'r11c4', chord: 'D7', charIndex: 18 }] },
      { id: 'r11l3', text: 'Breeze driftin on by you know how I feel', chords: [{ id: 'r11c5', chord: 'Gm', charIndex: 0 }, { id: 'r11c6', chord: 'Gm/F', charIndex: 20 }] },
      { id: 'r11l4', text: 'Its a new dawn its a new day its a new life for me', chords: [{ id: 'r11c7', chord: 'Eb', charIndex: 0 }, { id: 'r11c8', chord: 'D7', charIndex: 28 }, { id: 'r11c9', chord: 'Gm', charIndex: 40 }] },
    ],
  },
  {
    id: 'rec-12',
    title: 'Hallelujah',
    artist: 'Leonard Cohen',
    instrument: 'clarinet',
    lines: [
      { id: 'r12l1', text: 'I heard there was a secret chord', chords: [{ id: 'r12c1', chord: 'C', charIndex: 0 }, { id: 'r12c2', chord: 'Am', charIndex: 16 }] },
      { id: 'r12l2', text: 'That David played and it pleased the Lord', chords: [{ id: 'r12c3', chord: 'C', charIndex: 0 }, { id: 'r12c4', chord: 'Am', charIndex: 20 }] },
      { id: 'r12l3', text: 'But you dont really care for music do you', chords: [{ id: 'r12c5', chord: 'F', charIndex: 0 }, { id: 'r12c6', chord: 'G', charIndex: 22 }] },
      { id: 'r12l4', text: 'Hallelujah hallelujah', chords: [{ id: 'r12c7', chord: 'Am', charIndex: 0 }, { id: 'r12c8', chord: 'F', charIndex: 11 }] },
    ],
  },
  {
    id: 'rec-13',
    title: 'Tequila',
    artist: 'The Champs',
    instrument: 'tenor_sax',
    lines: [
      { id: 'r13l1', text: 'Da da da da da da daa', chords: [{ id: 'r13c1', chord: 'F', charIndex: 0 }, { id: 'r13c2', chord: 'Eb', charIndex: 12 }] },
      { id: 'r13l2', text: 'Da da da da da da daa', chords: [{ id: 'r13c3', chord: 'F', charIndex: 0 }, { id: 'r13c4', chord: 'Eb', charIndex: 12 }] },
      { id: 'r13l3', text: 'Da da da da da da daa da da', chords: [{ id: 'r13c5', chord: 'F', charIndex: 0 }, { id: 'r13c6', chord: 'Cm', charIndex: 14 }, { id: 'r13c7', chord: 'F', charIndex: 22 }] },
      { id: 'r13l4', text: 'Tequila!', chords: [{ id: 'r13c8', chord: 'F', charIndex: 0 }] },
    ],
  },
  {
    id: 'rec-14',
    title: 'Somewhere Over The Rainbow',
    artist: 'Harold Arlen',
    instrument: 'flute',
    lines: [
      { id: 'r14l1', text: 'Somewhere over the rainbow way up high', chords: [{ id: 'r14c1', chord: 'C', charIndex: 0 }, { id: 'r14c2', chord: 'Em', charIndex: 20 }] },
      { id: 'r14l2', text: 'Theres a land that I heard of once in a lullaby', chords: [{ id: 'r14c3', chord: 'F', charIndex: 0 }, { id: 'r14c4', chord: 'C', charIndex: 24 }] },
      { id: 'r14l3', text: 'Somewhere over the rainbow skies are blue', chords: [{ id: 'r14c5', chord: 'C', charIndex: 0 }, { id: 'r14c6', chord: 'Em', charIndex: 22 }] },
      { id: 'r14l4', text: 'And the dreams that you dare to dream really do come true', chords: [{ id: 'r14c7', chord: 'F', charIndex: 0 }, { id: 'r14c8', chord: 'G', charIndex: 20 }, { id: 'r14c9', chord: 'C', charIndex: 40 }] },
    ],
  },
  {
    id: 'rec-15',
    title: 'Take The A Train',
    artist: 'Billy Strayhorn',
    instrument: 'alto_sax',
    lines: [
      { id: 'r15l1', text: 'You must take the A train', chords: [{ id: 'r15c1', chord: 'C', charIndex: 0 }, { id: 'r15c2', chord: 'D7', charIndex: 14 }] },
      { id: 'r15l2', text: 'To go to Sugar Hill way up in Harlem', chords: [{ id: 'r15c3', chord: 'Dm7', charIndex: 0 }, { id: 'r15c4', chord: 'G7', charIndex: 20 }] },
      { id: 'r15l3', text: 'If you miss the A train', chords: [{ id: 'r15c5', chord: 'C', charIndex: 0 }, { id: 'r15c6', chord: 'D7', charIndex: 12 }] },
      { id: 'r15l4', text: 'Youll find youve missed the quickest way to Harlem', chords: [{ id: 'r15c7', chord: 'Dm7', charIndex: 0 }, { id: 'r15c8', chord: 'G7', charIndex: 24 }, { id: 'r15c9', chord: 'C', charIndex: 38 }] },
    ],
  },
  {
    id: 'rec-16',
    title: 'Misty',
    artist: 'Erroll Garner',
    instrument: 'tenor_sax',
    lines: [
      { id: 'r16l1', text: 'Look at me Im as helpless as a kitten up a tree', chords: [{ id: 'r16c1', chord: 'Eb', charIndex: 0 }, { id: 'r16c2', chord: 'Bbm7', charIndex: 24 }] },
      { id: 'r16l2', text: 'And I feel like Im clinging to a cloud', chords: [{ id: 'r16c3', chord: 'Eb7', charIndex: 0 }, { id: 'r16c4', chord: 'Ab', charIndex: 20 }] },
      { id: 'r16l3', text: 'I cant understand I get misty just holding your hand', chords: [{ id: 'r16c5', chord: 'Abm', charIndex: 0 }, { id: 'r16c6', chord: 'Bb7', charIndex: 26 }, { id: 'r16c7', chord: 'Eb', charIndex: 40 }] },
    ],
  },
  {
    id: 'rec-17',
    title: 'Cantina Band',
    artist: 'John Williams',
    instrument: 'clarinet',
    lines: [
      { id: 'r17l1', text: 'Da da dadada da dadada da dada', chords: [{ id: 'r17c1', chord: 'F', charIndex: 0 }, { id: 'r17c2', chord: 'C', charIndex: 16 }] },
      { id: 'r17l2', text: 'Da da dadada da dadada', chords: [{ id: 'r17c3', chord: 'F', charIndex: 0 }, { id: 'r17c4', chord: 'Bb', charIndex: 12 }] },
      { id: 'r17l3', text: 'Da da dadada da dadada da dada', chords: [{ id: 'r17c5', chord: 'F', charIndex: 0 }, { id: 'r17c6', chord: 'C7', charIndex: 16 }] },
      { id: 'r17l4', text: 'Da da dadada daaaa', chords: [{ id: 'r17c7', chord: 'F', charIndex: 0 }] },
    ],
  },
  {
    id: 'rec-18',
    title: 'Georgia On My Mind',
    artist: 'Hoagy Carmichael',
    instrument: 'trumpet',
    lines: [
      { id: 'r18l1', text: 'Georgia Georgia the whole day through', chords: [{ id: 'r18c1', chord: 'F', charIndex: 0 }, { id: 'r18c2', chord: 'A7', charIndex: 18 }] },
      { id: 'r18l2', text: 'Just an old sweet song keeps Georgia on my mind', chords: [{ id: 'r18c3', chord: 'Dm', charIndex: 0 }, { id: 'r18c4', chord: 'Gm', charIndex: 22 }, { id: 'r18c5', chord: 'C7', charIndex: 36 }] },
      { id: 'r18l3', text: 'Georgia Georgia a song of you', chords: [{ id: 'r18c6', chord: 'F', charIndex: 0 }, { id: 'r18c7', chord: 'A7', charIndex: 18 }] },
      { id: 'r18l4', text: 'Comes as sweet and clear as moonlight through the pines', chords: [{ id: 'r18c8', chord: 'Dm', charIndex: 0 }, { id: 'r18c9', chord: 'Gm', charIndex: 28 }, { id: 'r18c10', chord: 'F', charIndex: 44 }] },
    ],
  },
  {
    id: 'rec-19',
    title: 'In The Mood',
    artist: 'Glenn Miller',
    instrument: 'soprano_sax',
    lines: [
      { id: 'r19l1', text: 'Da da da da da da daa daa', chords: [{ id: 'r19c1', chord: 'Ab', charIndex: 0 }, { id: 'r19c2', chord: 'Bb', charIndex: 14 }] },
      { id: 'r19l2', text: 'Da da da da da da daa daa', chords: [{ id: 'r19c3', chord: 'Ab', charIndex: 0 }, { id: 'r19c4', chord: 'Eb', charIndex: 14 }] },
      { id: 'r19l3', text: 'In the mood thats what it tells me', chords: [{ id: 'r19c5', chord: 'Ab', charIndex: 0 }, { id: 'r19c6', chord: 'Bb', charIndex: 18 }] },
      { id: 'r19l4', text: 'In the mood and when they get it', chords: [{ id: 'r19c7', chord: 'Eb', charIndex: 0 }, { id: 'r19c8', chord: 'Ab', charIndex: 18 }] },
    ],
  },
  {
    id: 'rec-20',
    title: 'All Of Me',
    artist: 'John Legend',
    instrument: 'flute',
    lines: [
      { id: 'r20l1', text: 'What would I do without your smart mouth', chords: [{ id: 'r20c1', chord: 'Ab', charIndex: 0 }, { id: 'r20c2', chord: 'Fm', charIndex: 20 }] },
      { id: 'r20l2', text: 'Drawing me in and you kicking me out', chords: [{ id: 'r20c3', chord: 'Db', charIndex: 0 }, { id: 'r20c4', chord: 'Eb', charIndex: 20 }] },
      { id: 'r20l3', text: 'Cause all of me loves all of you', chords: [{ id: 'r20c5', chord: 'Ab', charIndex: 0 }, { id: 'r20c6', chord: 'Fm', charIndex: 16 }] },
      { id: 'r20l4', text: 'Love your curves and all your edges', chords: [{ id: 'r20c7', chord: 'Db', charIndex: 0 }, { id: 'r20c8', chord: 'Eb', charIndex: 18 }] },
    ],
  },
];
