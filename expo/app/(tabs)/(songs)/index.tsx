import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Dimensions,
  Platform,
  Easing,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Plus, Search, MusicIcon, FolderOpen, Music, ArrowLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useSongs, useFilteredSongs } from '@/hooks/useSongsContext';
import { useLanguage } from '@/hooks/useLanguageContext';
import { SongCard } from '@/components/SongCard';
import { Song, Folder } from '@/types/music';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type TabMode = 'songs' | 'bubblemap';

interface BubbleItem {
  id: string;
  label: string;
  size: number;
  x: number;
  y: number;
  color: string;
}

function generateBubbleLayout(items: { id: string; label: string }[], containerWidth: number, containerHeight: number): BubbleItem[] {
  if (items.length === 0) return [];
  const centerX = containerWidth / 2;
  const centerY = containerHeight / 2;
  const maxDim = Math.min(containerWidth, containerHeight);
  const colors = ['#E09145', '#4A9EFF', '#3DD68C', '#FF5C5C', '#B07CE8', '#FF9A76', '#56C9E8', '#FFD93D'];

  const bubbles: BubbleItem[] = [];
  const count = items.length;

  if (count === 1) {
    const size = Math.min(120, maxDim * 0.35);
    const radius = maxDim * 0.2;
    const angle = -Math.PI / 2;
    bubbles.push({
      id: items[0].id,
      label: items[0].label,
      size,
      x: centerX + Math.cos(angle) * radius - size / 2,
      y: centerY + Math.sin(angle) * radius - size / 2,
      color: colors[0],
    });
    return bubbles;
  }

  const bubbleSize = Math.max(65, Math.min(105, maxDim * 0.22 - count * 2));
  const rings: number[][] = [];
  let placed = 0;

  if (count <= 6) {
    rings.push(Array.from({ length: count }, (_, i) => i));
  } else {
    const innerCount = Math.min(6, Math.ceil(count * 0.45));
    rings.push(Array.from({ length: innerCount }, (_, i) => i));
    placed = innerCount;
    const outerCount = count - innerCount;
    rings.push(Array.from({ length: outerCount }, (_, i) => i + placed));
  }

  const ringRadii = rings.length === 1
    ? [maxDim * 0.25]
    : [maxDim * 0.17, maxDim * 0.35];

  rings.forEach((ring, ringIdx) => {
    const radius = ringRadii[ringIdx];
    const angleStep = (2 * Math.PI) / ring.length;
    const startAngle = -Math.PI / 2 + (ringIdx * Math.PI / ring.length);

    ring.forEach((itemIdx, posIdx) => {
      const angle = startAngle + angleStep * posIdx;
      const x = centerX + Math.cos(angle) * radius - bubbleSize / 2;
      const y = centerY + Math.sin(angle) * radius - bubbleSize / 2;

      bubbles.push({
        id: items[itemIdx].id,
        label: items[itemIdx].label,
        size: bubbleSize,
        x,
        y,
        color: colors[itemIdx % colors.length],
      });
    });
  });

  return bubbles;
}

