import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import Colors from '@/constants/colors';
import { LyricLine } from '@/types/music';
import { transposeChord } from '@/utils/transposition';
import { CHAR_WIDTH, MONO_FONT_SIZE } from '@/utils/helpers';

const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

interface ChordDisplayProps {
  lines: LyricLine[];
  sourceInstrument: string;
  viewInstrument: string;
}

function ChordDisplayInner({ lines, sourceInstrument, viewInstrument }: ChordDisplayProps) {
  const transposedLines = useMemo(() => {
    return lines.map((line) => ({
      ...line,
      chords: line.chords.map((c) => ({
        ...c,
        chord: transposeChord(c.chord, sourceInstrument, viewInstrument),
      })),
    }));
  }, [lines, sourceInstrument, viewInstrument]);

  return (
    <View style={styles.container}>
      {transposedLines.map((line) => (
        <View key={line.id} style={styles.lineBlock}>
          {line.chords.length > 0 && (
            <View style={styles.chordLine}>
              {line.chords.map((chord) => (
                <Text
                  key={chord.id}
                  style={[
                    styles.chordText,
                    { left: chord.charIndex * CHAR_WIDTH },
                  ]}
                >
                  {chord.chord}
                </Text>
              ))}
            </View>
          )}
          <Text style={styles.lyricText}>
            {line.text || ' '}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const ChordDisplay = React.memo(ChordDisplayInner);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  lineBlock: {
    marginBottom: 4,
  },
  chordLine: {
    height: 22,
    position: 'relative' as const,
  },
  chordText: {
    position: 'absolute' as const,
    top: 0,
    fontSize: MONO_FONT_SIZE,
    fontFamily: MONO_FONT,
    color: Colors.chord,
    fontWeight: '700' as const,
  },
  lyricText: {
    fontSize: MONO_FONT_SIZE,
    fontFamily: MONO_FONT,
    color: Colors.text,
    lineHeight: 20,
  },
});
