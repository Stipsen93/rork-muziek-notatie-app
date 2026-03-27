import React, { useMemo, useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Trash2, FolderOpen, Plus, Music, Pencil } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useSongs } from '@/hooks/useSongsContext';
import { useLanguage } from '@/hooks/useLanguageContext';
import { SongCard } from '@/components/SongCard';
import { Song } from '@/types/music';

export default function FolderViewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { folders, songs, deleteFolder } = useSongs();
  const { t } = useLanguage();

  const folder = useMemo(() => folders.find((f) => f.id === id), [folders, id]);
  const folderSongs = useMemo(() => songs.filter((s) => s.folderIds.includes(id ?? '')), [songs, id]);

  const handleSongPress = useCallback(
    (song: Song) => {
      router.push(`/song/${song.id}`);
    },
    [router]
  );

  const [showFabMenu, setShowFabMenu] = useState(false);
  const fabMenuAnim = useRef(new Animated.Value(0)).current;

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

  const handleAddSong = useCallback(() => {
    setShowFabMenu(false);
    fabMenuAnim.setValue(0);
    router.push(`/add-song?folderId=${id}`);
  }, [router, fabMenuAnim, id]);

  const handleAddFolder = useCallback(() => {
    setShowFabMenu(false);
    fabMenuAnim.setValue(0);
    router.push('/create-folder' as never);
  }, [router, fabMenuAnim]);

  const handleEdit = useCallback(() => {
    if (!folder) return;
    router.push(`/create-folder?editId=${folder.id}`);
  }, [folder, router]);

  const handleDelete = useCallback(() => {
    if (!folder) return;
    const doDelete = () => {
      deleteFolder(folder.id);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    };

    if (Platform.OS === 'web') {
      if (confirm(t.deleteFolderMessage.replace('{name}', folder.name))) {
        doDelete();
      }
    } else {
      Alert.alert(
        t.deleteFolder,
        t.deleteFolderMessage.replace('{name}', folder.name),
        [
          { text: t.cancel, style: 'cancel' },
          { text: t.delete, style: 'destructive', onPress: doDelete },
        ]
      );
    }
  }, [folder, deleteFolder, router, t.cancel, t.delete, t.deleteFolder, t.deleteFolderMessage]);

  const renderSong = useCallback(
    ({ item }: { item: Song }) => (
      <SongCard song={item} onPress={() => handleSongPress(item)} />
    ),
    [handleSongPress]
  );

  if (!folder) {
    return (
      <View style={styles.emptyContainer}>
        <Stack.Screen options={{ title: t.folder }} />
        <Text style={styles.emptyText}>{t.folderNotFound}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>{t.goBack}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: folder.name,
          headerBackTitle: 'Back',
        }}
      />

      <View style={styles.header}>
        <View style={styles.folderIconContainer}>
          <FolderOpen color={Colors.accent} size={28} />
        </View>
        <Text style={styles.folderName}>{folder.name}</Text>
        <Text style={styles.songCount}>
          {folderSongs.length} {folderSongs.length === 1 ? t.song : t.songPlural}
        </Text>
      </View>

      <FlatList
        data={folderSongs}
        renderItem={renderSong}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyListContainer}>
            <Text style={styles.emptyListText}>{t.noSongsInFolder}</Text>
          </View>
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

      <View style={styles.bottomBar}>
        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={handleEdit}
            activeOpacity={0.7}
            testID="edit-folder-btn"
          >
            <Pencil color={Colors.accent} size={18} />
            <Text style={styles.editButtonText}>{t.edit}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
            activeOpacity={0.7}
            testID="delete-folder-btn"
          >
            <Trash2 color={Colors.error} size={18} />
            <Text style={styles.deleteButtonText}>{t.delete}</Text>
          </TouchableOpacity>
        </View>
      </View>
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
  header: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  folderIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  folderName: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  songCount: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  list: {
    paddingTop: 12,
    paddingBottom: 100,
  },
  emptyListContainer: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyListText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  bottomButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.accentMuted,
    borderWidth: 1.5,
    borderColor: 'rgba(74, 158, 255, 0.2)',
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.accent,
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
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 90,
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
    bottom: 158,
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
});
