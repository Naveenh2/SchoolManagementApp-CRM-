import React, { useCallback, memo } from 'react';
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import RenderHTML from 'react-native-render-html';
import { SearchResult } from '@features/search/api/searchApi';
import { fontFamily } from '@core/theme/fonts';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  results: SearchResult[];
  loading: boolean;
  onPressItem: (item: SearchResult) => void;
}

const ResultsList: React.FC<Props> = ({ results, loading, onPressItem }) => {
  const { width } = useWindowDimensions();
  const themeColors = useThemeColors();

  const handlePress = useCallback((item: SearchResult) => {
    onPressItem?.(item);
  }, [onPressItem]);

  const renderItem = useCallback(({ item }: { item: SearchResult }) => (
    <TouchableOpacity 
      style={[styles.itemCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border, shadowColor: themeColors.shadow }]} 
      onPress={() => handlePress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardContent} pointerEvents="none">
        <View style={styles.itemHeader}>
          <Text style={[styles.topicTitle, { color: themeColors.text }]}>{item.topic_title}</Text>
          <Text style={[styles.chapterTitle, { color: themeColors.textSecondary }]}>{item.chapter_title}</Text>
        </View>
        <View style={styles.snippetContainer}>
          <RenderHTML
            contentWidth={width - 100}
            source={{ html: item.snippet }}
            tagsStyles={{
              mark: {
                backgroundColor: themeColors.success + '40', // light transparent overlay
                color: themeColors.text,
                fontWeight: '600',
              },
              body: {
                fontFamily: fontFamily.nunitoRegular,
                fontSize: 14,
                color: themeColors.text,
                lineHeight: 20,
              },
            }}
          />
        </View>
      </View>
      <View style={styles.rightChevron}>
        <MaterialIcons name="chevron-right" size={24} color={themeColors.textSecondary} />
      </View>
    </TouchableOpacity>
  ), [handlePress, width, themeColors]);

  if (loading && results.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={themeColors.primary} />
      </View>
    );
  }

  if (!loading && results.length === 0) {
    return (
      <View style={styles.center}>
        <MaterialIcons name="search-off" size={64} color={themeColors.textMuted} />
        <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>No results found</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={results}
      keyExtractor={(item) => `${item.type}-${item.topic_id}-${item.page_id}`}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      ListFooterComponent={loading ? <ActivityIndicator style={{ marginVertical: 20 }} color={themeColors.primary} /> : null}
    />
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 16,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  itemCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  itemHeader: {
    marginBottom: 8,
  },
  topicTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 17,
    marginBottom: 2,
  },
  chapterTitle: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  snippetContainer: {
    marginTop: 4,
  },
  rightChevron: {
    marginLeft: 12,
  },
});

export default memo(ResultsList);