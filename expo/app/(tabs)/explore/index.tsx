import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Search, User, ChevronRight, Music } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Colors from '@/constants/colors';
import { supabase } from '@/utils/supabase';
import { getInstrument } from '@/constants/instruments';
import { useAuth } from '@/hooks/useAuthContext';

interface ExploreUser {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  default_instrument?: string;
  song_count?: number;
}

export default function ExploreScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = useCallback((text: string) => {
    setSearch(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(text.trim());
    }, 400);
  }, []);

  const usersQuery = useQuery({
    queryKey: ['explore-users', debouncedSearch],
    queryFn: async () => {
      console.log('[Explore] Searching users:', debouncedSearch);
      if (!debouncedSearch) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .neq('id', user?.id ?? '')
          .limit(30);
        if (error) {
          console.log('[Explore] Error:', error.message);
          throw error;
        }
        const profiles = (data ?? []) as ExploreUser[];
        const withCounts = await addSongCounts(profiles);
        return withCounts;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user?.id ?? '')
        .ilike('username', `%${debouncedSearch}%`)
        .limit(30);

      if (error) {
        console.log('[Explore] Search error:', error.message);
        throw error;
      }
      const profiles = (data ?? []) as ExploreUser[];
      const withCounts = await addSongCounts(profiles);
      return withCounts;
    },
    enabled: true,
  });

  const handleUserPress = useCallback((userId: string, uname: string) => {
    router.push({
      pathname: '/explore-user/[id]',
      params: { id: userId, username: uname },
    });
  }, [router]);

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
        <Music color={Colors.accent} size={16} />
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
    marginTop: 8,
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  list: {
    paddingBottom: 40,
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
