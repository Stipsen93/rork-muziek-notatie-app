import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { ChevronDown, Check, X, Trash2, Pencil, Circle, ChevronsUp, ChevronsDown, ChevronUp } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { INSTRUMENTS } from '@/constants/instruments';
import { getInstrument } from '@/constants/instruments';
import { useSongs } from '@/hooks/useSongsContext';
import { useAuth } from '@/hooks/useAuthContext';
import { useLanguage } from '@/hooks/useLanguageContext';
import { transposeChord } from '@/utils/transposition';

const CHAR_WIDTH = 8.4;
const MONO_FONT_SIZE = 14;
const POSITION_SCALE = 10000;
const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export default function SongViewerScreen() {
  const { id, fromBubblemap, folderId } = useLocalSearchParams<{ id: string; fromBubblemap?: string; folderId?: string }>();
  const router = useRouter();
  const { songs, folders, deleteSong, profile } = useSongs();
  const { t } = useLanguage();

  const isFromBubblemap = fromBubblemap === 'true' && !!folderId;
  const currentFolder = useMemo(() => {
    if (!isFromBubblemap || !folderId) return null;
    return folders.find((f) => f.id === folderId) ?? null;
  }, [isFromBubblemap, folderId, folders]);

  const song = useMemo(() => songs.find((s) => s.id === id), [songs, id]);

  const [viewInstrument, setViewInstrument] = useState<string>(
    profile.defaultInstrument || song?.sourceInstrument || 'alto_sax'
  );
  const [showInstrumentModal, setShowInstrumentModal] = useState(false);

  const viewInstrumentObj = getInstrument(viewInstrument);

  const groupedInstruments = useMemo(
    () =>
      INSTRUMENTS.reduce<Record<string, typeof INSTRUMENTS>>((acc, inst) => {
        if (!acc[inst.category]) acc[inst.category] = [];
        acc[inst.category].push(inst);
        return acc;
      }, {}),
    []
  );

  const [lineWidth, setLineWidth] = useState<number>(0);
  const [viewportH, setViewportH] = useState<number>(0);
  const [naturalH, setNaturalH] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const pageScrollRef = useRef<ScrollView>(null);

  const handleViewportLayout = useCallback((e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    setLineWidth(e.nativeEvent.layout.width - 32);
    setViewportH(e.nativeEvent.layout.height);
  }, []);

  const handleNaturalLayout = useCallback((e: { nativeEvent: { layout: { height: number } } }) => {
    setNaturalH(e.nativeEvent.layout.height);
  }, []);

  const MIN_SCALE = 0.6;
  const TOP_PAD = 16;
  const BOTTOM_PAD = 24;
  const usableH = Math.max(0, viewportH - TOP_PAD - BOTTOM_PAD);

  const { fitScale, totalPages } = useMemo(() => {
    if (!usableH || !naturalH) return { fitScale: 1, totalPages: 1 };
    if (naturalH <= usableH) return { fitScale: 1, totalPages: 1 };
    const fit = usableH / naturalH;
    if (fit >= MIN_SCALE) return { fitScale: fit, totalPages: 1 };
    const scaled = naturalH * MIN_SCALE;
    return { fitScale: MIN_SCALE, totalPages: Math.max(1, Math.ceil(scaled / usableH)) };
  }, [usableH, naturalH]);

  const handlePageScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!viewportH) return;
    const p = Math.round(e.nativeEvent.contentOffset.y / viewportH);
    setCurrentPage(p);
  }, [viewportH]);

  const goToPage = useCallback((p: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, p));
    pageScrollRef.current?.scrollTo({ y: clamped * viewportH, animated: true });
    setCurrentPage(clamped);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [totalPages, viewportH]);

  const transposedLines = useMemo(() => {
    if (!song) return [];
    const effectiveWidth = lineWidth > 0 ? lineWidth : 300;
    return song.lines.map((line, idx) => {
      const maxCI = Math.max(0, ...line.chords.map((c) => c.charIndex));
      const textLen = line.text ? line.text.length : 7;
      const scale = maxCI > textLen + 10 ? POSITION_SCALE : (textLen || POSITION_SCALE);

      const rawChords = line.chords
        .map((c) => {
          const fraction = scale > 0 ? Math.min(1, Math.max(0, c.charIndex / scale)) : 0;
          return {
            ...c,
            chord: transposeChord(c.chord, song.sourceInstrument, viewInstrument),
            fraction,
          };
        })
        .sort((a, b) => a.fraction - b.fraction);

      const resolvedPositions: number[] = [];
      for (let i = 0; i < rawChords.length; i++) {
        let pos = rawChords[i].fraction * effectiveWidth;

        if (resolvedPositions.length > 0) {
          const prevIdx = resolvedPositions.length - 1;
          const prevEnd = resolvedPositions[prevIdx] + rawChords[prevIdx].chord.length * CHAR_WIDTH + 6;
          if (pos < prevEnd) {
            pos = prevEnd;
          }
        }

        resolvedPositions.push(pos);
      }

      const measureStart = line.measureStart !== undefined ? line.measureStart : true;

      return {
        ...line,
        measureStart,
        chords: rawChords.map((c, i) => ({ ...c, resolvedLeft: resolvedPositions[i] })),
      };
    });
  }, [song, viewInstrument, lineWidth]);

  const handleDelete = useCallback(() => {
    if (!song) return;

    const doDelete = () => {
      deleteSong(song.id);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    };

    if (Platform.OS === 'web') {
      if (confirm(t.deleteSongMessage.replace('{title}', song.title))) {
        doDelete();
      }
    } else {
      Alert.alert(
        t.deleteSongTitle,
        t.deleteSongMessage.replace('{title}', song.title),
        [
          { text: t.cancel, style: 'cancel' },
          { text: t.delete, style: 'destructive', onPress: doDelete },
        ]
      );
    }
  }, [song, deleteSong, router, t.delete, t.cancel, t.deleteSongTitle, t.deleteSongMessage]);

  const handleEdit = useCallback(() => {
    if (!song) return;
    router.push(`/add-song?editId=${song.id}`);
  }, [song, router]);

  const handleInstrumentSelect = useCallback((key: string) => {
    setViewInstrument(key);
    setShowInstrumentModal(false);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    console.log('[SongViewer] Instrument changed to:', key);
  }, []);

  const renderLines = (lines: typeof transposedLines) => {
    let measureNum = 0;
    return (
      <View style={styles.linesContainer}>
        {lines.map((line) => {
          if (line.lineType === 'blank') {
            return <View key={line.id} style={styles.blankLineSpacer} />;
          }
          const isMeasureStart = line.measureStart !== false;
          if (isMeasureStart) {
            measureNum++;
          }
          return (
            <View key={line.id}>
              {isMeasureStart && (
                <View style={styles.measureSeparator}>
                  <Text style={styles.measureNumber}>{measureNum}</Text>
                  <View style={styles.measureLine} />
                </View>
              )}
              <View style={styles.lineBlock}>
                {line.chords.length > 0 && (
                  <View style={styles.chordLine}>
                    {line.chords.map((chord) => {
                      const octave = (chord as { octave?: number }).octave ?? 0;
                      return (
                        <View
                          key={chord.id}
                          style={[
                            styles.chordWithOctave,
                            { left: (chord as { resolvedLeft?: number }).resolvedLeft ?? chord.charIndex * CHAR_WIDTH },
                          ]}
                        >
                          <Text style={styles.chordText}>{chord.chord}</Text>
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
                {line.text ? (
                  <View style={styles.lyricLineContainer}>
                    <Text style={styles.lyricText}>{line.text}</Text>
                    <View style={styles.lyricUnderline} />
                  </View>
                ) : line.chords.length > 0 ? (
                  <View style={styles.emptyLineSpacing} />
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  if (!song) {
    return (
      <View style={styles.emptyContainer}>
        <Stack.Screen options={{ title: t.song }} />
        <Text style={styles.emptyText}>{t.songNotFound}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>{t.goBack}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const sourceInst = getInstrument(song.sourceInstrument);
  const isTransposed = viewInstrument !== song.sourceInstrument;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: song.title,
          headerBackTitle: 'Back',
        }}
      />

      <View style={styles.instrumentBar}>
        <Text style={styles.instrumentLabel}>{t.viewingAs}</Text>
        <TouchableOpacity
          style={styles.instrumentDropdown}
          onPress={() => setShowInstrumentModal(true)}
          activeOpacity={0.7}
          testID="instrument-selector"
        >
          <Text style={styles.instrumentDropdownText}>{viewInstrumentObj.name}</Text>
          <ChevronDown color={Colors.primary} size={18} />
        </TouchableOpacity>
      </View>

      {isTransposed && (
        <View style={styles.transposeNotice}>
          <Text style={styles.transposeText}>
            {t.transposedFrom} {sourceInst.shortName} {t.to} {viewInstrumentObj.shortName}
          </Text>
        </View>
      )}

      <View style={styles.scrollView} onLayout={handleViewportLayout}>
        {totalPages > 1 ? (
          <ScrollView
            ref={pageScrollRef}
            style={StyleSheet.absoluteFill}
            pagingEnabled
            snapToInterval={viewportH}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            onScroll={handlePageScroll}
            scrollEventThrottle={16}
          >
            <View style={{ height: naturalH * fitScale + BOTTOM_PAD }}>
              <View
                onLayout={handleNaturalLayout}
                style={[styles.scaledContent, { transform: [{ scale: fitScale }], width: `${100 / fitScale}%` }]}
              >
                {renderLines(transposedLines)}
              </View>
            </View>
          </ScrollView>
        ) : (
          <View style={StyleSheet.absoluteFill}>
            <View
              onLayout={handleNaturalLayout}
              style={[styles.scaledContent, { transform: [{ scale: fitScale }], width: `${100 / fitScale}%` }]}
            >
              {renderLines(transposedLines)}
            </View>
          </View>
        )}

        {transposedLines.length === 0 && (
          <View style={styles.noContent}>
            <Text style={styles.noContentText}>{t.noContent}</Text>
          </View>
        )}

        {totalPages > 1 && (
          <View pointerEvents="box-none" style={styles.pagerOverlay}>
            {currentPage > 0 && (
              <TouchableOpacity
                style={[styles.pagerBtn, styles.pagerBtnTop]}
                onPress={() => goToPage(currentPage - 1)}
                activeOpacity={0.8}
                testID="page-up-btn"
              >
                <ChevronUp color={Colors.white} size={22} />
              </TouchableOpacity>
            )}
            <View style={styles.pageIndicator} pointerEvents="none">
              <Text style={styles.pageIndicatorText}>{currentPage + 1}/{totalPages}</Text>
            </View>
            {currentPage < totalPages - 1 && (
              <TouchableOpacity
                style={[styles.pagerBtn, styles.pagerBtnBottom]}
                onPress={() => goToPage(currentPage + 1)}
                activeOpacity={0.8}
                testID="page-down-btn"
              >
                <ChevronDown color={Colors.white} size={22} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <View style={styles.bottomBar}>
        {isFromBubblemap ? (
          <>
            <TouchableOpacity
              style={styles.bubblemapButton}
              onPress={() => {
                router.back();
                setTimeout(() => {
                  router.replace('/(tabs)/(songs)?tab=bubblemap');
                }, 100);
              }}
              activeOpacity={0.7}
              testID="bubblemap-home-btn"
            >
              <View style={styles.bubblemapIconGroup}>
                <Circle color={Colors.primary} size={12} fill={Colors.primary + '40'} />
                <Circle color={Colors.accent} size={10} fill={Colors.accent + '40'} style={{ marginLeft: -4, marginTop: -2 }} />
                <Circle color="#3DD68C" size={11} fill={'#3DD68C40'} style={{ marginLeft: -3, marginTop: 2 }} />
              </View>
              <Text style={styles.bubblemapButtonText}>Bubblemap</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.folderNavButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
              testID="folder-nav-btn"
            >
              <Text style={styles.folderNavButtonText} numberOfLines={1}>
                {currentFolder?.name ?? 'Folder'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              activeOpacity={0.7}
              testID="delete-song-btn"
            >
              <Trash2 color={Colors.error} size={18} />
              <Text style={styles.deleteButtonText}>{t.delete}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editButton}
              onPress={handleEdit}
              activeOpacity={0.7}
              testID="edit-song-btn"
            >
              <Pencil color={Colors.white} size={18} />
              <Text style={styles.editButtonText}>{t.edit}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <Modal
        visible={showInstrumentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowInstrumentModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.viewAsInstrument}</Text>
            <TouchableOpacity
              onPress={() => setShowInstrumentModal(false)}
              hitSlop={8}
            >
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            {Object.entries(groupedInstruments).map(([category, instruments]) => (
              <View key={category} style={styles.instrumentCategory}>
                <Text style={styles.categoryLabel}>{category}</Text>
                {instruments.map((inst) => {
                  const isSelected = viewInstrument === inst.key;
                  const isSource = song.sourceInstrument === inst.key;
                  return (
                    <TouchableOpacity
                      key={inst.key}
                      style={[
                        styles.instrumentOption,
                        isSelected && styles.instrumentOptionSelected,
                      ]}
                      onPress={() => handleInstrumentSelect(inst.key)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.instrumentOptionContent}>
                        <Text
                          style={[
                            styles.instrumentOptionText,
                            isSelected && styles.instrumentOptionTextSelected,
                          ]}
                        >
                          {inst.name}
                        </Text>
                        {isSource && (
                          <View style={styles.originalBadge}>
                            <Text style={styles.originalBadgeText}>{t.original}</Text>
                          </View>
                        )}
                      </View>
                      {isSelected && <Check color={Colors.primary} size={20} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 17,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backButtonText: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  instrumentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  instrumentLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  instrumentDropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  instrumentDropdownText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '600' as const,
  },
  transposeNotice: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 145, 69, 0.15)',
  },
  transposeText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500' as const,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
    position: 'relative',
  },
  scaledContent: {
    position: 'absolute',
    top: 16,
    left: 0,
    transformOrigin: 'top left' as 'top left',
  },
  linesContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  pagerOverlay: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  pagerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  pagerBtnTop: {},
  pagerBtnBottom: {},
  pageIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  pageIndicatorText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  lineBlock: {
    marginBottom: 4,
  },
  chordLine: {
    height: 24,
    position: 'relative',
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
    lineHeight: 22,
  },
  lyricUnderline: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: 2,
    marginBottom: 2,
  },
  blankLineSpacer: {
    height: 20,
  },
  emptyLineSpacing: {
    height: 8,
  },
  measureSeparator: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 8,
    marginBottom: 4,
    gap: 8,
  },
  measureNumber: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.textMuted,
    minWidth: 20,
  },
  measureLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  noContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  noContentText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
  bottomBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: Platform.OS === 'ios' ? 32 : 18,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.errorMuted,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 92, 92, 0.2)',
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.error,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  bubblemapButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  bubblemapIconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 28,
    height: 18,
  },
  bubblemapButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  folderNavButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  folderNavButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  instrumentOptionSelected: {
    backgroundColor: Colors.primaryMuted,
  },
  instrumentOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  instrumentOptionText: {
    fontSize: 16,
    color: Colors.text,
  },
  instrumentOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  originalBadge: {
    backgroundColor: Colors.accentMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  originalBadgeText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
});
