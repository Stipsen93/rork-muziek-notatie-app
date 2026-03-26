import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import {
  User,
  FolderOpen,
  Music,
  Download,
  CheckCircle,
  X,
} from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { supabase } from '@/utils/supabase';
import { useSongs } from '@/hooks/useSongsContext';
import { Song, LyricLine } from '@/types/music';
import { getInstrument } from '@/constants/instruments';

interface RemoteSong {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  source_instrument: string;
  lines: LyricLine[];
  folder_ids: string[];
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

interface RemoteFolder {
  id: string;
  user_id: string;
  name: string;
  is_public: boolean;
  created_at: string;
}

type ListItem =
  | { type: 'folder'; data: RemoteFolder; songs: RemoteSong[] }
  | { type: 'song'; data: RemoteSong };

export default function ExploreUserScreen() {
  const { id, username } = useLocalSearchParams<{ id: string; username: string }>();
  const { importSong, importSongs, importFolderWithSongs } = useSongs();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState<boolean>(false);

  const foldersQuery = useQuery({
    queryKey: ['explore-user-folders', id],
    queryFn: async () => {
      console.log('[ExploreUser] Fetching folders for user:', id);
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('user_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as RemoteFolder[];
    },
    enabled: !!id,
  });

  const songsQuery = useQuery({
    queryKey: ['explore-user-songs', id],
    queryFn: async () => {
      console.log('[ExploreUser] Fetching songs for user:', id);
      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .eq('user_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as RemoteSong[];
    },
    enabled: !!id,
  });

  const isLoading = foldersQuery.isLoading || songsQuery.isLoading;
  const remoteFolders = foldersQuery.data;
  const remoteSongs = songsQuery.data;

  const listData = useMemo<ListItem[]>(() => {
    const folders = remoteFolders ?? [];
    const songs = remoteSongs ?? [];
    const items: ListItem[] = [];
    for (const folder of folders) {
      const folderSongs = songs.filter((s) =>
        (s.folder_ids ?? []).includes(folder.id)
      );
      items.push({ type: 'folder', data: folder, songs: folderSongs });
    }
    const folderSongIds = new Set(
      folders.flatMap((f) =>
        songs
          .filter((s) => (s.folder_ids ?? []).includes(f.id))
          .map((s) => s.id)
      )
    );
    for (const song of songs) {
      if (!folderSongIds.has(song.id)) {
        items.push({ type: 'song', data: song });
      }
    }
    return items;
  }, [remoteFolders, remoteSongs]);

  const remoteSongToLocal = useCallback((rs: RemoteSong): Song => ({
    id: rs.id,
    title: rs.title,
    artist: rs.artist,
    sourceInstrument: rs.source_instrument,
    lines: rs.lines ?? [],
    folderIds: rs.folder_ids ?? [],
    isPublic: rs.is_public,
    createdAt: new Date(rs.created_at).getTime(),
    updatedAt: new Date(rs.updated_at).getTime(),
  }), []);

  const handleImportSong = useCallback((rs: RemoteSong) => {
    Alert.alert(
      'Importeer nummer',
      `"${rs.title}" toevoegen aan je library?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            importSong(remoteSongToLocal(rs));
            Alert.alert('Gelukt', 'Nummer toegevoegd aan je library!');
          },
        },
      ]
    );
  }, [importSong, remoteSongToLocal]);

  const handleImportFolder = useCallback((folder: RemoteFolder, folderSongs: RemoteSong[]) => {
    Alert.alert(
      'Importeer map',
      `Map "${folder.name}" met ${folderSongs.length} nummers toevoegen?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            const localSongs = folderSongs.map(remoteSongToLocal);
            importFolderWithSongs(folder.name, localSongs);
            Alert.alert('Gelukt', `Map "${folder.name}" geïmporteerd!`);
          },
        },
      ]
    );
  }, [importFolderWithSongs, remoteSongToLocal]);

