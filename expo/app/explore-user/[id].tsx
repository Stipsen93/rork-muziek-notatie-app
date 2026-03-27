import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SectionList,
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
  ChevronDown,
  ChevronRight,
  Lock,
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

type SongRow = { kind: 'song'; data: RemoteSong };

type SectionData = {
  title: string;
  folderId?: string;
  folder?: RemoteFolder;
  folderSongs?: RemoteSong[];
  data: SongRow[];
};

export default function ExploreUserScreen() {
  const { id, username } = useLocalSearchParams<{ id: string; username: string }>();
  const { songs: localSongs, folders: localFolders, importSong, importSongs, importFolderWithSongs, deleteSong, deleteFolder, getSongsInFolder } = useSongs();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState<boolean>(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const foldersQuery = useQuery({
    queryKey: ['explore-user-folders', id],
    queryFn: async () => {
      console.log('[ExploreUser] Fetching public folders for user:', id);
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('user_id', id)
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as RemoteFolder[];
    },
    enabled: !!id,
  });

  const songsQuery = useQuery({
    queryKey: ['explore-user-songs', id],
    queryFn: async () => {
      console.log('[ExploreUser] Fetching public songs for user:', id);
      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .eq('user_id', id)
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as RemoteSong[];
    },
    enabled: !!id,
  });

  const isLoading = foldersQuery.isLoading || songsQuery.isLoading;
  const remoteFolders = useMemo(() => foldersQuery.data ?? [], [foldersQuery.data]);
  const remoteSongs = useMemo(() => songsQuery.data ?? [], [songsQuery.data]);

  const sections = useMemo<SectionData[]>(() => {
    const result: SectionData[] = [];

    for (const folder of remoteFolders) {
      const folderSongs = remoteSongs.filter((s) =>
        (s.folder_ids ?? []).includes(folder.id)
      );
      const isExpanded = expandedFolders.has(folder.id);
      result.push({
        title: folder.name,
        folderId: folder.id,
        folder,
        folderSongs,
        data: isExpanded ? folderSongs.map((s) => ({ kind: 'song' as const, data: s })) : [],
      });
    }

    const folderSongIds = new Set(
      remoteFolders.flatMap((f) =>
        remoteSongs
          .filter((s) => (s.folder_ids ?? []).includes(f.id))
          .map((s) => s.id)
      )
    );
    const unfiledSongs = remoteSongs.filter((s) => !folderSongIds.has(s.id));
    if (unfiledSongs.length > 0) {
      result.push({
        title: 'Losse nummers',
        data: unfiledSongs.map((s) => ({ kind: 'song' as const, data: s })),
      });
    }

    return result;
  }, [remoteFolders, remoteSongs, expandedFolders]);

  const totalPublicSongs = remoteSongs.length;
  const totalPublicFolders = remoteFolders.length;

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

  const findDuplicateSong = useCallback((rs: RemoteSong): Song | null => {
    const remoteCreated = new Date(rs.created_at).getTime();
    return localSongs.find((ls) => {
      const nameMatch = ls.title.toLowerCase() === rs.title.toLowerCase();
      const dayMs = 60 * 1000;
      const dateMatch = Math.abs(ls.createdAt - remoteCreated) < dayMs;
      return nameMatch && dateMatch;
    }) ?? null;
  }, [localSongs]);

  const findDuplicateFolder = useCallback((rf: RemoteFolder): { folder: typeof localFolders[0]; songs: Song[] } | null => {
    const remoteCreated = new Date(rf.created_at).getTime();
    const match = localFolders.find((lf) => {
      const nameMatch = lf.name.toLowerCase() === rf.name.toLowerCase();
      const dayMs = 60 * 1000;
      const dateMatch = Math.abs(lf.createdAt - remoteCreated) < dayMs;
      return nameMatch && dateMatch;
    });
    if (!match) return null;
    return { folder: match, songs: getSongsInFolder(match.id) };
  }, [localFolders, getSongsInFolder]);

  const handleImportSong = useCallback((rs: RemoteSong) => {
    const duplicate = findDuplicateSong(rs);

    if (duplicate) {
      Alert.alert(
        'Nummer al geïmporteerd',
        `Je hebt "${rs.title}" al in je library. Wat wil je doen?`,
        [
          {
            text: 'Importeer & verwijder oude',
            onPress: () => {
              deleteSong(duplicate.id);
              importSong(remoteSongToLocal(rs));
              Alert.alert('Gelukt', 'Oud nummer verwijderd en opnieuw geïmporteerd!');
            },
          },
          {
            text: 'Importeer & behoud oude',
            onPress: () => {
              importSong(remoteSongToLocal(rs));
              Alert.alert('Gelukt', 'Nummer toegevoegd aan je library!');
            },
          },
          { text: 'Annuleer', style: 'cancel' },
        ]
      );
      return;
    }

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
  }, [importSong, remoteSongToLocal, findDuplicateSong, deleteSong]);

  const handleImportFolder = useCallback((folder: RemoteFolder, folderSongs: RemoteSong[]) => {
    const duplicate = findDuplicateFolder(folder);

    if (duplicate) {
      Alert.alert(
        'Map al geïmporteerd',
        `Je hebt de map "${folder.name}" al in je library. Wat wil je doen?`,
        [
          {
            text: 'Importeer & verwijder oude',
            onPress: () => {
              deleteFolder(duplicate.folder.id);
              const localSongsToImport = folderSongs.map(remoteSongToLocal);
              importFolderWithSongs(folder.name, localSongsToImport);
              Alert.alert('Gelukt', `Oude map verwijderd en "${folder.name}" opnieuw geïmporteerd!`);
            },
          },
          {
            text: 'Importeer & behoud oude',
            onPress: () => {
              const localSongsToImport = folderSongs.map(remoteSongToLocal);
              importFolderWithSongs(folder.name, localSongsToImport);
              Alert.alert('Gelukt', `Map "${folder.name}" geïmporteerd!`);
            },
          },
          { text: 'Annuleer', style: 'cancel' },
        ]
      );
      return;
    }

    Alert.alert(
      'Importeer map',
      `Map "${folder.name}" met ${folderSongs.length} nummers toevoegen?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            const localSongsToImport = folderSongs.map(remoteSongToLocal);
            importFolderWithSongs(folder.name, localSongsToImport);
            Alert.alert('Gelukt', `Map "${folder.name}" geïmporteerd!`);
          },
        },
      ]
    );
  }, [importFolderWithSongs, remoteSongToLocal, findDuplicateFolder, deleteFolder]);

  const toggleFolder = useCallback((folderId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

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
    const selectedFolderSections = sections.filter(
      (s) => s.folderId && selectedIds.has(`folder-${s.folderId}`)
    );
    const selectedSongIds = new Set<string>();
    for (const sec of sections) {
      for (const row of sec.data) {
        if (selectedIds.has(`song-${row.data.id}`)) {
          selectedSongIds.add(row.data.id);
        }
      }
    }

    const totalItems = selectedFolderSections.length + selectedSongIds.size;
    if (totalItems === 0) return;

    Alert.alert(
      'Importeer selectie',
      `${totalItems} item${totalItems > 1 ? 's' : ''} importeren?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            for (const sec of selectedFolderSections) {
              if (sec.folder && sec.folderSongs) {
                const mapped = sec.folderSongs.map(remoteSongToLocal);
                importFolderWithSongs(sec.folder.name, mapped);
              }
            }
            const songsToImport = remoteSongs.filter((s) => selectedSongIds.has(s.id));
            if (songsToImport.length > 0) {
              importSongs(songsToImport.map(remoteSongToLocal));
            }
            Alert.alert('Gelukt', `${totalItems} item${totalItems > 1 ? 's' : ''} geïmporteerd!`);
            cancelSelection();
          },
        },
      ]
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, sections, remoteSongs, importFolderWithSongs, importSongs, remoteSongToLocal, cancelSelection]);

  const renderSectionHeader = useCallback(({ section }: { section: SectionData }) => {
    if (!section.folderId || !section.folder) {
      if (section.data.length === 0) return null;
      return (
        <View style={styles.looseSectionHeader}>
          <Music color={Colors.textMuted} size={14} />
          <Text style={styles.looseSectionTitle}>{section.title}</Text>
        </View>
      );
    }

    const isExpanded = expandedFolders.has(section.folderId);
    const folderItemId = `folder-${section.folderId}`;
    const isSelected = selectedIds.has(folderItemId);
    const songCount = section.folderSongs?.length ?? 0;

    return (
      <TouchableOpacity
        style={[styles.folderCard, isSelected && styles.folderCardSelected]}
        onPress={() => {
          if (selectionMode) {
            toggleSelection(folderItemId);
          } else {
            toggleFolder(section.folderId!);
          }
        }}
        onLongPress={() => handleLongPress(folderItemId)}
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
        <View style={styles.folderContent}>
          <Text style={styles.folderTitle} numberOfLines={1}>
            {section.folder.name}
          </Text>
          <Text style={styles.folderMeta}>
            {songCount} nummer{songCount !== 1 ? 's' : ''}
          </Text>
        </View>
        {!selectionMode && (
          <TouchableOpacity
            style={styles.importButton}
            onPress={() => handleImportFolder(section.folder!, section.folderSongs ?? [])}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Download color={Colors.accent} size={16} />
          </TouchableOpacity>
        )}
        <View style={styles.chevronWrap}>
          {isExpanded ? (
            <ChevronDown color={Colors.textMuted} size={18} />
          ) : (
            <ChevronRight color={Colors.textMuted} size={18} />
          )}
        </View>
      </TouchableOpacity>
    );
  }, [expandedFolders, selectedIds, selectionMode, toggleFolder, toggleSelection, handleLongPress, handleImportFolder]);

  const renderItem = useCallback(
    ({ item, section }: { item: SongRow; section: SectionData }) => {
      const rs = item.data;
      const songItemId = `song-${rs.id}`;
      const isSelected = selectedIds.has(songItemId);
      const instrument = getInstrument(rs.source_instrument);
      const chordCount = (rs.lines ?? []).reduce(
        (acc: number, l: LyricLine) => acc + (l.chords?.length ?? 0),
        0
      );
      const isInsideFolder = !!section.folderId;

      return (
        <TouchableOpacity
          style={[
            styles.songCard,
            isInsideFolder && styles.songCardIndented,
            isSelected && styles.songCardSelected,
          ]}
          onPress={() => {
            if (selectionMode) {
              toggleSelection(songItemId);
            } else {
              handleImportSong(rs);
            }
          }}
          onLongPress={() => handleLongPress(songItemId)}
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
          <View style={styles.songContent}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {rs.title}
            </Text>
            {rs.artist ? (
              <Text style={styles.songArtist} numberOfLines={1}>
                {rs.artist}
              </Text>
            ) : null}
            <View style={styles.metaRow}>
              <Text style={styles.songMeta}>{instrument.shortName}</Text>
              <View style={styles.dot} />
              <Text style={styles.songMeta}>{chordCount} akkoorden</Text>
            </View>
          </View>
          {!selectionMode && (
            <TouchableOpacity
              style={styles.importButton}
              onPress={() => handleImportSong(rs)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Download color={Colors.accent} size={16} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      );
    },
    [selectedIds, selectionMode, toggleSelection, handleLongPress, handleImportSong]
  );

  const allEmpty = sections.length === 0 || sections.every((s) => s.data.length === 0 && !s.folderId);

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
          {totalPublicFolders} map{totalPublicFolders !== 1 ? 'pen' : ''} · {totalPublicSongs} nummer{totalPublicSongs !== 1 ? 's' : ''}
        </Text>
        <View style={styles.publicBadge}>
          <Lock color={Colors.textMuted} size={10} />
          <Text style={styles.publicBadgeText}>Alleen publieke items zichtbaar</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : allEmpty && remoteFolders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Music color={Colors.textMuted} size={40} />
          <Text style={styles.emptyText}>
            Deze gebruiker heeft nog geen publieke nummers
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          renderSectionHeader={renderSectionHeader}
          renderItem={renderItem}
          keyExtractor={(item) => `song-${item.data.id}`}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            <Text style={styles.listHint}>
              Tik op map om te openen · Lang indrukken voor meerdere selectie
            </Text>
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
    alignItems: 'center' as const,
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
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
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
  publicBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.surface,
    borderRadius: 8,
  },
  publicBadgeText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  list: {
    paddingTop: 4,
    paddingBottom: 100,
  },
  listHint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center' as const,
    paddingVertical: 10,
  },
  looseSectionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  looseSectionTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  folderCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  folderCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  folderIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
  },
  folderContent: {
    flex: 1,
  },
  folderTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  folderMeta: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  chevronWrap: {
    marginLeft: 4,
    padding: 4,
  },
  songCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 6,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  songCardIndented: {
    marginLeft: 32,
    marginRight: 16,
    borderColor: Colors.accentMuted,
  },
  songCardSelected: {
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
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxSelected: {
    borderColor: Colors.primary,
  },
  songIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
  },
  songContent: {
    flex: 1,
  },
  songTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 3,
  },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  songMeta: {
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
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginLeft: 8,
  },
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center' as const,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center' as const,
    paddingHorizontal: 40,
  },
  selectionBar: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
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
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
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
