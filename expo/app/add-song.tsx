import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  Modal,
  Platform,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  LayoutChangeEvent,
  KeyboardAvoidingView,
  Pressable,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router';
import {
  ChevronDown,
  Music2,
  FileText,
  Type,
  Check,
  X,
  Plus,
  GripHorizontal,
  ScanLine,
  Camera,
  Image as ImageIcon,
  Lock,
  Unlock,
  Eye,
  Pencil,
  Minus,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Alert } from 'react-native';
import Colors from '@/constants/colors';
import { INSTRUMENTS } from '@/constants/instruments';
import { useSongs } from '@/hooks/useSongsContext';
import { useLanguage } from '@/hooks/useLanguageContext';
import { generateId } from '@/utils/helpers';
import { Song } from '@/types/music';
import { scanSheetMusic, ScanResult } from '@/utils/gemini';


const BASE_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const EXTENDED_NOTES: Record<string, string[]> = {
  C: ['C', 'C#', 'Cb', 'Cm'],
  D: ['D', 'D#', 'Db', 'Dm'],
  E: ['E', 'E#', 'Eb', 'Em'],
  F: ['F', 'F#', 'Fb', 'Fm'],
  G: ['G', 'G#', 'Gb', 'Gm'],
  A: ['A', 'A#', 'Ab', 'Am'],
  B: ['B', 'B#', 'Bb', 'Bm'],
};

const CHROMATIC_SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMATIC_FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10];
const SHARP_ROOTS = new Set(['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']);

const BAR_BEATS = ['1', '2', '3', '4'];
const MIN_DRAG_PX = 3;
const MAX_CHORDS_PER_LINE = 12;
const POSITION_SCALE = 10000;

function getScaleNotes(selectedKey: string | null): string[] {
  if (!selectedKey) return CHROMATIC_SHARPS;

  const isMinor = selectedKey.endsWith('m') && selectedKey.length > 1;
  const root = isMinor ? selectedKey.slice(0, -1) : selectedKey;
  const intervals = isMinor ? MINOR_INTERVALS : MAJOR_INTERVALS;

  const useFlats = !SHARP_ROOTS.has(root) || root.includes('b');
  const chromatic = useFlats ? CHROMATIC_FLATS : CHROMATIC_SHARPS;

  let rootIndex = chromatic.indexOf(root);
  if (rootIndex === -1) {
    const alt = useFlats ? CHROMATIC_SHARPS : CHROMATIC_FLATS;
    rootIndex = alt.indexOf(root);
    if (rootIndex === -1) return chromatic;
    return intervals.map((i) => alt[(rootIndex + i) % 12]);
  }

  return intervals.map((i) => chromatic[(rootIndex + i) % 12]);
}

type LyricsMode = 'with' | 'without';

interface EditorChord {
  id: string;
  chord: string;
  position: number;
  octave?: -1 | 0 | 1;
}

interface EditorLine {
  id: string;
  text: string;
  words: string[];
  chords: EditorChord[];
  lineType?: 'normal' | 'blank';
  measureStart?: boolean;
}

interface DraggableChordProps {
  chord: EditorChord;
  lineWidth: number;
  onMove: (chordId: string, newPosition: number) => void;
  onDelete: (chordId: string) => void;
  onSelect: (chordId: string) => void;
  isSelected: boolean;
  dense: boolean;
}

