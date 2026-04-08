import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { ChevronsUp, ChevronsDown } from 'lucide-react-native';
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
  const [containerWidth, setContainerWidth] = useState<number>(0);

  const handleLayout = useCallback((e: { nativeEvent: { layout: { width: number } } }) => {
    setContainerWidth(e.nativeEvent.layout.width - 32);
  }, []);

  const transposedLines = useMemo(() => {
    const effectiveWidth = containerWidth > 0 ? containerWidth : 300;
    return lines.map((line) => {
      const isNoLyrics = !line.text || !line.text.trim();
      const totalLen = isNoLyrics
        ? Math.max(1, line.chords.length)
        : line.text.length || 1;

      const chords = line.chords
        .map((c, idx) => {
          let fraction: number;
          if (isNoLyrics) {
            const count = line.chords.length;
            fraction = count <= 1 ? 0 : (idx / count) * 0.92;
          } else {
            fraction = totalLen > 0 ? Math.min(1, Math.max(0, c.charIndex / totalLen)) : 0;
          }
          return {
            ...c,
            chord: transposeChord(c.chord, sourceInstrument, viewInstrument),
            fraction,
          };
        })
        .sort((a, b) => a.fraction - b.fraction);

      const resolvedPositions: number[] = [];
      for (let i = 0; i < chords.length; i++) {
        let pos = chords[i].fraction * effectiveWidth;
        if (resolvedPositions.length > 0) {
          const prevIdx = resolvedPositions.length - 1;
          const prevEnd = resolvedPositions[prevIdx] + chords[prevIdx].chord.length * CHAR_WIDTH + 6;
          if (pos < prevEnd) {
            pos = prevEnd;
          }
        }
        resolvedPositions.push(pos);
      }

      return {
        ...line,
        chords: chords.map((c, i) => ({ ...c, resolvedLeft: resolvedPositions[i] })),
      };
    });
  }, [lines, sourceInstrument, viewInstrument, containerWidth]);

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {transposedLines.map((line) => {
        if (line.lineType === 'blank') {
          return <View key={line.id} style={styles.blankSpacer} />;
        }
        return (
          <View key={line.id} style={styles.lineBlock}>
            {line.chords.length > 0 && (
              <View style={styles.chordLine}>
                {line.chords.map((chord) => {
                  const octave = (chord as { octave?: number }).octave ?? 0;
                  return (
                    <View
                      key={chord.id}
                      style={[
                        styles.chordWithOctave,
                        { left: (chord as { resolvedLeft?: number }).resolvedLeft ?? 0 },
                      ]}
                    >
                      <Text style={styles.chordText}>
                        {chord.chord}
                      </Text>
                      {octave === 1 && (
                        <ChevronsUp size={10} color={Colors.accent} style={styles.octaveIcon} />
                      )}
                      {octave === -1 && (
                        <ChevronsDown size={10} color={Colors.accent} style={styles.octaveIcon} />
                      )}
                    </View>
                  );
                })}
              </View>
            )}
            <View style={styles.lyricLineContainer}>
              <Text style={styles.lyricText}>
                {line.text || ' '}
              </Text>
              {line.text ? <View style={styles.lyricUnderline} /> : null}
            </View>
          </View>
        );
      })}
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
  chordWithOctave: {
    position: 'absolute' as const,
    top: 0,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  chordText: {
    fontSize: MONO_FONT_SIZE,
    fontFamily: MONO_FONT,
    color: Colors.chord,
    fontWeight: '700' as const,
  },
  octaveIcon: {
    marginLeft: 1,
    marginTop: -2,
  },
  lyricLineContainer: {
    position: 'relative' as const,
  },
  lyricText: {
    fontSize: MONO_FONT_SIZE,
    fontFamily: MONO_FONT,
    color: Colors.text,
    lineHeight: 20,
  },
  lyricUnderline: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: 1,
    marginBottom: 1,
  },
  blankSpacer: {
    height: 18,
  },
});
