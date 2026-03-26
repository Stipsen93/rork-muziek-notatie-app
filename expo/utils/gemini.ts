const GEMINI_API_KEY = 'AIzaSyD-20s46dPFmsgWID6o1A199ehr2_otd_I';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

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
  console.log('[Gemini] Sending image for analysis...');

  const prompt = `You are a music sheet / chord sheet analyzer. Analyze this image of sheet music or a chord chart.

Extract the following information and return it as JSON:
1. The title of the song (if visible), otherwise return empty string
2. For each line/measure, extract:
   - The lyrics text (if any). If there are no lyrics, return empty string for text.
   - The chords/notes that appear above the lyrics, with their approximate character position in the text.
     If there are no lyrics, still return the chords with charIndex spaced evenly (0, 3, 6, 9, etc.)

IMPORTANT RULES:
- Chords should be standard notation: C, D, E, F, G, A, B with optional #, b, m suffixes
- charIndex is the character position in the lyrics text where the chord appears above
- If no lyrics, set text to "" and space charIndex values evenly (0, 4, 8, 12...)
- Group chords by their line/measure in the sheet music
- Return ONLY valid JSON, no markdown

Return format:
{
  "title": "Song Title",
  "hasLyrics": true,
  "lines": [
    {
      "text": "lyrics text here",
      "chords": [
        { "chord": "C", "charIndex": 0 },
        { "chord": "G", "charIndex": 8 }
      ]
    }
  ]
}`;

  const body = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Image,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
    },
  };

  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[Gemini] API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('[Gemini] Response received');

  const textContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textContent) {
    console.error('[Gemini] No text in response:', JSON.stringify(data));
    throw new Error('No response from Gemini');
  }

  const jsonMatch = textContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('[Gemini] Could not parse JSON from:', textContent);
    throw new Error('Could not parse response');
  }

  const result = JSON.parse(jsonMatch[0]) as ScanResult;
  console.log('[Gemini] Parsed result:', result.title, 'lines:', result.lines.length, 'hasLyrics:', result.hasLyrics);

  return result;
}
