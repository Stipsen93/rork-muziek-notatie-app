import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { Song, Folder, UserProfile, LyricLine } from '@/types/music';
import { generateId } from '@/utils/helpers';

const SONGS_KEY = 'issimo_songs';
const FOLDERS_KEY = 'issimo_folders';
const PROFILE_KEY = 'issimo_profile';

const DEFAULT_PROFILE: UserProfile = {
  name: 'Musician',
  defaultInstrument: 'alto_sax',
};

export const [SongsProvider, useSongs] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [songs, setSongs] = useState<Song[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  const songsQuery = useQuery({
    queryKey: ['songs'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(SONGS_KEY);
      if (!stored) return [];
      const parsed = JSON.parse(stored) as Song[];
      return parsed.map((s) => ({ ...s, folderIds: s.folderIds ?? [] }));
    },
  });

  const foldersQuery = useQuery({
    queryKey: ['folders'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(FOLDERS_KEY);
      return stored ? (JSON.parse(stored) as Folder[]) : [];
    },
  });

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(PROFILE_KEY);
      return stored ? (JSON.parse(stored) as UserProfile) : DEFAULT_PROFILE;
    },
  });

  useEffect(() => {
    if (songsQuery.data) setSongs(songsQuery.data);
  }, [songsQuery.data]);

  useEffect(() => {
    if (foldersQuery.data) setFolders(foldersQuery.data);
  }, [foldersQuery.data]);

  useEffect(() => {
    if (profileQuery.data) setProfile(profileQuery.data);
  }, [profileQuery.data]);

  const saveSongsMutation = useMutation({
    mutationFn: async (updated: Song[]) => {
      await AsyncStorage.setItem(SONGS_KEY, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['songs'] });
    },
  });

  const saveFoldersMutation = useMutation({
    mutationFn: async (updated: Folder[]) => {
      await AsyncStorage.setItem(FOLDERS_KEY, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (updated: UserProfile) => {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const addSong = useCallback(
    (title: string, artist: string, instrument: string, lines: LyricLine[], folderIds: string[]) => {
      const now = Date.now();
      const song: Song = {
        id: generateId(),
        title,
        artist,
        sourceInstrument: instrument,
        lines,
        folderIds,
        isPublic: false,
        createdAt: now,
        updatedAt: now,
      };
      const updated = [song, ...songs];
      setSongs(updated);
      saveSongsMutation.mutate(updated);
      return song.id;
    },
    [songs, saveSongsMutation]
  );

  const updateSong = useCallback(
    (id: string, updates: Partial<Song>) => {
      const updated = songs.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: Date.now() } : s
      );
      setSongs(updated);
      saveSongsMutation.mutate(updated);
    },
    [songs, saveSongsMutation]
  );

  const deleteSong = useCallback(
    (id: string) => {
      const updated = songs.filter((s) => s.id !== id);
      setSongs(updated);
      saveSongsMutation.mutate(updated);
    },
    [songs, saveSongsMutation]
  );

  const importSong = useCallback(
    (song: Song) => {
      const now = Date.now();
      const imported: Song = {
        ...song,
        id: generateId(),
        folderIds: [],
        isPublic: false,
        createdAt: now,
        updatedAt: now,
      };
      const updated = [imported, ...songs];
      setSongs(updated);
      saveSongsMutation.mutate(updated);
      return imported.id;
    },
    [songs, saveSongsMutation]
  );

  const addFolder = useCallback(
    (name: string, isPublic: boolean) => {
      const folder: Folder = {
        id: generateId(),
        name,
        isPublic,
        createdAt: Date.now(),
      };
      const updated = [folder, ...folders];
      setFolders(updated);
      saveFoldersMutation.mutate(updated);
      return folder.id;
    },
    [folders, saveFoldersMutation]
  );

  const updateFolder = useCallback(
    (id: string, updates: Partial<Folder>) => {
      const updated = folders.map((f) => (f.id === id ? { ...f, ...updates } : f));
      setFolders(updated);
      saveFoldersMutation.mutate(updated);
    },
    [folders, saveFoldersMutation]
  );

  const deleteFolder = useCallback(
    (id: string) => {
      const updated = folders.filter((f) => f.id !== id);
      setFolders(updated);
      saveFoldersMutation.mutate(updated);
      const updatedSongs = songs.map((s) =>
        s.folderIds.includes(id) ? { ...s, folderIds: s.folderIds.filter((fid) => fid !== id) } : s
      );
      setSongs(updatedSongs);
      saveSongsMutation.mutate(updatedSongs);
    },
    [folders, songs, saveFoldersMutation, saveSongsMutation]
  );

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      const updated = { ...profile, ...updates };
      setProfile(updated);
      saveProfileMutation.mutate(updated);
    },
    [profile, saveProfileMutation]
  );

  const getSongsInFolder = useCallback(
    (folderId: string) => songs.filter((s) => s.folderIds.includes(folderId)),
    [songs]
  );

  const getUnfiledSongs = useCallback(
    () => songs.filter((s) => s.folderIds.length === 0),
    [songs]
  );

  const isLoading = songsQuery.isLoading || foldersQuery.isLoading || profileQuery.isLoading;

  return useMemo(() => ({
    songs,
    folders,
    profile,
    isLoading,
    addSong,
    updateSong,
    deleteSong,
    importSong,
    addFolder,
    updateFolder,
    deleteFolder,
    updateProfile,
    getSongsInFolder,
    getUnfiledSongs,
  }), [
    songs, folders, profile, isLoading,
    addSong, updateSong, deleteSong, importSong,
    addFolder, updateFolder, deleteFolder, updateProfile, getSongsInFolder, getUnfiledSongs,
  ]);
});

export function useFilteredSongs(search: string) {
  const { songs } = useSongs();
  return useMemo(() => {
    if (!search.trim()) return songs;
    const q = search.toLowerCase();
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q)
    );
  }, [songs, search]);
}
