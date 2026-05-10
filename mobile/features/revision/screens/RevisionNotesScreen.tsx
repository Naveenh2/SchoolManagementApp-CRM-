import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchRevisionNotes, downloadRevisionPdf, RevisionData } from '@features/revision/api/revision.api';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '@navigation/types';
import FilterModal from '@features/revision/components/FilterModal';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

export default function RevisionNotesScreen() {
  const themeColors = useThemeColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<RevisionData | null>(null);
  const [fullData, setFullData] = useState<RevisionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Selection state
  const [selectedBookIds, setSelectedBookIds] = useState<number[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);

  // Modal visibility
  const [isBookModalVisible, setIsBookModalVisible] = useState(false);
  const [isTopicModalVisible, setIsTopicModalVisible] = useState(false);



  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchRevisionNotes({
        bookIds: selectedBookIds,
        topicIds: selectedTopicIds
      });
      setData(res);
      // Store full data on first load to have all options for filters
      setFullData(prev => {
        if (!prev && selectedBookIds.length === 0 && selectedTopicIds.length === 0) {
          return res;
        }
        return prev;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedBookIds, selectedTopicIds]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDownload() {
    try {
      setIsDownloading(true);
      await downloadRevisionPdf({
        bookIds: selectedBookIds,
        topicIds: selectedTopicIds
      });
    } catch (_err) {
      Alert.alert("Error", "Could not export PDF.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
<SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]} edges={['left', 'right', 'bottom']}>
        <View style={[styles.unifiedHeader, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={[styles.iconBoxSmall, { backgroundColor: themeColors.primary + '20' }]}>
            <Ionicons name="book-outline" size={22} color={themeColors.primary} />
          </View>
          <View style={styles.headerContent}>
            <Text style={[styles.headerTitleText, { color: themeColors.text }]}>Revision Notes</Text>
            <Text style={[styles.headerSubtitleText, { color: themeColors.textSecondary }]} numberOfLines={1}>Export study material to PDF</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.headerActionBtn,
              { backgroundColor: themeColors.primary, borderRadius: 12, justifyContent: 'center', alignItems: 'center', width: 48, height: 48 }
            ]}
            onPress={handleDownload}
            disabled={isDownloading || loading}
          >
            {isDownloading ? (
              <ActivityIndicator color={themeColors.background} size="small" />
            ) : (
              <MaterialIcons name="file-download" size={24} color={themeColors.background} />
            )}
          </TouchableOpacity>
        </View>
        <View style={[styles.content, { backgroundColor: themeColors.background }]}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={themeColors.primary} />
              <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>Loading revision notes...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={loadData} style={styles.retryButton}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : data ? (
            <ScrollView
              style={styles.viewerContainer}
              refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.headerSection}>
                <View style={styles.badgeRow}>
                  <TouchableOpacity 
                    onPress={() => setIsBookModalVisible(true)}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.badge, 
                      { backgroundColor: themeColors.primary + '10', borderColor: themeColors.primary + '30' },
                      selectedBookIds.length > 0 && { backgroundColor: themeColors.primary + '20', borderColor: themeColors.primary }
                    ]}>
                      <View style={[styles.dotPurple, { backgroundColor: themeColors.primary }]} />
                      <Text style={[
                        styles.badgeText,
                        selectedBookIds.length > 0 ? { color: themeColors.primary } : { color: themeColors.textSecondary }
                      ]}>
                        {selectedBookIds.length === 0 
                          ? 'please select books' 
                          : `${selectedBookIds.length} book${selectedBookIds.length > 1 ? 's' : ''} selected`}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => setIsTopicModalVisible(true)}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.badge, 
                      { backgroundColor: themeColors.info + '10', borderColor: themeColors.info + '30' },
                      selectedTopicIds.length > 0 && { backgroundColor: themeColors.info + '20', borderColor: themeColors.info }
                    ]}>
                      <View style={[styles.dotBlue, { backgroundColor: themeColors.info }]} />
                      <Text style={[
                        styles.badgeText,
                        selectedTopicIds.length > 0 ? { color: themeColors.info } : { color: themeColors.textSecondary }
                      ]}>
                        {selectedTopicIds.length === 0 
                          ? 'Please Select Topics' 
                          : `${selectedTopicIds.length} topic${selectedTopicIds.length > 1 ? 's' : ''} selected`}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Reset Selection Button - Below the badges */}
                {(selectedBookIds.length > 0 || selectedTopicIds.length > 0) && (
                  <TouchableOpacity 
                    onPress={() => {
                      setSelectedBookIds([]);
                      setSelectedTopicIds([]);
                    }}
                    activeOpacity={0.7}
                    style={styles.resetButton}
                  >
                    <MaterialIcons name="refresh" size={16} color="#EF4444" />
                    <Text style={[styles.resetButtonText, { color: '#EF4444' }]}>Reset Selection</Text>
                  </TouchableOpacity>
                )}
                {selectedTopicIds.length === 0 ? (
                  <View style={styles.emptyStateContainer}>
                    <View style={[styles.searchBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                      <MaterialIcons name="search" size={32} color={themeColors.textSecondary} />
                      <Text style={[styles.noTopicsText, { color: themeColors.text }]}>No topics selected</Text>
                    </View>
                    <Text style={[styles.instructionText, { color: themeColors.textSecondary }]}>
                      No topics selected please select chapters to view revision notes
                    </Text>
                  </View>
                ) : data.books.length > 0 ? (
                  <View style={styles.contentSection}>
                    <Text style={[styles.studentGreeting, { color: themeColors.text }]}>Hello, {data.studentName}!</Text>
                    <Text style={[styles.dateInfo, { color: themeColors.textSecondary }]}>Notes from {data.date}</Text>
                    {data.books.map((book, bIdx) => (
                      <View key={`book-${bIdx}`} style={styles.bookCategory}>
                        <Text style={[styles.bookCategoryTitle, { color: themeColors.text }]}>{book.title}</Text>
                        {book.topics.map((topic, tIdx) => (
                          <TouchableOpacity
                            key={`topic-${tIdx}`}
                            style={[styles.topicCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border, shadowColor: themeColors.shadow }]}
                            onPress={() => navigation.navigate('TopicDetail', {
                              title: topic.title,
                              html: topic.pages.map(p => p.html).join(''),
                              topicIds: [topic.id]
                            })}
                          >
                            <View style={styles.topicCardContent}>
                              <View style={styles.topicHeaderInfo}>
                                <Text style={[styles.topicName, { color: themeColors.text }]}>{topic.title}</Text>
                                <Text style={[styles.topicSubtitle, { color: themeColors.textSecondary }]}>Click to view detailed notes</Text>
                              </View>
                              <View style={[styles.topicActionBtn, { backgroundColor: themeColors.primary }]}>
                                <MaterialIcons name="chevron-right" size={24} color={themeColors.white} />
                              </View>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.instructionSection}>
                    <Text style={[styles.instructionTitle, { color: themeColors.textSecondary }]}>
                      No topics found for the selected filters. Please adjust your selection.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.emptyStateCard}>
              <Text style={styles.emptyIcon}>📚</Text>
              <Text style={[styles.emptyStateTitle, { color: themeColors.text }]}>Ready to study!</Text>
              <Text style={[styles.emptyStateSub, { color: themeColors.textSecondary }]}>
                Your revision notes will appear here. Use the PDF export above.
              </Text>
            </View>
          )}
        </View>
        <View style={styles.bottomSpacer} />
        {fullData && (
          <>
            <FilterModal
              visible={isBookModalVisible}
              onClose={() => setIsBookModalVisible(false)}
              title="Filter by Books"
              options={fullData.books.map(b => ({ id: b.id, title: b.title }))}
              initialSelectedIds={selectedBookIds}
              onApply={(ids) => {
                setSelectedBookIds(ids);
                setSelectedTopicIds([]);
              }}
            />
            <FilterModal
              visible={isTopicModalVisible}
              onClose={() => setIsTopicModalVisible(false)}
              title="Filter by Chapters"
              options={selectedBookIds.length === 0
                ? []
                : fullData.books
                    .filter(b => selectedBookIds.includes(b.id))
                    .flatMap(b => b.topics.map(t => ({ id: t.id, title: t.title })))}
              initialSelectedIds={selectedTopicIds}
              onApply={(ids) => setSelectedTopicIds(ids)}
            />
          </>
        )}
      </SafeAreaView>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  unifiedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: '#F9F8FF',
    borderBottomWidth: 1,
    borderColor: '#EDE9FE',
  },
  iconBoxSmall: {
    width: 40,
    height: 40,
    backgroundColor: '#F3E8FF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitleText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 18,
    color: '#1F2937',
  },
  headerSubtitleText: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    color: '#6B7280',
  },
  headerActionBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  content: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  bottomSpacer: {
    height: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    marginBottom: 24,
    gap: 8,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    flexShrink: 1,
  },
  purpleBadge: {
    backgroundColor: '#FAF5FF',
    borderColor: '#E9D5FF',
  },
  blueBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#DBEAFE',
  },
  dotPurple: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#A855F7',
    marginRight: 8,
  },
  dotBlue: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3B82F6',
    marginRight: 8,
  },
  badgeText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
    color: '#374151',
  },
  selectedBadge: {
    backgroundColor: '#F3E5F5',
    borderColor: '#BA68C8',
    shadowColor: '#AB47BC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedBadgeText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 13,
    color: '#4A148C',
  },
  unselectedBadgeText: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 13,
    color: '#6B7280',
  },
  instructionSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  instructionTitle: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  contentSection: {
    paddingHorizontal: 20,
  },
  studentGreeting: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 18,
    color: '#000000',
    marginBottom: 4,
  },
  dateInfo: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 14,
    color: '#000000',
    marginBottom: 24,
  },
  bookCategory: {
    marginBottom: 24,
  },
  bookCategoryTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14,
    color: '#000000',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    paddingLeft: 4,
  },
  topicCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE9FE',
    shadowColor: '#8b3dff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  topicCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topicHeaderInfo: {
    flex: 1,
    marginRight: 12,
  },
  topicName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 17,
    color: '#000000',
    marginBottom: 4,
  },
  topicSubtitle: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: '#000000',
  },
  topicActionBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#8b3dff',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#8b3dff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#8b3dff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: '#fff',
  },
  viewerContainer: {
    flex: 1,
  },
  headerSection: {
    padding: 20,
  },
  emptyStateCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 20,
    color: '#1F2937',
    marginBottom: 8,
  },
  emptyStateSub: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 100,
    backgroundColor: 'transparent',
    marginTop: 8,
  },
  resetButtonText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  noTopicsText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 16,
  },
  instructionText: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
