import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Music, ChevronRight, Globe, Lock } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { Song } from '@/types/music';
import { getInstrument } from '@/constants/instruments';
import { formatDate } from '@/utils/helpers';
import { useLanguage } from '@/hooks/useLanguageContext';

interface SongCardProps {
  song: Song;
  onPress: () => void;
  showFolder?: boolean;
  folderName?: string;
  subtitle?: string;
}

function SongCardInner({ song, onPress, showFolder, folderName, subtitle }: SongCardProps) {
  const instrument = getInstrument(song.sourceInstrument);
  const { t } = useLanguage();
  const lineCount = song.lines.filter((l) => l.text.trim()).length;
  const chordCount = song.lines.reduce((acc, l) => acc + l.chords.length, 0);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
      testID={`song-card-${song.id}`}
    >
      <View style={styles.iconContainer}>
        <Music color={Colors.primary} size={20} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{song.title}</Text>
        <Text style={styles.artist} numberOfLines={1}>
          {subtitle ?? song.artist}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.metaText}>{instrument.shortName}</Text>
          <View style={styles.dot} />
          <Text style={styles.metaText}>{lineCount} {t.lines}</Text>
          <View style={styles.dot} />
          <Text style={styles.metaText}>{chordCount} {t.chords}</Text>
          {showFolder && folderName ? (
            <>
              <View style={styles.dot} />
              <Text style={styles.metaText}>{folderName}</Text>
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.right}>
        <View style={styles.dateRow}>
          {song.isPublic ? (
            <Globe color={Colors.success} size={12} />
          ) : (
            <Lock color={Colors.textMuted} size={12} />
          )}
          <Text style={styles.date}>{formatDate(song.updatedAt)}</Text>
        </View>
        <ChevronRight color={Colors.textMuted} size={16} />
      </View>
    </TouchableOpacity>
  );
}

export const SongCard = React.memo(SongCardInner);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  artist: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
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
  right: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 42,
    marginLeft: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  date: {
    fontSize: 11,
    color: Colors.textMuted,
  },
});
