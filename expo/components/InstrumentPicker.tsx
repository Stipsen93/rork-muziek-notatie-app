import React from 'react';
import { Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';
import { INSTRUMENTS } from '@/constants/instruments';

interface InstrumentPickerProps {
  selected: string;
  onSelect: (key: string) => void;
  compact?: boolean;
}

function InstrumentPickerInner({ selected, onSelect, compact }: InstrumentPickerProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
    >
      {INSTRUMENTS.map((inst) => {
        const isActive = inst.key === selected;
        return (
          <TouchableOpacity
            key={inst.key}
            style={[
              styles.pill,
              isActive && styles.pillActive,
              compact && styles.pillCompact,
            ]}
            onPress={() => onSelect(inst.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.pillText,
                isActive && styles.pillTextActive,
                compact && styles.pillTextCompact,
              ]}
              numberOfLines={1}
            >
              {inst.shortName}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export const InstrumentPicker = React.memo(InstrumentPickerInner);

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  pillCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  pillTextActive: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  pillTextCompact: {
    fontSize: 12,
  },
});
