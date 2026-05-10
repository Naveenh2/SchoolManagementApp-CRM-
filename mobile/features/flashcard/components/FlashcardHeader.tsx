import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { fontFamily } from '@core/theme/fonts';

interface FlashcardHeaderProps {
  topicTitle: string;
  progress: number;
  currentIndex: number;
  totalCards: number;
  xpEarned: number;
  onClose?: () => void;
}

export function FlashcardHeader({
  topicTitle,
  progress,
  currentIndex,
  totalCards,
  xpEarned,
  onClose,
}: FlashcardHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topicRow}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeIcon}>×</Text>
        </TouchableOpacity>
        <Text style={styles.topicText} numberOfLines={1}>
          {topicTitle}
        </Text>
        <View style={styles.xpBadge}>
          <Text style={styles.xpIcon}>⚡</Text>
          <Text style={styles.xpText}>{xpEarned} XP</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1} / {totalCards} cards
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '400',
    lineHeight: 24,
  },
  topicText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  xpIcon: {
    fontSize: 12,
  },
  xpText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  progressContainer: {
    marginTop: 4,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22C55E',
    borderRadius: 3,
  },
  progressText: {
    marginTop: 4,
    fontSize: 11,
    color: '#6B7280',
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'right',
  },
});

export default FlashcardHeader;