function DraggableChordBadge({ chord, lineWidth, onMove, onDelete, onSelect, isSelected, dense }: DraggableChordProps) {
  const animatedLeft = useRef(new Animated.Value(chord.position * lineWidth)).current;
  const handlePulse = useRef(new Animated.Value(0)).current;
  const chordRef = useRef(chord);
  chordRef.current = chord;
  const lineWidthRef = useRef(lineWidth);
  lineWidthRef.current = lineWidth;
  const isSelectedRef = useRef(isSelected);
  isSelectedRef.current = isSelected;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;
  const isDragging = useRef(false);
  const startLeft = useRef(0);

  useEffect(() => {
    animatedLeft.setValue(chord.position * lineWidth);
  }, [chord.position, lineWidth, animatedLeft]);

  useEffect(() => {
    if (isSelected) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(handlePulse, { toValue: 1, duration: 800, useNativeDriver: false }),
          Animated.timing(handlePulse, { toValue: 0, duration: 800, useNativeDriver: false }),
        ])
      ).start();
    } else {
      handlePulse.setValue(0);
    }
  }, [isSelected, handlePulse]);

  const handlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        isDragging.current = false;
        startLeft.current = chordRef.current.position * lineWidthRef.current;
      },
      onPanResponderMove: (_: GestureResponderEvent, gs: PanResponderGestureState) => {
        if (!isSelectedRef.current) return;
        if (Math.abs(gs.dx) > MIN_DRAG_PX) {
          isDragging.current = true;
        }
        if (isDragging.current) {
          const w = lineWidthRef.current;
          const maxLeft = 0.95 * w;
          const newLeft = Math.max(0, Math.min(maxLeft, startLeft.current + gs.dx));
          animatedLeft.setValue(newLeft);
        }
      },
      onPanResponderRelease: (_: GestureResponderEvent, gs: PanResponderGestureState) => {
        if (!isSelectedRef.current || !isDragging.current) {
          onSelectRef.current(chordRef.current.id);
          if (Platform.OS !== 'web') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          return;
        }
        const w = lineWidthRef.current;
        if (w > 0) {
          const newPos = Math.max(0, Math.min(0.95, chordRef.current.position + gs.dx / w));
          animatedLeft.setValue(newPos * w);
          onMoveRef.current(chordRef.current.id, newPos);
          if (Platform.OS !== 'web') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }
      },
    })
  ).current;

  const dragHandlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        isDragging.current = false;
        startLeft.current = chordRef.current.position * lineWidthRef.current;
        if (Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      },
      onPanResponderMove: (_: GestureResponderEvent, gs: PanResponderGestureState) => {
        if (Math.abs(gs.dx) > MIN_DRAG_PX) {
          isDragging.current = true;
        }
        if (isDragging.current) {
          const w = lineWidthRef.current;
          const maxLeft = 0.95 * w;
          const newLeft = Math.max(0, Math.min(maxLeft, startLeft.current + gs.dx));
          animatedLeft.setValue(newLeft);
        }
      },
      onPanResponderRelease: (_: GestureResponderEvent, gs: PanResponderGestureState) => {
        if (!isDragging.current) return;
        const w = lineWidthRef.current;
        if (w > 0) {
          const newPos = Math.max(0, Math.min(0.95, chordRef.current.position + gs.dx / w));
          animatedLeft.setValue(newPos * w);
          onMoveRef.current(chordRef.current.id, newPos);
          if (Platform.OS !== 'web') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }
      },
    })
  ).current;

  const handleDelete = useCallback(() => {
    console.log('[DraggableChord] Delete pressed for chord:', chordRef.current.id);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onDeleteRef.current(chordRef.current.id);
  }, []);

  const handleOpacity = handlePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1],
  });

  return (
    <Animated.View
      style={[
        styles.chordBadgeAbsolute,
        {
          left: animatedLeft,
        },
      ]}
    >
      <View
        {...handlePanResponder.panHandlers}
        style={[
          styles.chordBadgeInner,
          dense && styles.chordBadgeDense,
          isSelected && styles.chordBadgeSelected,
        ]}
      >
        {isSelected && (
          <GripHorizontal size={dense ? 8 : 10} color="rgba(255,255,255,0.4)" style={{ marginRight: 1 }} />
        )}
        <Text style={[styles.chordBadgeText, dense && styles.chordBadgeTextDense]}>{chord.chord}</Text>
      </View>
      {isSelected && (
        <>
          <TouchableOpacity
            onPress={handleDelete}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[
              styles.chordDeleteBtnFloating,
              dense && styles.chordDeleteBtnFloatingDense,
            ]}
          >
            <X size={dense ? 8 : 10} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <Animated.View
            {...dragHandlePanResponder.panHandlers}
            style={[
              styles.dragHandleCircle,
              dense && styles.dragHandleCircleDense,
              {
                opacity: handleOpacity,
              },
            ]}
          >
            <View style={[styles.dragHandleInner, dense && styles.dragHandleInnerDense]} />
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
}

function detectScale(line: { text: string; chords: { charIndex: number }[] }): number {
  const maxCI = Math.max(0, ...line.chords.map((c) => c.charIndex));
  const textLen = line.text ? line.text.length : 7;
  if (maxCI > textLen + 10) {
    return POSITION_SCALE;
  }
  return textLen || POSITION_SCALE;
}

function songToEditorLines(song: Song): EditorLine[] {
  return song.lines.map((line, idx) => {
    const words = line.text ? line.text.split(/\s+/).filter(Boolean) : ['1', '2', '3', '4'];
    const scale = detectScale(line);

    const chords: EditorChord[] = line.chords.map((c) => ({
      id: c.id,
      chord: c.chord,
      position: scale > 0 ? Math.min(1, Math.max(0, c.charIndex / scale)) : 0,
      octave: c.octave,
    }));

    const measureStart = line.measureStart !== undefined ? line.measureStart : (idx === 0 || line.lineType === 'blank' ? true : true);
    return { id: line.id, text: line.text, words, chords, lineType: line.lineType, measureStart };
  });
}

export default function AddSongScreen() {
  const router = useRouter();
  const { editId, folderId: paramFolderId } = useLocalSearchParams<{ editId?: string; folderId?: string }>();
  const { addSong, updateSong, songs, folders, profile } = useSongs();
  const { t } = useLanguage();

  const editingSong = useMemo(() => {
    if (!editId) return null;
    return songs.find((s) => s.id === editId) ?? null;
  }, [editId, songs]);

  const [title, setTitle] = useState('');
  const [selectedInstrument, setSelectedInstrument] = useState<string | null>(null);
  const [defaultInstrumentApplied, setDefaultInstrumentApplied] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [lyricsMode, setLyricsMode] = useState<LyricsMode>('with');
  const [showInstrumentModal, setShowInstrumentModal] = useState(false);
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>(paramFolderId ? [paramFolderId] : []);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [isPublic, setIsPublic] = useState(editingSong?.isPublic ?? false);

  const [lyricsLines, setLyricsLines] = useState<EditorLine[]>([]);
  const [chordOnlyLines, setChordOnlyLines] = useState<EditorLine[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [chordPicker, setChordPicker] = useState<{ lineId: string } | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [selectedChordId, setSelectedChordId] = useState<string | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewLineWidth, setPreviewLineWidth] = useState<number>(0);
  const [reorderLineId, setReorderLineId] = useState<string | null>(null);

  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);
  const expandAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!editingSong && !defaultInstrumentApplied && profile.defaultInstrument) {
      setSelectedInstrument(profile.defaultInstrument);
      setDefaultInstrumentApplied(true);
      console.log('[AddSong] Applied default instrument from profile:', profile.defaultInstrument);
    }
  }, [editingSong, defaultInstrumentApplied, profile.defaultInstrument]);

  useEffect(() => {
    if (editingSong && !initialized) {
      setTitle(editingSong.title);
      setSelectedInstrument(editingSong.sourceInstrument);
      setSelectedKey(editingSong.sourceKey ?? null);
      setSelectedFolderIds(editingSong.folderIds ?? []);
      setIsPublic(editingSong.isPublic ?? false);
      const editorLines = songToEditorLines(editingSong);
      const hasLyrics = editingSong.lines.some((l) => l.text.trim().length > 0);
      if (hasLyrics) {
        setLyricsMode('with');
        setLyricsLines(editorLines);
      } else {
        setLyricsMode('without');
        setChordOnlyLines(editorLines);
      }
      setInitialized(true);
      console.log('[AddSong] Loaded song for editing:', editingSong.id, 'key:', editingSong.sourceKey);
    }
  }, [editingSong, initialized]);

  const selectedInstrumentObj = INSTRUMENTS.find((i) => i.key === selectedInstrument);

  const groupedInstruments = INSTRUMENTS.reduce<Record<string, typeof INSTRUMENTS>>(
    (acc, inst) => {
      if (!acc[inst.category]) acc[inst.category] = [];
      acc[inst.category].push(inst);
      return acc;
    },
    {}
  );

  const scaleNotes = useMemo(() => getScaleNotes(selectedKey), [selectedKey]);

  const setActiveLines = lyricsMode === 'with' ? setLyricsLines : setChordOnlyLines;

  const clearSelection = useCallback(() => {
    setSelectedChordId(null);
  }, []);

  const commitLine = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const words = trimmed.split(/\s+/);
    const line: EditorLine = {
      id: generateId(),
      text: trimmed,
      words,
      chords: [],
    };
    setLyricsLines((prev) => [...prev, line]);
    console.log('[AddSong] Committed line:', trimmed, 'words:', words.length);
  }, []);

  const handleInputSubmit = useCallback(() => {
    if (currentInput.trim()) {
      commitLine(currentInput);
      setCurrentInput('');
    }
  }, [currentInput, commitLine]);

  const handleInputChange = useCallback(
    (text: string) => {
      if (text.includes('\n')) {
        const parts = text.split('\n');
        for (let i = 0; i < parts.length - 1; i++) {
          if (parts[i].trim()) {
            commitLine(parts[i]);
          }
        }
        setCurrentInput(parts[parts.length - 1]);
      } else {
        setCurrentInput(text);
      }
    },
    [commitLine]
  );

  const addBar = useCallback(() => {
    const line: EditorLine = {
      id: generateId(),
      text: '',
      words: [...BAR_BEATS],
      chords: [],
      measureStart: true,
    };
    setChordOnlyLines((prev) => [...prev, line]);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    console.log('[AddSong] Added bar');
  }, []);

  const addLineInMeasure = useCallback((afterLineId: string) => {
    const line: EditorLine = {
      id: generateId(),
      text: '',
      words: [...BAR_BEATS],
      chords: [],
      measureStart: false,
    };
    setActiveLines((prev) => {
      const idx = prev.findIndex((l) => l.id === afterLineId);
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx + 1, 0, line);
      return next;
    });
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    console.log('[AddSong] Added line in same measure after:', afterLineId);
  }, [setActiveLines]);

  const handleAddChordTap = useCallback(
    (lineId: string) => {
      clearSelection();
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setChordPicker({ lineId });
      console.log('[AddSong] Open chord picker for line:', lineId);
    },
    [clearSelection]
  );

  const handleChordSelect = useCallback(
    (note: string) => {
      if (!chordPicker) return;
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      setActiveLines((prev) =>
        prev.map((line) => {
          if (line.id !== chordPicker.lineId) return line;
          if (line.chords.length >= MAX_CHORDS_PER_LINE) return line;

          const CHORD_SPACING = 0.08;
          let bestPos = 0;

          if (line.chords.length === 0) {
            bestPos = 0;
          } else {
            const lastChord = line.chords[line.chords.length - 1];
            bestPos = lastChord.position + CHORD_SPACING;
            if (bestPos > 0.95) {
              bestPos = 0.95;
            }
          }

          bestPos = Math.min(0.95, Math.max(0, bestPos));

          return {
            ...line,
            chords: [
              ...line.chords,
              { id: generateId(), chord: note, position: bestPos },
            ],
          };
        })
      );
      setChordPicker(null);
      console.log('[AddSong] Selected chord:', note);
    },
    [chordPicker, setActiveLines]
  );

  const handleChordMove = useCallback(
    (lineId: string, chordId: string, newPosition: number) => {
      setActiveLines((prev) =>
        prev.map((line) => {
          if (line.id !== lineId) return line;
          return {
            ...line,
            chords: line.chords.map((c) =>
              c.id === chordId ? { ...c, position: newPosition } : c
            ),
          };
        })
      );
    },
    [setActiveLines]
  );

  const handleChordDelete = useCallback((lineId: string, chordId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedChordId(null);
    setActiveLines((prev) =>
      prev.map((line) => {
        if (line.id !== lineId) return line;
        return {
          ...line,
          chords: line.chords.filter((c) => c.id !== chordId),
        };
      })
    );
    console.log('[AddSong] Deleted chord:', chordId);
  }, [setActiveLines]);

  const handleDeleteLine = useCallback((lineId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    clearSelection();
    setActiveLines((prev) => prev.filter((l) => l.id !== lineId));
  }, [setActiveLines, clearSelection]);

  const addBlankLine = useCallback(() => {
    const line: EditorLine = {
      id: generateId(),
      text: '',
      words: [],
      chords: [],
      lineType: 'blank',
    };
    setActiveLines((prev) => [...prev, line]);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    console.log('[AddSong] Added blank line');
  }, [setActiveLines]);

  const getMeasureLines = useCallback((lineId: string, lines: EditorLine[]): string[] => {
    const idx = lines.findIndex((l) => l.id === lineId);
    if (idx === -1) return [];
    const ids = [lines[idx].id];
    for (let i = idx + 1; i < lines.length; i++) {
      if (lines[i].measureStart === false) {
        ids.push(lines[i].id);
      } else {
        break;
      }
    }
    return ids;
  }, []);

  const moveMeasure = useCallback((lineId: string, direction: 'up' | 'down') => {
    setActiveLines((prev) => {
      const lineIds = getMeasureLines(lineId, prev);
      if (lineIds.length === 0) return prev;
      const firstIdx = prev.findIndex((l) => l.id === lineIds[0]);
      const lastIdx = firstIdx + lineIds.length - 1;

      if (direction === 'up') {
        let targetIdx = firstIdx - 1;
        if (targetIdx < 0) return prev;
        while (targetIdx > 0 && prev[targetIdx].measureStart === false) {
          targetIdx--;
        }
        const measureBlock = prev.slice(firstIdx, lastIdx + 1);
        const next = [...prev];
        next.splice(firstIdx, lineIds.length);
        next.splice(targetIdx, 0, ...measureBlock);
        return next;
      } else {
        if (lastIdx >= prev.length - 1) return prev;
        let targetEnd = lastIdx + 1;
        while (targetEnd + 1 < prev.length && prev[targetEnd + 1].measureStart === false) {
          targetEnd++;
        }
        const measureBlock = prev.slice(firstIdx, lastIdx + 1);
        const next = [...prev];
        next.splice(firstIdx, lineIds.length);
        const insertAt = targetEnd - lineIds.length + 1;
        next.splice(insertAt, 0, ...measureBlock);
        return next;
      }
    });
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    console.log('[AddSong] Moved measure', lineId, direction);
  }, [setActiveLines, getMeasureLines]);

  const handleMeasureLongPress = useCallback((lineId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    setReorderLineId(lineId);
    console.log('[AddSong] Long press on measure line:', lineId);
  }, []);

  const insertLineAt = useCallback((afterIndex: number, type: 'blank' | 'bar') => {
    const line: EditorLine = type === 'blank'
      ? { id: generateId(), text: '', words: [], chords: [], lineType: 'blank' }
      : { id: generateId(), text: '', words: [...BAR_BEATS], chords: [] };
    setActiveLines((prev) => {
      const next = [...prev];
      next.splice(afterIndex + 1, 0, line);
      return next;
    });
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    console.log('[AddSong] Inserted', type, 'line at index', afterIndex + 1);
  }, [setActiveLines]);

  const handleToggleOctave = useCallback((lineId: string, chordId: string) => {
    setActiveLines((prev) =>
      prev.map((line) => {
        if (line.id !== lineId) return line;
        return {
          ...line,
          chords: line.chords.map((c) => {
            if (c.id !== chordId) return c;
            const current = c.octave ?? 0;
            const next = current === 0 ? 1 : current === 1 ? -1 : 0;
            return { ...c, octave: next as -1 | 0 | 1 };
          }),
        };
      })
    );
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [setActiveLines]);

  const handleNoteTap = useCallback(
    (note: string) => {
      clearSelection();
      if (expandedNote === note) {
        Animated.timing(expandAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }).start(() => setExpandedNote(null));
      } else {
        setSelectedKey(note);
        if (expandedNote) {
          setExpandedNote(null);
        }
        if (Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
    },
    [expandedNote, expandAnim, clearSelection]
  );

  const handleNoteLongPress = useCallback(
    (note: string) => {
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      if (expandedNote === note) {
        Animated.timing(expandAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }).start(() => setExpandedNote(null));
      } else {
        setExpandedNote(note);
        expandAnim.setValue(0);
        Animated.spring(expandAnim, {
          toValue: 1,
          friction: 8,
          tension: 80,
          useNativeDriver: false,
        }).start();
      }
    },
    [expandedNote, expandAnim]
  );

  const handleExtendedSelect = useCallback(
    (note: string) => {
      setSelectedKey(note);
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      Animated.timing(expandAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start(() => setExpandedNote(null));
    },
    [expandAnim]
  );

  const applyScanResult = useCallback((result: ScanResult) => {
    if (result.title && !title.trim()) {
      setTitle(result.title);
    }

    const MAX_CHORDS_PER_SCAN_LINE = 8;

    const rawEditorLines: EditorLine[] = result.lines.map((line) => {
      const text = line.text || '';
      const words = text ? text.split(/\s+/).filter(Boolean) : ['1', '2', '3', '4'];

      let chords: EditorChord[];
      if (!result.hasLyrics || !text.trim()) {
        chords = line.chords.map((c, idx) => {
          const count = line.chords.length;
          const position = count <= 1 ? 0 : Math.min(0.92, (idx / count) * 0.92);
          return {
            id: generateId(),
            chord: c.chord,
            position,
          };
        });
      } else {
        const totalLen = Math.max(text.length, 1);
        chords = line.chords.map((c) => ({
          id: generateId(),
          chord: c.chord,
          position: Math.min(0.95, Math.max(0, c.charIndex / totalLen)),
        }));
      }

      return {
        id: generateId(),
        text,
        words,
        chords,
      };
    });

    const editorLines: EditorLine[] = [];
    for (const line of rawEditorLines) {
      if (line.chords.length <= MAX_CHORDS_PER_SCAN_LINE) {
        editorLines.push(line);
      } else {
        for (let i = 0; i < line.chords.length; i += MAX_CHORDS_PER_SCAN_LINE) {
          const chunk = line.chords.slice(i, i + MAX_CHORDS_PER_SCAN_LINE);
          const redistributed = chunk.map((c, idx) => ({
            ...c,
            id: generateId(),
            position: chunk.length <= 1 ? 0 : Math.min(0.92, (idx / chunk.length) * 0.92),
          }));
          editorLines.push({
            id: generateId(),
            text: i === 0 ? line.text : '',
            words: i === 0 ? line.words : ['1', '2', '3', '4'],
            chords: redistributed,
          });
        }
      }
    }

    if (result.hasLyrics) {
      setLyricsMode('with');
      setLyricsLines((prev) => [...prev, ...editorLines]);
    } else {
      setLyricsMode('without');
      setChordOnlyLines((prev) => [...prev, ...editorLines]);
    }

    console.log('[AddSong] Applied scan result:', editorLines.length, 'lines (from', result.lines.length, 'raw)');
  }, [title]);

  const handleScanFromCamera = useCallback(async () => {
    setShowScanModal(false);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(t.permissionNeeded, t.cameraPermissionRequired);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        base64: true,
        quality: 0.8,
        mediaTypes: ['images'],
      });
      if (result.canceled || !result.assets?.[0]?.base64) return;

      setIsScanning(true);
      const asset = result.assets[0];
      const mimeType = asset.mimeType ?? 'image/jpeg';
      const scanResult = await scanSheetMusic(asset.base64 ?? '', mimeType);
      applyScanResult(scanResult);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error('[AddSong] Scan camera error:', error);
      Alert.alert(t.scanFailed, t.scanFailedMessage);
    } finally {
      setIsScanning(false);
    }
  }, [applyScanResult, t.permissionNeeded, t.cameraPermissionRequired, t.scanFailed, t.scanFailedMessage]);

  const handleScanFromGallery = useCallback(async () => {
    setShowScanModal(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        base64: true,
        quality: 0.8,
        mediaTypes: ['images'],
      });
      if (result.canceled || !result.assets?.[0]?.base64) return;

      setIsScanning(true);
      const asset = result.assets[0];
      const mimeType = asset.mimeType ?? 'image/jpeg';
      const scanResult = await scanSheetMusic(asset.base64 ?? '', mimeType);
      applyScanResult(scanResult);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error('[AddSong] Scan gallery error:', error);
      Alert.alert(t.scanFailed, t.scanFailedMessage);
    } finally {
      setIsScanning(false);
    }
  }, [applyScanResult, t.scanFailed, t.scanFailedMessage]);

  const PREVIEW_CHAR_WIDTH = 8.4;
  const PREVIEW_MONO_FONT = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

  const previewLines = useMemo(() => {
    const sourceLines = lyricsMode === 'with' ? lyricsLines : chordOnlyLines;
    const effectiveWidth = previewLineWidth > 0 ? previewLineWidth : 300;

    return sourceLines.map((el) => {
      if (el.lineType === 'blank') {
        return { id: el.id, text: '', chords: [], lineType: 'blank' as const, measureStart: el.measureStart };
      }

      const rawChords = el.chords
        .map((c) => ({
          id: c.id,
          chord: c.chord,
          fraction: c.position,
          octave: c.octave,
        }))
        .sort((a, b) => a.fraction - b.fraction);

      const resolvedPositions: number[] = [];
      for (let i = 0; i < rawChords.length; i++) {
        let pos = rawChords[i].fraction * effectiveWidth;
        if (resolvedPositions.length > 0) {
          const prevIdx = resolvedPositions.length - 1;
          const prevEnd = resolvedPositions[prevIdx] + rawChords[prevIdx].chord.length * PREVIEW_CHAR_WIDTH + 6;
          if (pos < prevEnd) {
            pos = prevEnd;
          }
        }
        resolvedPositions.push(pos);
      }

      return {
        id: el.id,
        text: lyricsMode === 'with' ? el.text : '',
        chords: rawChords.map((c, i) => ({ ...c, resolvedLeft: resolvedPositions[i] })),
        lineType: el.lineType,
        measureStart: el.measureStart,
      };
    });
  }, [lyricsMode, lyricsLines, chordOnlyLines, previewLineWidth]);

  const handlePreviewLayout = useCallback((e: LayoutChangeEvent) => {
    setPreviewLineWidth(e.nativeEvent.layout.width - 32);
  }, []);

  const canSave = title.trim().length > 0 && selectedInstrument !== null;

  const handleSave = useCallback(() => {
    if (!canSave || !selectedInstrument) return;

    let lines: { id: string; text: string; chords: { id: string; chord: string; charIndex: number; octave?: -1 | 0 | 1 }[]; lineType?: 'normal' | 'blank'; measureStart?: boolean }[];

    const sourceLines = lyricsMode === 'with' ? lyricsLines : chordOnlyLines;

    if (sourceLines.length > 0) {
      lines = sourceLines.map((el) => {
        const chords = el.chords.map((c) => ({
          id: c.id,
          chord: c.chord,
          charIndex: Math.max(0, Math.round(c.position * POSITION_SCALE)),
          octave: c.octave,
        }));
        return { id: el.id, text: lyricsMode === 'with' ? el.text : '', chords, lineType: el.lineType, measureStart: el.measureStart };
      });
    } else {
      lines = [{ id: generateId(), text: '', chords: [] }];
    }

    if (editingSong) {
      updateSong(editingSong.id, {
        title: title.trim(),
        sourceInstrument: selectedInstrument,
        sourceKey: selectedKey ?? undefined,
        folderIds: selectedFolderIds,
        isPublic,
        lines,
      });
      console.log('[AddSong] Updated song:', editingSong.id);
    } else {
      const songId = addSong(title.trim(), '', selectedInstrument, lines, selectedFolderIds, selectedKey ?? undefined, isPublic);
      console.log('[AddSong] Created new song with key:', selectedKey, 'isPublic:', isPublic);
    }
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.back();
  }, [canSave, selectedInstrument, selectedKey, selectedFolderIds, isPublic, lyricsMode, lyricsLines, chordOnlyLines, title, addSong, updateSong, editingSong, router]);

  const instrumentSections = Object.entries(groupedInstruments);

  const lineWidths = useRef<Record<string, number>>({}).current;

  const handleLineLayout = useCallback((lineId: string, event: LayoutChangeEvent) => {
    lineWidths[lineId] = event.nativeEvent.layout.width;
  }, [lineWidths]);

  const selectedChordLineId = useMemo(() => {
    if (!selectedChordId) return null;
    const sourceLines = lyricsMode === 'with' ? lyricsLines : chordOnlyLines;
    for (const line of sourceLines) {
      if (line.chords.some((c) => c.id === selectedChordId)) return line.id;
    }
    return null;
  }, [selectedChordId, lyricsMode, lyricsLines, chordOnlyLines]);

  const selectedChordObj = useMemo(() => {
    if (!selectedChordId || !selectedChordLineId) return null;
    const sourceLines = lyricsMode === 'with' ? lyricsLines : chordOnlyLines;
    const line = sourceLines.find((l) => l.id === selectedChordLineId);
    return line?.chords.find((c) => c.id === selectedChordId) ?? null;
  }, [selectedChordId, selectedChordLineId, lyricsMode, lyricsLines, chordOnlyLines]);

  const renderInsertButton = useCallback((index: number) => {
    return (
      <TouchableOpacity
        key={`insert-${index}`}
        style={styles.insertLineBtn}
        onPress={() => insertLineAt(index, lyricsMode === 'with' ? 'blank' : 'bar')}
        activeOpacity={0.7}
        hitSlop={{ top: 4, bottom: 4, left: 12, right: 12 }}
      >
        <View style={styles.insertLineLine} />
        <View style={styles.insertLineIconWrap}>
          <Plus size={10} color={Colors.primary} />
        </View>
        <View style={styles.insertLineLine} />
      </TouchableOpacity>
    );
  }, [insertLineAt, lyricsMode]);

  const renderEditorLine = useCallback(
    (line: EditorLine, isChordOnly: boolean, measureNumber?: number, isFirstOfMeasure?: boolean) => {
      if (line.lineType === 'blank') {
        return (
          <View key={line.id} style={styles.blankLineBox}>
            <View style={styles.blankLineDash} />
            <Text style={styles.blankLineLabel}>{t.addBlankLine}</Text>
            <View style={styles.blankLineDash} />
            <TouchableOpacity
              style={styles.lineDeleteBtnSmall}
              onPress={() => handleDeleteLine(line.id)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <X size={10} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        );
      }

      const isDense = line.chords.length >= 5;
      const hasChords = line.chords.length > 0;
      const canAddMore = line.chords.length < MAX_CHORDS_PER_LINE;

      return (
        <View key={line.id} style={styles.editorLineBox}>
          <View style={styles.lineTopRow}>
            {measureNumber !== undefined && isFirstOfMeasure && (
              <Pressable
                onLongPress={() => handleMeasureLongPress(line.id)}
                delayLongPress={400}
                style={styles.measureBadge}
              >
                <Text style={styles.measureBadgeText}>{t.measure} {measureNumber}</Text>
              </Pressable>
            )}
            {line.measureStart === false && (
              <View style={styles.measureContinueBadge}>
                <Text style={styles.measureContinueText}>↳</Text>
              </View>
            )}
            <View style={{ flex: 1 }} />
            <TouchableOpacity
              style={styles.lineDeleteBtn}
              onPress={() => handleDeleteLine(line.id)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <X size={12} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={styles.lineContentRow}>
            <View
              style={styles.wordsArea}
              onLayout={(e) => handleLineLayout(line.id, e)}
            >
              {hasChords && (
                <View style={[styles.chordsOverlay, isDense && styles.chordsOverlayDense]}>
                  {line.chords.map((chord) => (
                    <DraggableChordBadge
                      key={chord.id}
                      chord={chord}
                      lineWidth={lineWidths[line.id] ?? 300}
                      onMove={(chordId, newPos) =>
                        handleChordMove(line.id, chordId, newPos)
                      }
                      onDelete={(chordId) => handleChordDelete(line.id, chordId)}
                      onSelect={setSelectedChordId}
                      isSelected={selectedChordId === chord.id}
                      dense={isDense}
                    />
                  ))}
                </View>
              )}
              <TouchableOpacity
                activeOpacity={1}
                onPress={clearSelection}
                style={[styles.wordsRow, isChordOnly && styles.wordsRowEven]}
              >
                {line.words.map((word, wIdx) => (
                  <View
                    key={`${line.id}-w-${wIdx}`}
                    style={[styles.wordColumn, isChordOnly && styles.beatColumn]}
                  >
                    <Text
                      style={[
                        styles.wordText,
                        isChordOnly && styles.beatMarkerText,
                        isDense && styles.wordTextDense,
                      ]}
                    >
                      {isChordOnly ? '·' : word}
                    </Text>
                  </View>
                ))}
              </TouchableOpacity>
            </View>
            {canAddMore && (
              <TouchableOpacity
                style={styles.lineAddChordBtn}
                onPress={() => handleAddChordTap(line.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Plus size={16} color={Colors.primary} />
              </TouchableOpacity>
            )}
          </View>
          {selectedChordId && selectedChordLineId === line.id && selectedChordObj && (
            <View style={styles.octaveBar}>
              <Text style={styles.octaveBarLabel}>
                {selectedChordObj.octave === 1 ? t.octaveUp : selectedChordObj.octave === -1 ? t.octaveDown : t.octaveNormal}
              </Text>
              <TouchableOpacity
                style={[
                  styles.octaveBtn,
                  (selectedChordObj.octave ?? 0) === 1 && styles.octaveBtnActive,
                ]}
                onPress={() => handleToggleOctave(line.id, selectedChordId)}
                activeOpacity={0.7}
              >
                {(selectedChordObj.octave ?? 0) === 1 ? (
                  <ChevronsUp size={16} color={Colors.white} />
                ) : (selectedChordObj.octave ?? 0) === -1 ? (
                  <ChevronsDown size={16} color={Colors.white} />
                ) : (
                  <Minus size={16} color={Colors.textMuted} />
                )}
                <Text style={[
                  styles.octaveBtnText,
                  (selectedChordObj.octave ?? 0) !== 0 && styles.octaveBtnTextActive,
                ]}>
                  {(selectedChordObj.octave ?? 0) === 1 ? '8va↑' : (selectedChordObj.octave ?? 0) === -1 ? '8vb↓' : '—'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {isChordOnly && (
            <TouchableOpacity
              style={styles.addLineInMeasureBtn}
              onPress={() => addLineInMeasure(line.id)}
              activeOpacity={0.7}
              hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
            >
              <ArrowDown size={12} color={Colors.accent} />
              <Text style={styles.addLineInMeasureText}>{t.addLineInMeasure}</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    },
    [handleAddChordTap, handleChordMove, handleChordDelete, handleDeleteLine, handleLineLayout, handleToggleOctave, addLineInMeasure, handleMeasureLongPress, lineWidths, selectedChordId, selectedChordLineId, selectedChordObj, clearSelection, t.addBlankLine, t.octaveUp, t.octaveDown, t.octaveNormal, t.measure, t.addLineInMeasure]
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen
        options={{
          title: editingSong ? t.editSong : t.newSong,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} disabled={!canSave} hitSlop={8}>
              <Text style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}>
                {editingSong ? t.update : t.save}
              </Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScrollBeginDrag={clearSelection}
        automaticallyAdjustKeyboardInsets
      >
        <Pressable onPress={clearSelection}>
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.visibility}</Text>
          <TouchableOpacity
            style={[styles.visibilityToggle, isPublic && styles.visibilityTogglePublic]}
            onPress={() => {
              setIsPublic((v) => !v);
              if (Platform.OS !== 'web') {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
            }}
            activeOpacity={0.7}
            testID="visibility-toggle"
          >
            {isPublic ? (
              <Unlock color={Colors.success} size={18} />
            ) : (
              <Lock color={Colors.textMuted} size={18} />
            )}
            <Text style={[styles.visibilityText, isPublic && styles.visibilityTextPublic]}>
              {isPublic ? t.visibleToEveryone : t.onlyForYou}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.songTitle}</Text>
          <View style={styles.inputContainer}>
            <Music2 color={Colors.textMuted} size={18} />
            <TextInput
              style={styles.textInput}
              placeholder={t.enterSongName}
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
              onFocus={clearSelection}
              autoFocus
              testID="song-title-input"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.folder}</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => { clearSelection(); setShowFolderModal(true); }}
            activeOpacity={0.7}
            testID="folder-dropdown"
          >
            <Text
              style={[
                styles.dropdownText,
                selectedFolderIds.length === 0 && styles.dropdownPlaceholder,
              ]}
            >
              {selectedFolderIds.length > 0
                ? folders.filter((f) => selectedFolderIds.includes(f.id)).map((f) => f.name).join(', ') || t.noFolder
                : t.noFolderOptional}
            </Text>
            <ChevronDown color={Colors.textMuted} size={20} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.instrument}</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => { clearSelection(); setShowInstrumentModal(true); }}
            activeOpacity={0.7}
            testID="instrument-dropdown"
          >
            <Text
              style={[
                styles.dropdownText,
                !selectedInstrumentObj && styles.dropdownPlaceholder,
              ]}
            >
              {selectedInstrumentObj ? selectedInstrumentObj.name : t.selectInstrument}
            </Text>
            <ChevronDown color={Colors.textMuted} size={20} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.key}</Text>
          <Text style={styles.sectionHint}>{t.tapToSelect}</Text>
          <View style={styles.keysContainer}>
            {BASE_NOTES.map((note) => {
              const isSelected = selectedKey === note;
              const isExpanded = expandedNote === note;
              const hasSelectedVariant =
                selectedKey !== null &&
                selectedKey !== note &&
                EXTENDED_NOTES[note].includes(selectedKey);

              return (
                <View key={note} style={styles.keyColumn}>
                  <TouchableOpacity
                    style={[
                      styles.keyButton,
                      isSelected && styles.keyButtonSelected,
                      hasSelectedVariant && styles.keyButtonVariantSelected,
                    ]}
                    onPress={() => handleNoteTap(note)}
                    onLongPress={() => handleNoteLongPress(note)}
                    delayLongPress={400}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.keyText,
                        isSelected && styles.keyTextSelected,
                        hasSelectedVariant && styles.keyTextVariantSelected,
                      ]}
                    >
                      {hasSelectedVariant ? selectedKey : note}
                    </Text>
                  </TouchableOpacity>

                  {isExpanded && (
                    <Animated.View
                      style={[
                        styles.extendedContainer,
                        {
                          opacity: expandAnim,
                          transform: [
                            {
                              translateY: expandAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-8, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      {EXTENDED_NOTES[note]
                        .filter((n) => n !== note)
                        .map((extNote) => (
                          <TouchableOpacity
                            key={extNote}
                            style={[
                              styles.extendedButton,
                              selectedKey === extNote && styles.extendedButtonSelected,
                            ]}
                            onPress={() => handleExtendedSelect(extNote)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.extendedText,
                                selectedKey === extNote && styles.extendedTextSelected,
                              ]}
                            >
                              {extNote}
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </Animated.View>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.scanRow}>
            <Text style={styles.sectionLabel}>{t.lyrics}</Text>
            <TouchableOpacity
              style={styles.scanButton}
              onPress={() => setShowScanModal(true)}
              disabled={isScanning}
              activeOpacity={0.7}
              testID="scan-button"
            >
              {isScanning ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <>
                  <ScanLine size={16} color={Colors.white} />
                  <Text style={styles.scanButtonText}>{t.scan}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleOption,
                lyricsMode === 'with' && styles.toggleOptionActive,
              ]}
              onPress={() => {
                setLyricsMode('with');
                clearSelection();
                if (Platform.OS !== 'web') {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              activeOpacity={0.7}
            >
              <FileText
                color={lyricsMode === 'with' ? Colors.primary : Colors.textMuted}
                size={18}
              />
              <Text
                style={[
                  styles.toggleText,
                  lyricsMode === 'with' && styles.toggleTextActive,
                ]}
              >
                {t.withLyrics}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleOption,
                lyricsMode === 'without' && styles.toggleOptionActive,
              ]}
              onPress={() => {
                setLyricsMode('without');
                clearSelection();
                if (Platform.OS !== 'web') {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              activeOpacity={0.7}
            >
              <Type
                color={lyricsMode === 'without' ? Colors.primary : Colors.textMuted}
                size={18}
              />
              <Text
                style={[
                  styles.toggleText,
                  lyricsMode === 'without' && styles.toggleTextActive,
                ]}
              >
                {t.withoutLyrics}
              </Text>
            </TouchableOpacity>
          </View>

          {lyricsMode === 'with' && (
            <View style={styles.editorContainer}>
              {lyricsLines.length > 0 && (
                <View style={styles.committedLines}>
                  {lyricsLines.map((line, idx) => (
                    <React.Fragment key={line.id}>
                      {renderEditorLine(line, false)}
                      {idx < lyricsLines.length - 1 && renderInsertButton(idx)}
                    </React.Fragment>
                  ))}
                </View>
              )}

              <View style={styles.editorActionsRow}>
                <TouchableOpacity
                  style={styles.addBlankLineBtn}
                  onPress={addBlankLine}
                  activeOpacity={0.7}
                >
                  <Minus size={14} color={Colors.accent} />
                  <Text style={styles.addBlankLineText}>{t.addBlankLine}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.lineInputRow}>
                <TextInput
                  ref={inputRef}
                  style={styles.lineInput}
                  placeholder={
                    lyricsLines.length === 0
                      ? t.typeLineAndEnter
                      : t.nextLine
                  }
                  placeholderTextColor={Colors.textMuted}
                  value={currentInput}
                  onChangeText={handleInputChange}
                  onSubmitEditing={handleInputSubmit}
                  onFocus={clearSelection}
                  blurOnSubmit={false}
                  returnKeyType="next"
                  testID="lyrics-line-input"
                />
              </View>

              {lyricsLines.length === 0 && (
                <View style={styles.editorHint}>
                  <Text style={styles.editorHintText}>
                    {t.typeLineHint}
                  </Text>
                </View>
              )}
            </View>
          )}

          {lyricsMode === 'without' && (
            <View style={styles.editorContainer}>
              {chordOnlyLines.length > 0 && (
                <View style={styles.committedLines}>
                  {(() => {
                    let measureNum = 0;
                    return chordOnlyLines.map((line, idx) => {
                      const isFirstOfMeasure = line.lineType !== 'blank' && line.measureStart !== false;
                      if (isFirstOfMeasure) {
                        measureNum++;
                      }
                      return (
                        <React.Fragment key={line.id}>
                          {renderEditorLine(line, true, line.lineType !== 'blank' ? measureNum : undefined, isFirstOfMeasure)}
                          {idx < chordOnlyLines.length - 1 && renderInsertButton(idx)}
                        </React.Fragment>
                      );
                    });
                  })()}
                </View>
              )}

              <View style={styles.editorActionsRow}>
                <TouchableOpacity
                  style={styles.addBarButton}
                  onPress={addBar}
                  activeOpacity={0.7}
                >
                  <Plus size={18} color={Colors.primary} />
                  <Text style={styles.addBarText}>{t.addBar}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.addBlankLineBtn}
                  onPress={addBlankLine}
                  activeOpacity={0.7}
                >
                  <Minus size={14} color={Colors.accent} />
                  <Text style={styles.addBlankLineText}>{t.addBlankLine}</Text>
                </TouchableOpacity>
              </View>

              {chordOnlyLines.length === 0 && (
                <View style={styles.editorHint}>
                  <Text style={styles.editorHintText}>
                    {t.addBarHint}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={{ height: 120 }} />
        </Pressable>
      </ScrollView>

      <View style={styles.previewButtonBar}>
        <TouchableOpacity
          style={styles.previewButton}
          onPress={() => {
            clearSelection();
            setShowPreview(true);
            if (Platform.OS !== 'web') {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          }}
          activeOpacity={0.7}
          testID="preview-button"
        >
          <Eye size={18} color={Colors.white} />
          <Text style={styles.previewButtonText}>{t.preview}</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={chordPicker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setChordPicker(null)}
      >
        <TouchableOpacity
          style={styles.chordPickerOverlay}
          activeOpacity={1}
          onPress={() => setChordPicker(null)}
        >
          <View style={styles.chordPickerCard}>
            <View style={styles.chordPickerHeader}>
              <Text style={styles.chordPickerTitle}>
                {selectedKey ? `${t.scaleOf} ${selectedKey}` : t.selectChord}
              </Text>
              <TouchableOpacity
                onPress={() => setChordPicker(null)}
                hitSlop={8}
              >
                <X size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.chordPickerGrid}>
              {scaleNotes.map((note) => (
                <TouchableOpacity
                  key={note}
                  style={styles.chordPickerNote}
                  onPress={() => handleChordSelect(note)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chordPickerNoteText}>{note}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {!selectedKey && (
              <Text style={styles.chordPickerHint}>
                {t.selectKeyHint}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showFolderModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowFolderModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.selectFolder}</Text>
            <TouchableOpacity
              onPress={() => setShowFolderModal(false)}
              hitSlop={8}
            >
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              style={[
                styles.folderOption,
                selectedFolderIds.length === 0 && styles.folderOptionSelected,
              ]}
              onPress={() => {
                setSelectedFolderIds([]);
                setShowFolderModal(false);
                if (Platform.OS !== 'web') {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.folderOptionText,
                  selectedFolderIds.length === 0 && styles.folderOptionTextSelected,
                ]}
              >
                {t.noFolder}
              </Text>
              {selectedFolderIds.length === 0 && <Check color={Colors.primary} size={20} />}
            </TouchableOpacity>
            {folders.map((folder) => {
              const isSelected = selectedFolderIds.includes(folder.id);
              return (
                <TouchableOpacity
                  key={folder.id}
                  style={[
                    styles.folderOption,
                    isSelected && styles.folderOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedFolderIds((prev) =>
                      isSelected ? prev.filter((fid) => fid !== folder.id) : [...prev, folder.id]
                    );
                    if (Platform.OS !== 'web') {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.folderOptionText,
                      isSelected && styles.folderOptionTextSelected,
                    ]}
                  >
                    {folder.name}
                  </Text>
                  {isSelected && <Check color={Colors.primary} size={20} />}
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={showScanModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowScanModal(false)}
      >
        <TouchableOpacity
          style={styles.scanModalOverlay}
          activeOpacity={1}
          onPress={() => setShowScanModal(false)}
        >
          <View style={styles.scanModalCard}>
            <Text style={styles.scanModalTitle}>{t.scanSheetMusic}</Text>
            <Text style={styles.scanModalSubtitle}>
              {t.scanDescription}
            </Text>
            <View style={styles.scanModalButtons}>
              <TouchableOpacity
                style={styles.scanModalOption}
                onPress={handleScanFromCamera}
                activeOpacity={0.7}
              >
                <View style={styles.scanModalIconWrap}>
                  <Camera size={24} color={Colors.primary} />
                </View>
                <Text style={styles.scanModalOptionText}>{t.takePhoto}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.scanModalOption}
                onPress={handleScanFromGallery}
                activeOpacity={0.7}
              >
                <View style={styles.scanModalIconWrap}>
                  <ImageIcon size={24} color={Colors.primary} />
                </View>
                <Text style={styles.scanModalOptionText}>{t.chooseFromGallery}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showPreview}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPreview(false)}
      >
        <View style={styles.previewModalContainer}>
          <View style={styles.previewModalHeader}>
            <Text style={styles.previewModalTitle}>{title || t.preview}</Text>
            <TouchableOpacity
              onPress={() => setShowPreview(false)}
              hitSlop={8}
            >
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          </View>

          {selectedInstrumentObj && (
            <View style={styles.previewInstrumentBar}>
              <Text style={styles.previewInstrumentLabel}>{selectedInstrumentObj.name}</Text>
              {selectedKey && (
                <View style={styles.previewKeyBadge}>
                  <Text style={styles.previewKeyBadgeText}>{selectedKey}</Text>
                </View>
              )}
            </View>
          )}

          <ScrollView
            style={styles.previewScrollView}
            contentContainerStyle={styles.previewScrollContent}
            showsVerticalScrollIndicator={false}
            onLayout={handlePreviewLayout}
          >
            {(() => {
              let measureNum = 0;
              return previewLines.map((line) => {
                if (line.lineType === 'blank') {
                  return <View key={line.id} style={styles.previewBlankSpacer} />;
                }
                const isMeasureStart = line.measureStart !== false;
                if (isMeasureStart) {
                  measureNum++;
                }
                return (
                  <View key={line.id}>
                    {isMeasureStart && (
                      <View style={styles.previewMeasureSeparator}>
                        <Text style={styles.previewMeasureNumber}>{measureNum}</Text>
                        <View style={styles.previewMeasureLine} />
                      </View>
                    )}
                    <View style={styles.previewLineBlock}>
                      {line.chords.length > 0 && (
                        <View style={styles.previewChordLine}>
                          {line.chords.map((chord) => {
                            const octave = (chord as { octave?: number }).octave ?? 0;
                            return (
                              <View
                                key={chord.id}
                                style={[
                                  styles.previewChordWithOctave,
                                  { left: chord.resolvedLeft },
                                ]}
                              >
                                <Text style={[styles.previewChordText, { fontFamily: PREVIEW_MONO_FONT }]}>
                                  {chord.chord}
                                </Text>
                                {octave !== 0 && (
                                  <Text style={[styles.previewOctaveIndicator, { fontFamily: PREVIEW_MONO_FONT }]}>
                                    {octave === 1 ? '↑' : '↓'}
                                  </Text>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                      {line.text ? (
                        <View style={styles.previewLyricLineContainer}>
                          <Text style={[styles.previewLyricText, { fontFamily: PREVIEW_MONO_FONT }]}>{line.text}</Text>
                          <View style={styles.previewLyricUnderline} />
                        </View>
                      ) : line.chords.length > 0 ? (
                        <View style={styles.previewEmptySpacing} />
                      ) : null}
                    </View>
                  </View>
                );
              });
            })()}

            {previewLines.length === 0 && (
              <View style={styles.previewNoContent}>
                <Text style={styles.previewNoContentText}>{t.noContent}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.previewBottomBar}>
            <TouchableOpacity
              style={styles.previewEditButton}
              onPress={() => setShowPreview(false)}
              activeOpacity={0.7}
              testID="preview-edit-button"
            >
              <Pencil size={18} color={Colors.white} />
              <Text style={styles.previewEditButtonText}>{t.editBack}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {isScanning && (
        <View style={styles.scanningOverlay}>
          <View style={styles.scanningCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.scanningText}>{t.scanSheetMusic}...</Text>
            <Text style={styles.scanningSubtext}></Text>
          </View>
        </View>
      )}

      <Modal
        visible={showInstrumentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowInstrumentModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.instrument}</Text>
            <TouchableOpacity
              onPress={() => setShowInstrumentModal(false)}
              hitSlop={8}
            >
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            {instrumentSections.map(([category, instruments]) => (
              <View key={category} style={styles.instrumentCategory}>
                <Text style={styles.categoryLabel}>{category}</Text>
                {instruments.map((inst) => (
                  <TouchableOpacity
                    key={inst.key}
                    style={[
                      styles.instrumentOption,
                      selectedInstrument === inst.key && styles.instrumentOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedInstrument(inst.key);
                      setShowInstrumentModal(false);
                      if (Platform.OS !== 'web') {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.instrumentOptionText,
                        selectedInstrument === inst.key &&
                          styles.instrumentOptionTextSelected,
                      ]}
                    >
                      {inst.name}
                    </Text>
                    {selectedInstrument === inst.key && (
                      <Check color={Colors.primary} size={20} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={reorderLineId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setReorderLineId(null)}
      >
        <TouchableOpacity
          style={styles.reorderOverlay}
          activeOpacity={1}
          onPress={() => setReorderLineId(null)}
        >
          <View style={styles.reorderCard}>
            <Text style={styles.reorderTitle}>{t.measure}</Text>
            <View style={styles.reorderButtons}>
              <TouchableOpacity
                style={styles.reorderBtn}
                onPress={() => {
                  if (reorderLineId) {
                    moveMeasure(reorderLineId, 'up');
                  }
                }}
                activeOpacity={0.7}
              >
                <ArrowUp size={18} color={Colors.primary} />
                <Text style={styles.reorderBtnText}>{t.moveMeasureUp}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.reorderBtn}
                onPress={() => {
                  if (reorderLineId) {
                    moveMeasure(reorderLineId, 'down');
                  }
                }}
                activeOpacity={0.7}
              >
                <ArrowDown size={18} color={Colors.primary} />
                <Text style={styles.reorderBtnText}>{t.moveMeasureDown}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.reorderCloseBtn}
              onPress={() => setReorderLineId(null)}
              activeOpacity={0.7}
            >
              <Text style={styles.reorderCloseBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  saveButton: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600' as const,
  },
  saveButtonDisabled: {
    opacity: 0.35,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  sectionHint: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
    marginTop: -4,
  },
  inputContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: Colors.text,
  },
  dropdown: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dropdownText: {
    fontSize: 16,
    color: Colors.text,
  },
  dropdownPlaceholder: {
    color: Colors.textMuted,
  },
  keysContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  keyColumn: {
    flex: 1,
    alignItems: 'center' as const,
  },
  keyButton: {
    width: '100%' as const,
    aspectRatio: 1,
    maxHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  keyButtonSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  keyButtonVariantSelected: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  keyText: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  keyTextSelected: {
    color: Colors.white,
  },
  keyTextVariantSelected: {
    color: Colors.primary,
  },
  extendedContainer: {
    marginTop: 6,
    gap: 4,
    width: '100%' as const,
  },
  extendedButton: {
    width: '100%' as const,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  extendedButtonSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  extendedText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  extendedTextSelected: {
    color: Colors.white,
  },
  toggleRow: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  toggleOption: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  toggleOptionActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  toggleTextActive: {
    color: Colors.primary,
  },
  editorContainer: {
    marginTop: 14,
  },
  committedLines: {
    gap: 10,
    marginBottom: 12,
  },
  editorLineBox: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    paddingTop: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lineTopRow: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    marginBottom: 2,
  },
  lineDeleteBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  lineContentRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  wordsArea: {
    flex: 1,
  },
  chordsOverlay: {
    height: 28,
    width: '100%' as const,
    position: 'relative' as const,
    marginBottom: 4,
    overflow: 'visible' as const,
  },
  chordsOverlayDense: {
    height: 22,
  },
  wordsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
    alignItems: 'flex-end' as const,
    minHeight: 24,
  },
  wordsRowEven: {
    justifyContent: 'space-evenly' as const,
    gap: 0,
  },
  wordColumn: {
    alignItems: 'center' as const,
    marginBottom: 4,
  },
  beatColumn: {
    flex: 1,
    alignItems: 'center' as const,
  },
  lineAddChordBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1.5,
    borderColor: 'rgba(224, 145, 69, 0.3)',
    marginLeft: 8,
  },
  chordBadgeAbsolute: {
    position: 'absolute' as const,
    top: 0,
    zIndex: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  chordBadgeInner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 3,
  },
  chordBadgeDense: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 2,
    borderRadius: 6,
  },
  chordBadgeSelected: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  chordBadgeText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  chordBadgeTextDense: {
    fontSize: 10,
  },
  chordDeleteBtn: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  chordDeleteBtnDense: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  chordDeleteBtnFloating: {
    position: 'absolute' as const,
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(220,50,50,0.85)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    zIndex: 20,
  },
  chordDeleteBtnFloatingDense: {
    width: 14,
    height: 14,
    borderRadius: 7,
    top: -5,
    right: -5,
  },
  dragHandleCircle: {
    position: 'absolute' as const,
    bottom: -22,
    left: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    zIndex: 25,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  dragHandleCircleDense: {
    width: 22,
    height: 22,
    borderRadius: 11,
    bottom: -18,
    left: 2,
  },
  dragHandleInner: {
    width: 10,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  dragHandleInnerDense: {
    width: 8,
    height: 2,
    borderRadius: 1,
  },
  wordText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 20,
  },
  wordTextDense: {
    fontSize: 11,
    lineHeight: 15,
  },
  beatMarkerText: {
    fontSize: 14,
    color: Colors.textMuted,
    lineHeight: 20,
  },
  lineInputRow: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden' as const,
  },
  lineInput: {
    padding: 16,
    fontSize: 15,
    color: Colors.text,
    minHeight: 50,
  },
  addBarButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed' as const,
  },
  addBarText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  editorHint: {
    marginTop: 10,
    paddingHorizontal: 4,
  },
  editorHintText: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 19,
    textAlign: 'center' as const,
  },
  chordPickerOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 30,
  },
  chordPickerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    width: '100%' as const,
    maxWidth: 340,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  chordPickerHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 16,
  },
  chordPickerTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  chordPickerGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    justifyContent: 'center' as const,
  },
  chordPickerNote: {
    minWidth: 52,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  chordPickerNoteText: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  chordPickerHint: {
    marginTop: 12,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center' as const,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  modalScroll: {
    flex: 1,
  },
  instrumentCategory: {
    paddingTop: 20,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 6,
  },
  instrumentOption: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  instrumentOptionSelected: {
    backgroundColor: Colors.primaryMuted,
  },
  instrumentOptionText: {
    fontSize: 16,
    color: Colors.text,
  },
  instrumentOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  folderOption: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  folderOptionSelected: {
    backgroundColor: Colors.primaryMuted,
  },
  folderOptionText: {
    fontSize: 16,
    color: Colors.text,
  },
  folderOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  scanRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  scanButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 10,
  },
  scanButtonText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.white,
  },
  scanModalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 30,
  },
  scanModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    width: '100%' as const,
    maxWidth: 320,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  scanModalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  scanModalSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center' as const,
    lineHeight: 18,
    marginBottom: 24,
  },
  scanModalButtons: {
    flexDirection: 'row' as const,
    gap: 20,
  },
  scanModalOption: {
    alignItems: 'center' as const,
    gap: 10,
  },
  scanModalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1.5,
    borderColor: 'rgba(224, 145, 69, 0.3)',
  },
  scanModalOptionText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    zIndex: 100,
  },
  scanningCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center' as const,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  scanningText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  scanningSubtext: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  visibilityToggle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  visibilityTogglePublic: {
    borderColor: Colors.success,
    backgroundColor: Colors.successMuted,
  },
  visibilityText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  visibilityTextPublic: {
    color: Colors.success,
  },
  previewButtonBar: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  previewButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.accent,
  },
  previewButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  previewModalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  previewModalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  previewModalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
    flex: 1,
    marginRight: 12,
  },
  previewInstrumentBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  previewInstrumentLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  previewKeyBadge: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  previewKeyBadgeText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  previewScrollView: {
    flex: 1,
  },
  previewScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  previewLineBlock: {
    marginBottom: 4,
  },
  previewChordLine: {
    height: 24,
    position: 'relative' as const,
  },
  previewChordWithOctave: {
    position: 'absolute' as const,
    top: 0,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  previewChordText: {
    fontSize: 14,
    color: Colors.chord,
    fontWeight: '700' as const,
  },
  previewOctaveIndicator: {
    fontSize: 10,
    color: Colors.accent,
    fontWeight: '700' as const,
    marginLeft: 1,
  },
  previewLyricLineContainer: {
    position: 'relative' as const,
  },
  previewLyricText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
  },
  previewLyricUnderline: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: 2,
    marginBottom: 2,
  },
  previewBlankSpacer: {
    height: 20,
  },
  previewEmptySpacing: {
    height: 8,
  },
  previewNoContent: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingTop: 60,
  },
  previewNoContentText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
  previewBottomBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  previewEditButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  previewEditButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  blankLineBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed' as const,
    gap: 8,
  },
  blankLineDash: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  blankLineLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  lineDeleteBtnSmall: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginLeft: 4,
  },
  insertLineBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 4,
    marginVertical: 2,
  },
  insertLineLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  insertLineIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginHorizontal: 6,
  },
  editorActionsRow: {
    flexDirection: 'row' as const,
    gap: 8,
    marginBottom: 8,
  },
  addBlankLineBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed' as const,
  },
  addBlankLineText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
  octaveBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  octaveBarLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500' as const,
    flex: 1,
  },
  octaveBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  octaveBtnActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  octaveBtnText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  octaveBtnTextActive: {
    color: Colors.white,
  },
  measureBadge: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  measureBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  measureContinueBadge: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  measureContinueText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  addLineInMeasureBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
    marginTop: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  addLineInMeasureText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
  previewMeasureSeparator: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 8,
    marginBottom: 4,
    gap: 8,
  },
  previewMeasureNumber: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.textMuted,
    minWidth: 20,
  },
  previewMeasureLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  reorderOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 30,
  },
  reorderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    width: '100%' as const,
    maxWidth: 280,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  reorderTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 16,
  },
  reorderButtons: {
    width: '100%' as const,
    gap: 8,
    marginBottom: 16,
  },
  reorderBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reorderBtnText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  reorderCloseBtn: {
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  reorderCloseBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
});
