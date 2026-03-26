import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { Song, Folder, UserProfile, LyricLine } from '@/types/music';
import { generateId } from '@/utils/helpers';
import { supabase } from '@/utils/supabase';
import { useAuth } from '@/hooks/useAuthContext';

const getSongsKey = (userId: string) => `issimo_songs_${userId}`;
const getFoldersKey = (userId: string) => `issimo_folders_${userId}`;
const getProfileKey = (userId: string) => `issimo_profile_${userId}`;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Musician',
  defaultInstrument: 'alto_sax',
};

export const [SongsProvider, useSongs] = createContextHook(() => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const prevUserIdRef = useRef<string | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    if (prevUserIdRef.current !== userId) {
      console.log('[Songs] User changed from', prevUserIdRef.current, 'to', userId);
      setSongs([]);
      setFolders([]);
      setProfile(DEFAULT_PROFILE);
      prevUserIdRef.current = userId;
      void queryClient.invalidateQueries({ queryKey: ['songs'] });
      void queryClient.invalidateQueries({ queryKey: ['folders'] });
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  }, [userId, queryClient]);

  const songsQuery = useQuery({
    queryKey: ['songs', userId],
    queryFn: async () => {
      if (!userId) return [];
      const stored = await AsyncStorage.getItem(getSongsKey(userId));
      if (!stored) return [];
      const parsed = JSON.parse(stored) as Song[];
      return parsed.map((s) => ({ ...s, folderIds: s.folderIds ?? [] }));
    },
    enabled: !!userId,
  });

  const foldersQuery = useQuery({
    queryKey: ['folders', userId],
    queryFn: async () => {
      if (!userId) return [];
      const stored = await AsyncStorage.getItem(getFoldersKey(userId));
      return stored ? (JSON.parse(stored) as Folder[]) : [];
    },
    enabled: !!userId,
  });

  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      if (!userId) return DEFAULT_PROFILE;
      const stored = await AsyncStorage.getItem(getProfileKey(userId));
      return stored ? (JSON.parse(stored) as UserProfile) : DEFAULT_PROFILE;
    },
    enabled: !!userId,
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
      if (!userId) return updated;
      await AsyncStorage.setItem(getSongsKey(userId), JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
    },
  });

  const saveFoldersMutation = useMutation({
    mutationFn: async (updated: Folder[]) => {
      if (!userId) return updated;
      await AsyncStorage.setItem(getFoldersKey(userId), JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (updated: UserProfile) => {
      if (!userId) return updated;
      await AsyncStorage.setItem(getProfileKey(userId), JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] });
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

  const importSongs = useCallback(
    (importedSongs: Song[]) => {
      const now = Date.now();
      const newSongs = importedSongs.map((song) => ({
        ...song,
        id: generateId(),
        folderIds: [],
        isPublic: false,
        createdAt: now,
        updatedAt: now,
      }));
      const updated = [...newSongs, ...songs];
      setSongs(updated);
      saveSongsMutation.mutate(updated);
      return newSongs.map((s) => s.id);
    },
    [songs, saveSongsMutation]
  );

  const importFolderWithSongs = useCallback(
    (folderName: string, folderSongs: Song[]) => {
      const now = Date.now();
      const newFolder: Folder = {
        id: generateId(),
        name: folderName,
        isPublic: false,
        createdAt: now,
      };
      const newSongs = folderSongs.map((song) => ({
        ...song,
        id: generateId(),
        folderIds: [newFolder.id],
        isPublic: false,
        createdAt: now,
        updatedAt: now,
      }));
      const updatedFolders = [newFolder, ...folders];
      const updatedSongs = [...newSongs, ...songs];
      setFolders(updatedFolders);
      setSongs(updatedSongs);
      saveFoldersMutation.mutate(updatedFolders);
      saveSongsMutation.mutate(updatedSongs);
      return newFolder.id;
    },
    [songs, folders, saveSongsMutation, saveFoldersMutation]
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

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const syncWithSupabase = useCallback(async () => {
    console.log('[Sync] Starting Supabase sync...');
    setIsRefreshing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        console.log('[Sync] No authenticated user, skipping sync');
        setIsRefreshing(false);
        return;
      }
      const userId = session.user.id;

      const localSongs = [...songs];
      const localFolders = [...folders];

      const [songsResult, foldersResult] = await Promise.all([
        supabase.from('songs').select('*').eq('user_id', userId),
        supabase.from('folders').select('*').eq('user_id', userId),
      ]);

      if (songsResult.error) {
        console.log('[Sync] Error fetching songs:', songsResult.error.message);
        throw songsResult.error;
      }
      if (foldersResult.error) {
        console.log('[Sync] Error fetching folders:', foldersResult.error.message);
        throw foldersResult.error;
      }

      const remoteSongs = (songsResult.data ?? []) as Array<{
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
      }>;
      const remoteFolders = (foldersResult.data ?? []) as Array<{
        id: string;
        user_id: string;
        name: string;
        is_public: boolean;
        created_at: string;
      }>;

      console.log('[Sync] Remote songs:', remoteSongs.length, 'Remote folders:', remoteFolders.length);
      console.log('[Sync] Local songs:', localSongs.length, 'Local folders:', localFolders.length);

      const remoteSongIds = new Set(remoteSongs.map((s) => s.id));
      const remoteFolderIds = new Set(remoteFolders.map((f) => f.id));

      const songsToUpload = localSongs.filter((s) => !remoteSongIds.has(s.id));
      const foldersToUpload = localFolders.filter((f) => !remoteFolderIds.has(f.id));

      if (foldersToUpload.length > 0) {
        console.log('[Sync] Uploading', foldersToUpload.length, 'folders');
        const { error } = await supabase.from('folders').upsert(
          foldersToUpload.map((f) => ({
            id: f.id,
            user_id: userId,
            name: f.name,
            is_public: f.isPublic,
            created_at: new Date(f.createdAt).toISOString(),
          }))
        );
        if (error) console.log('[Sync] Folder upload error:', error.message);
      }

      if (songsToUpload.length > 0) {
        console.log('[Sync] Uploading', songsToUpload.length, 'songs');
        const { error } = await supabase.from('songs').upsert(
          songsToUpload.map((s) => ({
            id: s.id,
            user_id: userId,
            title: s.title,
            artist: s.artist,
            source_instrument: s.sourceInstrument,
            lines: s.lines,
            folder_ids: s.folderIds,
            is_public: s.isPublic,
            created_at: new Date(s.createdAt).toISOString(),
            updated_at: new Date(s.updatedAt).toISOString(),
          }))
        );
        if (error) console.log('[Sync] Song upload error:', error.message);
      }

      const localSongIds = new Set(localSongs.map((s) => s.id));
      const localFolderIdSet = new Set(localFolders.map((f) => f.id));

      const newRemoteSongs = remoteSongs.filter((s) => !localSongIds.has(s.id));
      const newRemoteFolders = remoteFolders.filter((f) => !localFolderIdSet.has(f.id));

      const existingRemoteSongs = remoteSongs.filter((s) => localSongIds.has(s.id));

      let mergedSongs = [...localSongs];

      for (const rs of existingRemoteSongs) {
        const localIdx = mergedSongs.findIndex((s) => s.id === rs.id);
        if (localIdx !== -1) {
          const remoteUpdated = new Date(rs.updated_at).getTime();
          if (remoteUpdated > mergedSongs[localIdx].updatedAt) {
            mergedSongs[localIdx] = {
              id: rs.id,
              title: rs.title,
              artist: rs.artist,
              sourceInstrument: rs.source_instrument,
              lines: rs.lines,
              folderIds: rs.folder_ids ?? [],
              isPublic: rs.is_public,
              createdAt: new Date(rs.created_at).getTime(),
              updatedAt: remoteUpdated,
            };
          }
        }
      }

      for (const rs of newRemoteSongs) {
        mergedSongs.push({
          id: rs.id,
          title: rs.title,
          artist: rs.artist,
          sourceInstrument: rs.source_instrument,
          lines: rs.lines,
          folderIds: rs.folder_ids ?? [],
          isPublic: rs.is_public,
          createdAt: new Date(rs.created_at).getTime(),
          updatedAt: new Date(rs.updated_at).getTime(),
        });
      }

      let mergedFolders = [...localFolders];
      for (const rf of newRemoteFolders) {
        mergedFolders.push({
          id: rf.id,
          name: rf.name,
          isPublic: rf.is_public,
          createdAt: new Date(rf.created_at).getTime(),
        });
      }

      mergedSongs.sort((a, b) => b.createdAt - a.createdAt);
      mergedFolders.sort((a, b) => b.createdAt - a.createdAt);

      setSongs(mergedSongs);
      setFolders(mergedFolders);
      await AsyncStorage.setItem(getSongsKey(userId), JSON.stringify(mergedSongs));
      await AsyncStorage.setItem(getFoldersKey(userId), JSON.stringify(mergedFolders));

      console.log('[Sync] Sync complete. Songs:', mergedSongs.length, 'Folders:', mergedFolders.length);
    } catch (err) {
      console.log('[Sync] Sync error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [songs, folders]);

  return useMemo(() => ({
    songs,
    folders,
    profile,
    isLoading,
    isRefreshing,
    addSong,
    updateSong,
    deleteSong,
    importSong,
    importSongs,
    importFolderWithSongs,
    addFolder,
    updateFolder,
    deleteFolder,
    updateProfile,
    getSongsInFolder,
    getUnfiledSongs,
    syncWithSupabase,
  }), [
    songs, folders, profile, isLoading, isRefreshing,
    addSong, updateSong, deleteSong, importSong, importSongs, importFolderWithSongs,
    addFolder, updateFolder, deleteFolder, updateProfile, getSongsInFolder, getUnfiledSongs,
    syncWithSupabase,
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
