import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
  RefreshControl,
} from 'react-native';
import { Search, User, ChevronRight, Music, TrendingUp, Users, Download } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Colors from '@/constants/colors';
import { supabase } from '@/utils/supabase';
import { getInstrument } from '@/constants/instruments';
import { useAuth } from '@/hooks/useAuthContext';
import { useSongs } from '@/hooks/useSongsContext';
import { Song, LyricLine } from '@/types/music';

type TabKey = 'songs' | 'accounts';

interface ExploreUser {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  default_instrument?: string;
  song_count?: number;
}

interface PopularSong {
  title: string;
  artist: string;
  source_instrument: string;
  lines: LyricLine[];
  import_count: number;
  original_id: string;
  owner_username: string;
}

export default function ExploreScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { importSong, songs: localSongs, deleteSong } = useSongs();
  const [activeTab, setActiveTab] = useState<TabKey>('songs');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabIndicator = useRef(new Animated.Value(0)).current;

  const switchTab = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    Animated.spring(tabIndicator, {
      toValue: tab === 'songs' ? 0 : 1,
      useNativeDriver: true,
      tension: 300,
      friction: 30,
    }).start();
  }, [tabIndicator]);

  const handleSearchChange = useCallback((text: string) => {
    setSearch(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(text.trim());
    }, 400);
  }, []);

  const popularSongsQuery = useQuery({
    queryKey: ['popular-songs'],
    queryFn: async () => {
      console.log('[Explore] Fetching popular songs...');
      const { data: allSongs, error } = await supabase
        .from('songs')
        .select('id, title, artist, source_instrument, lines, user_id')
        .eq('is_public', true);

      if (error) {
        console.log('[Explore] Popular songs error:', error.message);
        throw error;
      }

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username');

      const profileMap = new Map<string, string>();
      (profiles ?? []).forEach((p: { id: string; username: string }) => {
        profileMap.set(p.id, p.username);
      });

      const songMap = new Map<string, {
        title: string;
        artist: string;
        source_instrument: string;
        lines: LyricLine[];
        count: number;
        original_id: string;
        owner_username: string;
        user_ids: Set<string>;
      }>();

      for (const song of (allSongs ?? [])) {
        const key = `${(song.title ?? '').toLowerCase()}|||${(song.artist ?? '').toLowerCase()}`;
        const existing = songMap.get(key);
        if (existing) {
          existing.user_ids.add(song.user_id);
          existing.count = existing.user_ids.size;
        } else {
          songMap.set(key, {
            title: song.title,
            artist: song.artist,
            source_instrument: song.source_instrument,
            lines: song.lines ?? [],
            count: 1,
            original_id: song.id,
            owner_username: profileMap.get(song.user_id) ?? 'Onbekend',
            user_ids: new Set([song.user_id]),
          });
        }
      }

      const popular: PopularSong[] = Array.from(songMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
        .map((s) => ({
          title: s.title,
          artist: s.artist,
          source_instrument: s.source_instrument,
          lines: s.lines,
          import_count: s.count,
          original_id: s.original_id,
          owner_username: s.owner_username,
        }));

      console.log('[Explore] Popular songs found:', popular.length);
      return popular;
    },
  });

  const usersQuery = useQuery({
    queryKey: ['explore-users', debouncedSearch],
    queryFn: async () => {
      console.log('[Explore] Searching users:', debouncedSearch);
      let query = supabase
        .from('profiles')
        .select('*')
        .neq('id', user?.id ?? '')
        .limit(30);

      if (debouncedSearch) {
        query = query.ilike('username', `%${debouncedSearch}%`);
      }

      const { data, error } = await query;
      if (error) {
        console.log('[Explore] Error:', error.message);
        throw error;
      }
      const profiles = (data ?? []) as ExploreUser[];
      return addSongCounts(profiles);
    },
    enabled: true,
  });

  const handleUserPress = useCallback((userId: string, uname: string) => {
    router.push({
      pathname: '/explore-user/[id]',
      params: { id: userId, username: uname },
    });
  }, [router]);

  const findDuplicateSong = useCallback((title: string): Song | null => {
    return localSongs.find((ls) => ls.title.toLowerCase() === title.toLowerCase()) ?? null;
  }, [localSongs]);

  const handleImportPopularSong = useCallback((song: PopularSong) => {
    const makeSong = (): Song => ({
      id: song.original_id,
      title: song.title,
      artist: song.artist,
      sourceInstrument: song.source_instrument,
      lines: song.lines ?? [],
      folderIds: [],
      isPublic: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const duplicate = findDuplicateSong(song.title);

    if (duplicate) {
      Alert.alert(
        'Nummer al geïmporteerd',
        `Je hebt "${song.title}" al in je library. Wat wil je doen?`,
        [
          {
            text: 'Importeer & verwijder oude',
            onPress: () => {
              deleteSong(duplicate.id);
              importSong(makeSong());
              Alert.alert('Gelukt', 'Oud nummer verwijderd en opnieuw geïmporteerd!');
            },
          },
          {
            text: 'Importeer & behoud oude',
            onPress: () => {
              importSong(makeSong());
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
      `"${song.title}" van ${song.artist} toevoegen aan je library?`,
      [
        { text: 'Annuleer', style: 'cancel' },
        {
          text: 'Importeer',
          onPress: () => {
            importSong(makeSong());
            Alert.alert('Gelukt', 'Nummer toegevoegd aan je library!');
          },
        },
      ]
    );
  }, [importSong, findDuplicateSong, deleteSong]);

  const renderPopularSong = useCallback(
    ({ item, index }: { item: PopularSong; index: number }) => {
      const instrument = getInstrument(item.source_instrument);
      return (
        <TouchableOpacity
          style={styles.songCard}
          onPress={() => handleImportPopularSong(item)}
          activeOpacity={0.7}
          testID={`popular-song-${index}`}
        >
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>{index + 1}</Text>
          </View>
          <View style={styles.songContent}>
            <Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.songArtist} numberOfLines={1}>{item.artist}</Text>
            <View style={styles.songMeta}>
              <Text style={styles.songMetaText}>{instrument.shortName}</Text>
              <View style={styles.dot} />
              <Text style={styles.songMetaText}>door {item.owner_username}</Text>
            </View>
          </View>
          <View style={styles.importCountBadge}>
            <Users color={Colors.accent} size={12} />
            <Text style={styles.importCountText}>{item.import_count}</Text>
          </View>
          <TouchableOpacity
            style={styles.importBtn}
            onPress={() => handleImportPopularSong(item)}
            activeOpacity={0.7}
          >
            <Download color={Colors.accent} size={16} />
          </TouchableOpacity>
        </TouchableOpacity>
      );
    },
    [handleImportPopularSong]
  );

  const renderUser = useCallback(
    ({ item }: { item: ExploreUser }) => {
      const instrument = item.default_instrument ? getInstrument(item.default_instrument) : null;
      return (
        <TouchableOpacity
          style={styles.userCard}
          onPress={() => handleUserPress(item.id, item.username)}
          activeOpacity={0.7}
          testID={`explore-user-${item.id}`}
        >
          <View style={styles.userAvatar}>
            <User color={Colors.primary} size={22} />
          </View>
          <View style={styles.userContent}>
            <Text style={styles.userName}>{item.username}</Text>
            <Text style={styles.userInfo}>
              {item.first_name} {item.last_name}
              {instrument ? ` · ${instrument.shortName}` : ''}
              {item.song_count != null ? ` · ${item.song_count} songs` : ''}
            </Text>
          </View>
          <ChevronRight color={Colors.textMuted} size={18} />
        </TouchableOpacity>
      );
    },
    [handleUserPress]
  );

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'songs' && styles.tabActive]}
          onPress={() => switchTab('songs')}
          activeOpacity={0.7}
        >
          <TrendingUp color={activeTab === 'songs' ? Colors.primary : Colors.textMuted} size={16} />
          <Text style={[styles.tabText, activeTab === 'songs' && styles.tabTextActive]}>Songs</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'accounts' && styles.tabActive]}
          onPress={() => switchTab('accounts')}
          activeOpacity={0.7}
        >
          <Users color={activeTab === 'accounts' ? Colors.primary : Colors.textMuted} size={16} />
          <Text style={[styles.tabText, activeTab === 'accounts' && styles.tabTextActive]}>Accounts</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'songs' ? (
        <View style={styles.tabContent}>
          <View style={styles.sectionHeader}>
            <TrendingUp color={Colors.accent} size={16} />
            <Text style={styles.sectionTitle}>Top 10 populairste nummers</Text>
          </View>

          {popularSongsQuery.isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={popularSongsQuery.data ?? []}
              renderItem={renderPopularSong}
              keyExtractor={(item, index) => `${item.original_id}-${index}`}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={popularSongsQuery.isRefetching}
                  onRefresh={() => popularSongsQuery.refetch()}
                  tintColor={Colors.primary}
                  colors={[Colors.primary]}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Music color={Colors.textMuted} size={40} />
                  <Text style={styles.emptyText}>Nog geen nummers beschikbaar</Text>
                </View>
              }
            />
          )}
        </View>
      ) : (
        <View style={styles.tabContent}>
          <View style={styles.searchContainer}>
            <Search color={Colors.textMuted} size={18} />
            <TextInput
              style={styles.searchInput}
              placeholder="Zoek op gebruikersnaam..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={handleSearchChange}
              autoCapitalize="none"
              autoCorrect={false}
              testID="explore-search-input"
            />
          </View>

          <View style={styles.sectionHeader}>
            <Users color={Colors.accent} size={16} />
            <Text style={styles.sectionTitle}>
              {debouncedSearch ? 'Zoekresultaten' : 'Musicians'}
            </Text>
          </View>

          {usersQuery.isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={usersQuery.data ?? []}
              renderItem={renderUser}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={usersQuery.isRefetching}
                  onRefresh={() => usersQuery.refetch()}
                  tintColor={Colors.primary}
                  colors={[Colors.primary]}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <User color={Colors.textMuted} size={40} />
                  <Text style={styles.emptyText}>
                    {debouncedSearch
                      ? 'Geen gebruikers gevonden'
                      : 'Geen andere gebruikers beschikbaar'}
                  </Text>
                </View>
              }
            />
          )}
        </View>
      )}
    </View>
  );
}

async function addSongCounts(profiles: ExploreUser[]): Promise<ExploreUser[]> {
  if (profiles.length === 0) return profiles;
  const ids = profiles.map((p) => p.id);
  try {
    const results = await Promise.all(
      ids.map((id) =>
        supabase
          .from('songs')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', id)
      )
    );
    return profiles.map((p, i) => ({
      ...p,
      song_count: results[i].count ?? 0,
    }));
  } catch {
    console.log('[Explore] Error counting songs');
    return profiles;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 11,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.card,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  tabContent: {
    flex: 1,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  list: {
    paddingBottom: 40,
  },
  songCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.primary,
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
  songMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  songMetaText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 5,
  },
  importCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accentMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    marginRight: 8,
  },
  importCountText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
  importBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userCard: {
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
  userAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userContent: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 3,
  },
  userInfo: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
});
