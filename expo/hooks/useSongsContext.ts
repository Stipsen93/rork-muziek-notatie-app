import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { Song, Folder, UserProfile, LyricLine } from '@/types/music';
import { generateId } from '@/utils/helpers';
import { supabase } from '@/utils/supabase';
import { useAuth } from '@/hooks/useAuthContext';

const getLocalSongsKey = (userId: string) => `issimo_songs_cache_${userId}`;
const getLocalFoldersKey = (userId: string) => `issimo_folders_cache_${userId}`;
const getProfileKey = (userId: string) => `issimo_profile_${userId}`;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Musician',
  defaultInstrument: 'alto_sax',
};

function mapRemoteSong(rs: Record<string, unknown>): Song {
  return {
    id: rs.id as string,
    title: rs.title as string,
    artist: rs.artist as string,
    sourceInstrument: rs.source_instrument as string,
    lines: (rs.lines ?? []) as LyricLine[],
    folderIds: (rs.folder_ids ?? []) as string[],
    isPublic: rs.is_public as boolean,
    createdAt: new Date(rs.created_at as string).getTime(),
    updatedAt: new Date(rs.updated_at as string).getTime(),
  };
}

function mapRemoteFolder(rf: Record<string, unknown>): Folder {
  return {
    id: rf.id as string,
    name: rf.name as string,
    isPublic: rf.is_public as boolean,
    createdAt: new Date(rf.created_at as string).getTime(),
  };
}

function songToRow(s: Song, userId: string) {
  return {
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
  };
}