function AnimatedBubble({
  bubble,
  index,
  onPress,
}: {
  bubble: BubbleItem;
  index: number;
  onPress: (id: string) => void;
}) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 50,
      delay: index * 100,
      useNativeDriver: true,
    }).start();

    const floatOffset = index * 800;
    const floatDuration = 3000 + (index % 3) * 500;
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: floatDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
          delay: floatOffset,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: floatDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    const pulseDuration = 2500 + (index % 4) * 400;
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: pulseDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: pulseDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [scaleAnim, floatAnim, pulseAnim, index]);

  const handlePressIn = useCallback(() => {
    Animated.spring(pressAnim, {
      toValue: 0.88,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [pressAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(pressAnim, {
      toValue: 1,
      friction: 4,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [pressAnim]);

  const handlePress = useCallback(() => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress(bubble.id);
  }, [onPress, bubble.id]);

  const floatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const floatX = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, index % 2 === 0 ? 3 : -3, 0],
  });

  return (
    <Animated.View
      style={[
        bubbleStyles.bubble,
        {
          width: bubble.size,
          height: bubble.size,
          borderRadius: bubble.size / 2,
          left: bubble.x,
          top: bubble.y,
          backgroundColor: bubble.color + '18',
          borderColor: bubble.color + '60',
          transform: [
            { scale: Animated.multiply(Animated.multiply(scaleAnim, pulseAnim), pressAnim) },
            { translateY: floatY },
            { translateX: floatX },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={bubbleStyles.bubbleTouchable}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={[bubbleStyles.bubbleGlow, { backgroundColor: bubble.color + '10' }]} />
        <Text
          style={[bubbleStyles.bubbleLabel, { color: bubble.color }]}
          numberOfLines={2}
        >
          {bubble.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function BubbleView({
  bubbles,
  onBubblePress,
  showBack,
  onBack,
  emptyText,
}: {
  bubbles: BubbleItem[];
  onBubblePress: (id: string) => void;
  showBack: boolean;
  onBack: () => void;
  emptyText: string;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const backScaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
  }, [fadeAnim, bubbles.length]);

  useEffect(() => {
    if (showBack) {
      Animated.spring(backScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 60,
        delay: 200,
        useNativeDriver: true,
      }).start();
    } else {
      backScaleAnim.setValue(0);
    }
  }, [showBack, backScaleAnim]);

  if (bubbles.length === 0) {
    return (
      <View style={bubbleStyles.emptyContainer}>
        {showBack && (
          <TouchableOpacity style={bubbleStyles.backBtn} onPress={onBack} activeOpacity={0.7}>
            <ArrowLeft color={Colors.text} size={22} />
          </TouchableOpacity>
        )}
        <Text style={bubbleStyles.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[bubbleStyles.container, { opacity: fadeAnim }]}>
      {bubbles.map((bubble, i) => (
        <AnimatedBubble
          key={bubble.id}
          bubble={bubble}
          index={i}
          onPress={onBubblePress}
        />
      ))}
      {showBack && (
        <Animated.View
          style={[
            bubbleStyles.centerBack,
            {
              left: (SCREEN_WIDTH - 80) / 2 - 20,
              top: (SCREEN_HEIGHT - 300) / 2 - 20,
              transform: [{ scale: backScaleAnim }],
            },
          ]}
        >
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.7}
          >
            <View style={bubbleStyles.centerBackInner}>
              <ArrowLeft color={Colors.text} size={24} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );
}

export default function SongsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { isLoading, isRefreshing, folders, songs, getSongsInFolder, getUnfiledSongs, syncWithSupabase } = useSongs();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const filteredSongs = useFilteredSongs(search);
  const [activeTab, setActiveTab] = useState<TabMode>('songs');

  useEffect(() => {
    if (params.tab === 'bubblemap') {
      setActiveTab('bubblemap');
      setBubblemapFolder(null);
    }
  }, [params.tab]);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const fabMenuAnim = useRef(new Animated.Value(0)).current;
  const [bubblemapFolder, setBubblemapFolder] = useState<string | null>(null);

  const unfiledSongs = useMemo(() => getUnfiledSongs(), [getUnfiledSongs]);

  const getFolderNames = useCallback(
    (folderIds: string[]) => {
      if (folderIds.length === 0) return undefined;
      return folders
        .filter((f) => folderIds.includes(f.id))
        .map((f) => f.name)
        .join(', ');
    },
    [folders]
  );

  const handleSongPress = useCallback(
    (song: Song) => {
      router.push(`/song/${song.id}`);
    },
    [router]
  );

  const handleFolderPress = useCallback(
    (folder: Folder) => {
      router.push(`/folder/${folder.id}` as never);
    },
    [router]
  );

  const handleAddSong = useCallback(() => {
    setShowFabMenu(false);
    fabMenuAnim.setValue(0);
    router.push('/add-song');
  }, [router, fabMenuAnim]);

  const handleAddFolder = useCallback(() => {
    setShowFabMenu(false);
    fabMenuAnim.setValue(0);
    router.push('/create-folder' as never);
  }, [router, fabMenuAnim]);

  const toggleFabMenu = useCallback(() => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (showFabMenu) {
      Animated.timing(fabMenuAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(() => setShowFabMenu(false));
    } else {
      setShowFabMenu(true);
      Animated.spring(fabMenuAnim, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }).start();
    }
  }, [showFabMenu, fabMenuAnim]);

  const closeFabMenu = useCallback(() => {
    Animated.timing(fabMenuAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => setShowFabMenu(false));
  }, [fabMenuAnim]);

  const containerSize = useMemo(() => ({
    width: SCREEN_WIDTH - 32,
    height: SCREEN_HEIGHT - 280,
  }), []);

  const folderBubbles = useMemo(() => {
    return generateBubbleLayout(
      folders.map((f) => ({ id: f.id, label: f.name })),
      containerSize.width,
      containerSize.height
    );
  }, [folders, containerSize]);

  const songBubbles = useMemo(() => {
    if (!bubblemapFolder) return [];
    const folderSongs = getSongsInFolder(bubblemapFolder);
    return generateBubbleLayout(
      folderSongs.map((s) => ({ id: s.id, label: s.title })),
      containerSize.width,
      containerSize.height
    );
  }, [bubblemapFolder, getSongsInFolder, containerSize]);

  const displayedSongs = useMemo(() => {
    if (search.trim()) {
      return filteredSongs;
    }
    return unfiledSongs;
  }, [search, filteredSongs, unfiledSongs]);

  const getFolderBreadcrumb = useCallback(
    (folderIds: string[]) => {
      if (folderIds.length === 0) return undefined;
      return folders
        .filter((f) => folderIds.includes(f.id))
        .map((f) => f.name)
        .join(' › ');
    },
    [folders]
  );

  const listData = useMemo(() => {
    const result: Array<{ type: 'folder'; data: Folder } | { type: 'song'; data: Song }> = [];

    if (!search.trim()) {
      folders.forEach((f) => result.push({ type: 'folder', data: f }));
    }
    displayedSongs.forEach((s) => result.push({ type: 'song', data: s }));
    return result;
  }, [folders, displayedSongs, search]);

  const renderItem = useCallback(
    ({ item }: { item: { type: 'folder'; data: Folder } | { type: 'song'; data: Song } }) => {
      if (item.type === 'folder') {
        const folder = item.data;
        const songCount = songs.filter((s) => s.folderIds.includes(folder.id)).length;
        return (
          <TouchableOpacity
            style={styles.folderCard}
            onPress={() => handleFolderPress(folder)}
            activeOpacity={0.7}
            testID={`folder-card-${folder.id}`}
          >
            <View style={styles.folderIcon}>
              <FolderOpen color={Colors.accent} size={20} />
            </View>
            <View style={styles.folderContent}>
              <Text style={styles.folderName} numberOfLines={1}>{folder.name}</Text>
              <Text style={styles.folderMeta}>{songCount} {songCount === 1 ? t.song : t.songPlural}</Text>
            </View>
          </TouchableOpacity>
        );
      }
      const song = item.data;
      const isSearching = search.trim().length > 0;
      const breadcrumb = isSearching ? getFolderBreadcrumb(song.folderIds) : getFolderNames(song.folderIds);
      return (
        <SongCard
          song={song}
          onPress={() => handleSongPress(song)}
          showFolder={isSearching ? song.folderIds.length > 0 : true}
          folderName={breadcrumb}
        />
      );
    },
    [handleSongPress, handleFolderPress, getFolderNames, getFolderBreadcrumb, songs, search, t.song, t.songPlural]
  );

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <MusicIcon color={Colors.textMuted} size={48} />
        </View>
        <Text style={styles.emptyTitle}>{t.noSongsYet}</Text>
        <Text style={styles.emptyText}>
          {t.addFirstSong}
        </Text>
        <TouchableOpacity style={styles.emptyButton} onPress={handleAddSong}>
          <Plus color={Colors.white} size={18} />
          <Text style={styles.emptyButtonText}>{t.addSong}</Text>
        </TouchableOpacity>
      </View>
    ),
    [handleAddSong, t.noSongsYet, t.addFirstSong, t.addSong]
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabToggle}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'songs' && styles.tabBtnActive]}
          onPress={() => {
            setActiveTab('songs');
            if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabBtnText, activeTab === 'songs' && styles.tabBtnTextActive]}>{t.songs}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'bubblemap' && styles.tabBtnActive]}
          onPress={() => {
            setActiveTab('bubblemap');
            setBubblemapFolder(null);
            if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabBtnText, activeTab === 'bubblemap' && styles.tabBtnTextActive]}>{t.bubblemap}</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'songs' && (
        <>
          <View style={styles.searchContainer}>
            <Search color={Colors.textMuted} size={18} />
            <TextInput
              style={styles.searchInput}
              placeholder={t.searchSongs}
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
              testID="search-input"
            />
          </View>
          <FlatList
            data={listData}
            renderItem={renderItem}
            keyExtractor={(item) => `${item.type}-${item.data.id}`}
            contentContainerStyle={styles.list}
            ListEmptyComponent={renderEmpty}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={syncWithSupabase}
                tintColor={Colors.primary}
                colors={[Colors.primary]}
                progressBackgroundColor={Colors.card}
              />
            }
          />

          {showFabMenu && (
            <TouchableOpacity
              style={styles.fabOverlay}
              activeOpacity={1}
              onPress={closeFabMenu}
            >
              <Animated.View
                style={[
                  styles.fabMenuContainer,
                  {
                    opacity: fabMenuAnim,
                    transform: [
                      {
                        translateY: fabMenuAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.fabMenuItem}
                  onPress={handleAddSong}
                  activeOpacity={0.7}
                >
                  <View style={[styles.fabMenuIcon, { backgroundColor: Colors.primaryMuted }]}>
                    <Music color={Colors.primary} size={18} />
                  </View>
                  <Text style={styles.fabMenuLabel}>{t.addSong}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.fabMenuItem}
                  onPress={handleAddFolder}
                  activeOpacity={0.7}
                >
                  <View style={[styles.fabMenuIcon, { backgroundColor: Colors.accentMuted }]}>
                    <FolderOpen color={Colors.accent} size={18} />
                  </View>
                  <Text style={styles.fabMenuLabel}>{t.addFolder}</Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.fab, showFabMenu && styles.fabActive]}
            onPress={toggleFabMenu}
            activeOpacity={0.8}
            testID="add-fab"
          >
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: fabMenuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '45deg'],
                    }),
                  },
                ],
              }}
            >
              <Plus color={Colors.white} size={24} />
            </Animated.View>
          </TouchableOpacity>
        </>
      )}

      {activeTab === 'bubblemap' && (
        <View style={styles.bubblemapContainer}>
          {bubblemapFolder === null ? (
            <BubbleView
              bubbles={folderBubbles}
              onBubblePress={(id) => setBubblemapFolder(id)}
              showBack={false}
              onBack={() => {}}
              emptyText={t.noSongsYet}
            />
          ) : (
            <BubbleView
              bubbles={songBubbles}
              onBubblePress={(id) => router.push(`/song/${id}?fromBubblemap=true&folderId=${bubblemapFolder}`)}
              showBack
              onBack={() => setBubblemapFolder(null)}
              emptyText={t.noSongsInFolder}
            />
          )}

          {showFabMenu && (
            <TouchableOpacity
              style={styles.fabOverlay}
              activeOpacity={1}
              onPress={closeFabMenu}
            >
              <Animated.View
                style={[
                  styles.fabMenuContainer,
                  {
                    opacity: fabMenuAnim,
                    transform: [
                      {
                        translateY: fabMenuAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.fabMenuItem}
                  onPress={handleAddSong}
                  activeOpacity={0.7}
                >
                  <View style={[styles.fabMenuIcon, { backgroundColor: Colors.primaryMuted }]}>
                    <Music color={Colors.primary} size={18} />
                  </View>
                  <Text style={styles.fabMenuLabel}>{t.addSong}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.fabMenuItem}
                  onPress={handleAddFolder}
                  activeOpacity={0.7}
                >
                  <View style={[styles.fabMenuIcon, { backgroundColor: Colors.accentMuted }]}>
                    <FolderOpen color={Colors.accent} size={18} />
                  </View>
                  <Text style={styles.fabMenuLabel}>{t.addFolder}</Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.fab, showFabMenu && styles.fabActive]}
            onPress={toggleFabMenu}
            activeOpacity={0.8}
          >
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: fabMenuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '45deg'],
                    }),
                  },
                ],
              }}
            >
              <Plus color={Colors.white} size={24} />
            </Animated.View>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const bubbleStyles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative' as const,
  },
  bubble: {
    position: 'absolute' as const,
    borderWidth: 1.5,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  bubbleTouchable: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 8,
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden' as const,
  },
  bubbleGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
  },
  bubbleLabel: {
    fontSize: 13,
    fontWeight: '700' as const,
    textAlign: 'center' as const,
  },
  centerBack: {
    position: 'absolute' as const,
    zIndex: 20,
  },
  centerBackInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 40,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center' as const,
    lineHeight: 22,
  },
  backBtn: {
    marginBottom: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabToggle: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  tabBtnTextActive: {
    color: Colors.white,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: Colors.text,
  },
  list: {
    paddingTop: 8,
    paddingBottom: 100,
  },
  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  folderIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  folderContent: {
    flex: 1,
  },
  folderName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  folderMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 30,
  },
  fabActive: {
    backgroundColor: Colors.textSecondary,
  },
  fabOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 20,
  },
  fabMenuContainer: {
    position: 'absolute',
    right: 20,
    bottom: 92,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    minWidth: 170,
  },
  fabMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 12,
  },
  fabMenuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabMenuLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  bubblemapContainer: {
    flex: 1,
    marginHorizontal: 16,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  emptyButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600' as const,
  },
});
