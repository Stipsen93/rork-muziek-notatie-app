const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY || '';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

export interface ScannedLine {
  text: string;
  chords: { chord: string; charIndex: number }[];
}

export interface ScanResult {
  title: string;
  lines: ScannedLine[];
  hasLyrics: boolean;
}

export async function scanSheetMusic(base64Image: string, mimeType: string): Promise<ScanResult> {
  console.log('[OpenAI] Sending image for analysis...');

  const prompt = `You are a music sheet / chord sheet analyzer. Analyze this image carefully.

The image can be one of these formats:
1. A chord chart with lyrics and chords above them
2. A chord chart with only chords/notes, no lyrics
3. A note sheet with ONLY note names written in rows/columns (like handwritten or printed lists of notes: D, C#, E, F#, GG, F#F#, etc.)

For format 3 (note name sheets):
- Notes are typically written in columns read from top to bottom, or rows read left to right
- Each column or row represents a sequence/line of notes to be played
- Notes can include sharps (#) and flats (b), e.g. C#, Db, F#
- Double notes like "GG" mean two G notes, "F#F#" means two F# notes, "AAAA" means four A notes
- Split double/multiple notes into individual notes: "GG" becomes two separate "G" entries, "F#F#" becomes two separate "F#" entries, "AAAA" becomes four separate "A" entries
- Read the notes in the order they appear (top to bottom per column, left to right across columns)
- Group notes into lines based on the visual rows/columns in the sheet
- Look for a title (often marked as "Titel:" or at the top of the page)
- Look for labels like "Octaaf" which indicate it's a note-based sheet

Extract the following information and return it as JSON:
1. The title of the song (if visible), otherwise return empty string
2. For each line/measure/row, extract:
   - The lyrics text (if any). If there are no lyrics, return empty string for text.
   - The chords/notes with their charIndex positions.
     If there are no lyrics, set text to "" and space charIndex values evenly (0, 4, 8, 12...)

IMPORTANT RULES:
- Notes/chords should be standard notation: C, D, E, F, G, A, B with optional #, b, m suffixes
- Split combined notes: "GG" → two "G", "F#F#" → two "F#", "AAAA" → four "A", "F#F#F#" → three "F#"
- charIndex is the character position in the lyrics text where the chord appears above
- If no lyrics, set text to "" and space charIndex values evenly (0, 4, 8, 12...)
- Group notes by their visual line/row/column in the sheet music
- Each visual row of notes should be one line entry
- Return ONLY valid JSON, no markdown

Return format:
{
  "title": "Song Title",
  "hasLyrics": false,
  "lines": [
    {
      "text": "",
      "chords": [
        { "chord": "D", "charIndex": 0 },
        { "chord": "C#", "charIndex": 4 },
        { "chord": "G", "charIndex": 8 },
        { "chord": "G", "charIndex": 12 }
      ]
    }
  ]
}`;

  const body = {
    model: 'gpt-4o',
    messages: [
      {
        role: 'user' as const,
        content: [
          { type: 'text' as const, text: prompt },
          {
            type: 'image_url' as const,
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
            },
          },
        ],
      },
    ],
    temperature: 0.1,
    max_tokens: 4096,
  };

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[OpenAI] API error:', response.status, errorText);
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('[OpenAI] Response received');

  const textContent = data?.choices?.[0]?.message?.content;
  if (!textContent) {
    console.error('[OpenAI] No text in response:', JSON.stringify(data));
    throw new Error('No response from OpenAI');
  }

  const jsonMatch = textContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('[OpenAI] Could not parse JSON from:', textContent);
    throw new Error('Could not parse response');
  }

  const result = JSON.parse(jsonMatch[0]) as ScanResult;
  console.log('[OpenAI] Parsed result:', result.title, 'lines:', result.lines.length, 'hasLyrics:', result.hasLyrics);

  return result;
}