function folderToRow(f: Folder, userId: string) {
  return {
    id: f.id,
    user_id: userId,
    name: f.name,
    is_public: f.isPublic,
    created_at: new Date(f.createdAt).toISOString(),
  };
}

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
      console.log('[Songs] Fetching songs from Supabase for user:', userId);

      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.log('[Songs] Supabase fetch error, falling back to cache:', error.message);
        const cached = await AsyncStorage.getItem(getLocalSongsKey(userId));
        if (cached) return JSON.parse(cached) as Song[];
        return [];
      }

      const mapped = (data ?? []).map((row: Record<string, unknown>) => mapRemoteSong(row));
      console.log('[Songs] Fetched', mapped.length, 'songs from Supabase');

      await AsyncStorage.setItem(getLocalSongsKey(userId), JSON.stringify(mapped));
      return mapped;
    },
    enabled: !!userId,
  });

  const foldersQuery = useQuery({
    queryKey: ['folders', userId],
    queryFn: async () => {
      if (!userId) return [];
      console.log('[Folders] Fetching folders from Supabase for user:', userId);

      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.log('[Folders] Supabase fetch error, falling back to cache:', error.message);
        const cached = await AsyncStorage.getItem(getLocalFoldersKey(userId));
        if (cached) return JSON.parse(cached) as Folder[];
        return [];
      }

      const mapped = (data ?? []).map((row: Record<string, unknown>) => mapRemoteFolder(row));
      console.log('[Folders] Fetched', mapped.length, 'folders from Supabase');

      await AsyncStorage.setItem(getLocalFoldersKey(userId), JSON.stringify(mapped));
      return mapped;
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

  const addSong = useCallback(
    (title: string, artist: string, instrument: string, lines: LyricLine[], folderIds: string[], sourceKey?: string, isPublic?: boolean) => {
      if (!userId) return '';
      const now = Date.now();
      const song: Song = {
        id: generateId(),
        title,
        artist,
        sourceInstrument: instrument,
        sourceKey,
        lines,
        folderIds,
        isPublic: isPublic ?? false,
        createdAt: now,
        updatedAt: now,
      };
      const updated = [song, ...songs];
      setSongs(updated);

      console.log('[Songs] Adding song to Supabase:', song.title);
      supabase
        .from('songs')
        .insert(songToRow(song, userId))
        .then(({ error }) => {
          if (error) {
            console.log('[Songs] Insert error:', error.message);
          } else {
            console.log('[Songs] Song inserted successfully');
            void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
          }
        });

      return song.id;
    },
    [songs, userId, queryClient]
  );

  const updateSong = useCallback(
    (id: string, updates: Partial<Song>) => {
      if (!userId) return;
      const updated = songs.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: Date.now() } : s
      );
      setSongs(updated);

      const dbUpdates: Record<string, unknown> = {};
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.artist !== undefined) dbUpdates.artist = updates.artist;
      if (updates.sourceInstrument !== undefined) dbUpdates.source_instrument = updates.sourceInstrument;
      if (updates.lines !== undefined) dbUpdates.lines = updates.lines;
      if (updates.folderIds !== undefined) dbUpdates.folder_ids = updates.folderIds;
      if (updates.isPublic !== undefined) dbUpdates.is_public = updates.isPublic;
      dbUpdates.updated_at = new Date().toISOString();

      console.log('[Songs] Updating song in Supabase:', id);
      supabase
        .from('songs')
        .update(dbUpdates)
        .eq('id', id)
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) {
            console.log('[Songs] Update error:', error.message);
          } else {
            console.log('[Songs] Song updated successfully');
            void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
          }
        });
    },
    [songs, userId, queryClient]
  );

  const deleteSong = useCallback(
    (id: string) => {
      if (!userId) return;
      const updated = songs.filter((s) => s.id !== id);
      setSongs(updated);

      console.log('[Songs] Deleting song from Supabase:', id);
      supabase
        .from('songs')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) {
            console.log('[Songs] Delete error:', error.message);
          } else {
            console.log('[Songs] Song deleted successfully');
            void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
          }
        });
    },
    [songs, userId, queryClient]
  );

  const importSong = useCallback(
    (song: Song) => {
      if (!userId) return '';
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

      console.log('[Songs] Importing song to Supabase:', imported.title);
      supabase
        .from('songs')
        .insert(songToRow(imported, userId))
        .then(({ error }) => {
          if (error) {
            console.log('[Songs] Import error:', error.message);
          } else {
            console.log('[Songs] Song imported successfully');
            void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
          }
        });

      return imported.id;
    },
    [songs, userId, queryClient]
  );

  const importSongs = useCallback(
    (importedSongs: Song[]) => {
      if (!userId) return [] as string[];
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

      console.log('[Songs] Importing', newSongs.length, 'songs to Supabase');
      supabase
        .from('songs')
        .insert(newSongs.map((s) => songToRow(s, userId)))
        .then(({ error }) => {
          if (error) {
            console.log('[Songs] Bulk import error:', error.message);
          } else {
            console.log('[Songs] Songs imported successfully');
            void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
          }
        });

      return newSongs.map((s) => s.id);
    },
    [songs, userId, queryClient]
  );

  const importFolderWithSongs = useCallback(
    (folderName: string, folderSongs: Song[]) => {
      if (!userId) return '';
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

      console.log('[Songs] Importing folder with songs to Supabase:', folderName);
      void Promise.all([
        supabase.from('folders').insert(folderToRow(newFolder, userId)),
        supabase.from('songs').insert(newSongs.map((s) => songToRow(s, userId))),
      ]).then(([folderRes, songsRes]) => {
        if (folderRes.error) console.log('[Folders] Import folder error:', folderRes.error.message);
        if (songsRes.error) console.log('[Songs] Import folder songs error:', songsRes.error.message);
        if (!folderRes.error && !songsRes.error) {
          console.log('[Songs] Folder with songs imported successfully');
        }
        void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
        void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
      });

      return newFolder.id;
    },
    [songs, folders, userId, queryClient]
  );

  const addFolder = useCallback(
    (name: string, isPublic: boolean) => {
      if (!userId) return '';
      const folder: Folder = {
        id: generateId(),
        name,
        isPublic,
        createdAt: Date.now(),
      };
      const updated = [folder, ...folders];
      setFolders(updated);

      console.log('[Folders] Adding folder to Supabase:', folder.name);
      supabase
        .from('folders')
        .insert(folderToRow(folder, userId))
        .then(({ error }) => {
          if (error) {
            console.log('[Folders] Insert error:', error.message);
          } else {
            console.log('[Folders] Folder inserted successfully');
            void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
          }
        });

      return folder.id;
    },
    [folders, userId, queryClient]
  );

  const updateFolder = useCallback(
    (id: string, updates: Partial<Folder>) => {
      if (!userId) return;
      const updated = folders.map((f) => (f.id === id ? { ...f, ...updates } : f));
      setFolders(updated);

      const dbUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.isPublic !== undefined) dbUpdates.is_public = updates.isPublic;

      console.log('[Folders] Updating folder in Supabase:', id);
      supabase
        .from('folders')
        .update(dbUpdates)
        .eq('id', id)
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) {
            console.log('[Folders] Update error:', error.message);
          } else {
            console.log('[Folders] Folder updated successfully');
            void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
          }
        });
    },
    [folders, userId, queryClient]
  );

  const deleteFolder = useCallback(
    (id: string) => {
      if (!userId) return;
      const updated = folders.filter((f) => f.id !== id);
      setFolders(updated);
      const updatedSongs = songs.map((s) =>
        s.folderIds.includes(id) ? { ...s, folderIds: s.folderIds.filter((fid) => fid !== id) } : s
      );
      setSongs(updatedSongs);

      console.log('[Folders] Deleting folder from Supabase:', id);
      supabase
        .from('folders')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) {
            console.log('[Folders] Delete error:', error.message);
          } else {
            console.log('[Folders] Folder deleted successfully');
            void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
          }
        });

      const songsToUpdate = songs.filter((s) => s.folderIds.includes(id));
      for (const s of songsToUpdate) {
        const newFolderIds = s.folderIds.filter((fid) => fid !== id);
        supabase
          .from('songs')
          .update({ folder_ids: newFolderIds, updated_at: new Date().toISOString() })
          .eq('id', s.id)
          .eq('user_id', userId)
          .then(({ error }) => {
            if (error) console.log('[Songs] Update folder_ids error:', error.message);
          });
      }

      void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
    },
    [folders, songs, userId, queryClient]
  );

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

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      const updated = { ...profile, ...updates };
      setProfile(updated);
      saveProfileMutation.mutate(updated);
    },
    [profile, saveProfileMutation]
  );

  const setAllVisibility = useCallback(
    (isPublic: boolean) => {
      if (!userId) return;
      const updated = songs.map((s) => ({ ...s, isPublic, updatedAt: Date.now() }));
      setSongs(updated);

      console.log('[Songs] Setting all songs visibility to:', isPublic);
      for (const s of songs) {
        supabase
          .from('songs')
          .update({ is_public: isPublic, updated_at: new Date().toISOString() })
          .eq('id', s.id)
          .eq('user_id', userId)
          .then(({ error }) => {
            if (error) console.log('[Songs] Bulk visibility error for', s.id, ':', error.message);
          });
      }

      const updatedFolders = folders.map((f) => ({ ...f, isPublic }));
      setFolders(updatedFolders);
      for (const f of folders) {
        supabase
          .from('folders')
          .update({ is_public: isPublic })
          .eq('id', f.id)
          .eq('user_id', userId)
          .then(({ error }) => {
            if (error) console.log('[Folders] Bulk visibility error for', f.id, ':', error.message);
          });
      }

      void queryClient.invalidateQueries({ queryKey: ['songs', userId] });
      void queryClient.invalidateQueries({ queryKey: ['folders', userId] });
    },
    [songs, folders, userId, queryClient]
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
    console.log('[Sync] Refreshing from Supabase...');
    setIsRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['songs', userId] }),
        queryClient.invalidateQueries({ queryKey: ['folders', userId] }),
      ]);
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['songs', userId] }),
        queryClient.refetchQueries({ queryKey: ['folders', userId] }),
      ]);
      console.log('[Sync] Refresh complete');
    } catch (err) {
      console.log('[Sync] Refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [userId, queryClient]);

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
    setAllVisibility,
  }), [
    songs, folders, profile, isLoading, isRefreshing,
    addSong, updateSong, deleteSong, importSong, importSongs, importFolderWithSongs,
    addFolder, updateFolder, deleteFolder, updateProfile, getSongsInFolder, getUnfiledSongs,
    syncWithSupabase, setAllVisibility,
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