  const toggleSelection = useCallback((itemId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      if (next.size === 0) {
        setSelectionMode(false);
      }
      return next;
    });
  }, []);

  const handleLongPress = useCallback((itemId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setSelectionMode(true);
    setSelectedIds(new Set([itemId]));
  }, []);

  const cancelSelection = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  }, []);

  const handleImportSelected = useCallback(() => {
    const selectedFolders = listData.filter(
      (item) => item.type === 'folder' && selectedIds.has(`folder-${item.data.id}`)
    ) as Array<{ type: 'folder'; data: RemoteFolder; songs: RemoteSong[] }>;

    const selectedSongItems = listData.filter(
      (item) => item.type === 'song' && selectedIds.has(`song-${item.data.id}`)
    ) as Array<{ type: 'song'; data: RemoteSong }>;

    const totalItems = selectedFolders.length + selectedSongItems.length;
    if (totalItems === 0) return;

    Alert.alert(
      'Importeer selectie',
      `${totalItems} item${totalItems > 1 ? 's' : ''} importeren?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            for (const folderItem of selectedFolders) {
              const localSongs = folderItem.songs.map(remoteSongToLocal);
              importFolderWithSongs(folderItem.data.name, localSongs);
            }
            if (selectedSongItems.length > 0) {
              const localSongs = selectedSongItems.map((item) =>
                remoteSongToLocal(item.data)
              );
              importSongs(localSongs);
            }
            Alert.alert('Gelukt', `${totalItems} item${totalItems > 1 ? 's' : ''} geïmporteerd!`);
            cancelSelection();
          },
        },
      ]
    );
  }, [selectedIds, listData, importFolderWithSongs, importSongs, remoteSongToLocal, cancelSelection]);

  const handleItemPress = useCallback((item: ListItem) => {
    if (selectionMode) {
      const itemId = item.type === 'folder' ? `folder-${item.data.id}` : `song-${item.data.id}`;
      toggleSelection(itemId);
      return;
    }
    if (item.type === 'folder') {
      handleImportFolder(item.data, item.songs);
    } else {
      handleImportSong(item.data);
    }
  }, [selectionMode, toggleSelection, handleImportFolder, handleImportSong]);

  const handleItemLongPress = useCallback((item: ListItem) => {
    const itemId = item.type === 'folder' ? `folder-${item.data.id}` : `song-${item.data.id}`;
    handleLongPress(itemId);
  }, [handleLongPress]);

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      const itemId = item.type === 'folder' ? `folder-${item.data.id}` : `song-${item.data.id}`;
      const isSelected = selectedIds.has(itemId);

      if (item.type === 'folder') {
        return (
          <TouchableOpacity
            style={[styles.itemCard, isSelected && styles.itemCardSelected]}
            onPress={() => handleItemPress(item)}
            onLongPress={() => handleItemLongPress(item)}
            activeOpacity={0.7}
            delayLongPress={400}
          >
            {selectionMode && (
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <CheckCircle color={Colors.primary} size={20} />}
              </View>
            )}
            <View style={styles.folderIcon}>
              <FolderOpen color={Colors.accent} size={20} />
            </View>
            <View style={styles.itemContent}>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {item.data.name}
              </Text>
              <Text style={styles.itemMeta}>
                {item.songs.length} nummer{item.songs.length !== 1 ? 's' : ''}
              </Text>
            </View>
            {!selectionMode && (
              <TouchableOpacity
                style={styles.importButton}
                onPress={() => handleImportFolder(item.data, item.songs)}
                activeOpacity={0.7}
              >
                <Download color={Colors.accent} size={16} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        );
      }

      const instrument = getInstrument(item.data.source_instrument);
      const chordCount = (item.data.lines ?? []).reduce(
        (acc: number, l: LyricLine) => acc + (l.chords?.length ?? 0),
        0
      );

      return (
        <TouchableOpacity
          style={[styles.itemCard, isSelected && styles.itemCardSelected]}
          onPress={() => handleItemPress(item)}
          onLongPress={() => handleItemLongPress(item)}
          activeOpacity={0.7}
          delayLongPress={400}
        >
          {selectionMode && (
            <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
              {isSelected && <CheckCircle color={Colors.primary} size={20} />}
            </View>
          )}
          <View style={styles.songIcon}>
            <Music color={Colors.primary} size={18} />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {item.data.title}
            </Text>
            <Text style={styles.itemSubtitle} numberOfLines={1}>
              {item.data.artist}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.itemMeta}>{instrument.shortName}</Text>
              <View style={styles.dot} />
              <Text style={styles.itemMeta}>{chordCount} akkoorden</Text>
            </View>
          </View>
          {!selectionMode && (
            <TouchableOpacity
              style={styles.importButton}
              onPress={() => handleImportSong(item.data)}
              activeOpacity={0.7}
            >
              <Download color={Colors.accent} size={16} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      );
    },
    [selectedIds, selectionMode, handleItemPress, handleItemLongPress, handleImportFolder, handleImportSong]
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: username ?? 'Gebruiker',
          headerRight: selectionMode
            ? () => (
                <TouchableOpacity onPress={cancelSelection} style={styles.headerButton}>
                  <X color={Colors.text} size={20} />
                </TouchableOpacity>
              )
            : undefined,
        }}
      />

      <View style={styles.profileHeader}>
        <View style={styles.avatarLarge}>
          <User color={Colors.primary} size={32} />
        </View>
        <Text style={styles.profileUsername}>{username ?? 'Gebruiker'}</Text>
        <Text style={styles.profileStats}>
          {(remoteFolders ?? []).length} map{(remoteFolders ?? []).length !== 1 ? 'pen' : ''} · {(remoteSongs ?? []).length} nummer{(remoteSongs ?? []).length !== 1 ? 's' : ''}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) =>
            item.type === 'folder' ? `folder-${item.data.id}` : `song-${item.data.id}`
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Music color={Colors.textMuted} size={40} />
              <Text style={styles.emptyText}>
                Deze gebruiker heeft nog geen nummers
              </Text>
            </View>
          }
          ListHeaderComponent={
            listData.length > 0 ? (
              <Text style={styles.listHint}>
                Tik om te importeren · Lang indrukken voor meerdere selectie
              </Text>
            ) : null
          }
        />
      )}

      {selectionMode && selectedIds.size > 0 && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionText}>
            {selectedIds.size} geselecteerd
          </Text>
          <TouchableOpacity
            style={styles.importSelectedButton}
            onPress={handleImportSelected}
            activeOpacity={0.7}
          >
            <Download color={Colors.white} size={18} />
            <Text style={styles.importSelectedText}>Importeer</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerButton: {
    padding: 8,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  profileUsername: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  profileStats: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingTop: 4,
    paddingBottom: 100,
  },
  listHint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 10,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: Colors.primary,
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
  songIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemMeta: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 5,
  },
  importButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  selectionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingBottom: 30,
  },
  selectionText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  importSelectedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  importSelectedText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.white,
  },
});
