import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Search, Download, User, Music } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { MOCK_PUBLIC_SONGS, MOCK_USERS } from '@/mocks/explore';
import { useSongs } from '@/hooks/useSongsContext';
import { getInstrument } from '@/constants/instruments';
import { PublicSong } from '@/types/music';

export default function ExploreScreen() {
  const { importSong } = useSongs();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'songs' | 'users'>('songs');

  const filteredSongs = useMemo(() => {
    if (!search.trim()) return MOCK_PUBLIC_SONGS;
    const q = search.toLowerCase();
    return MOCK_PUBLIC_SONGS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return MOCK_USERS;
    const q = search.toLowerCase();
    return MOCK_USERS.filter((u) => u.name.toLowerCase().includes(q));
  }, [search]);

  const handleImport = useCallback(
    (song: PublicSong) => {
      Alert.alert(
        'Import Song',
        `Add "${song.title}" to your library?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Import',
            onPress: () => {
              importSong(song);
              Alert.alert('Done', 'Song added to your library!');
            },
          },
        ]
      );
    },
    [importSong]
  );

  const renderSong = useCallback(
    ({ item }: { item: PublicSong }) => {
      const instrument = getInstrument(item.sourceInstrument);
      const chordCount = item.lines.reduce((acc, l) => acc + l.chords.length, 0);
      return (
        <View style={styles.songCard}>
          <View style={styles.songIconContainer}>
            <Music color={Colors.accent} size={20} />
          </View>
          <View style={styles.songContent}>
            <Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.songArtist} numberOfLines={1}>{item.artist}</Text>
            <View style={styles.songMeta}>
              <Text style={styles.songMetaText}>by {item.ownerName}</Text>
              <View style={styles.dot} />
              <Text style={styles.songMetaText}>{instrument.shortName}</Text>
              <View style={styles.dot} />
              <Text style={styles.songMetaText}>{chordCount} chords</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.importButton}
            onPress={() => handleImport(item)}
            activeOpacity={0.7}
          >
            <Download color={Colors.accent} size={18} />
          </TouchableOpacity>
        </View>
      );
    },
    [handleImport]
  );

  const renderUser = useCallback(
    ({ item }: { item: (typeof MOCK_USERS)[0] }) => {
      const inst = getInstrument(item.instrument);
      return (
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <User color={Colors.primary} size={22} />
          </View>
          <View style={styles.userContent}>
            <Text style={styles.userName}>{item.name}</Text>
            <Text style={styles.userInfo}>
              {inst.shortName} · {item.songCount} public songs
            </Text>
          </View>
        </View>
      );
    },
    []
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Search color={Colors.textMuted} size={18} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search songs or musicians..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabButton, tab === 'songs' && styles.tabButtonActive]}
          onPress={() => setTab('songs')}
        >
          <Text style={[styles.tabText, tab === 'songs' && styles.tabTextActive]}>
            Songs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, tab === 'users' && styles.tabButtonActive]}
          onPress={() => setTab('users')}
        >
          <Text style={[styles.tabText, tab === 'users' && styles.tabTextActive]}>
            Musicians
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'songs' ? (
        <FlatList
          data={filteredSongs}
          renderItem={renderSong}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No public songs found</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUser}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No musicians found</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabButtonActive: {
    backgroundColor: Colors.accentMuted,
    borderColor: Colors.accent,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.accent,
    fontWeight: '600' as const,
  },
  list: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  songCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  songIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  songContent: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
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
  importButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginBottom: 10,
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
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
});
