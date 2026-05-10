import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/types';
import SearchBar from '../components/SearchBar';
import ResultList from '../components/ResultList';
import { search, SearchResult, SearchType } from '@features/search/api/searchApi';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { useTheme } from '@shared/context/ThemeContext';

const Tab = createMaterialTopTabNavigator();

interface TabContentProps {
  type: SearchType;
  results: SearchResult[];
  loading: boolean;
  onPressItem: (item: SearchResult) => void;
}

const TabContent = memo(({ results, loading, onPressItem }: TabContentProps) => {
  const themeColors = useThemeColors();
  return (
    <View style={[styles.tabContainer, { backgroundColor: themeColors.background }]}>
      <ResultList results={results} loading={loading} onPressItem={onPressItem} />
    </View>
  );
});

TabContent.displayName = 'TabContent';

type SearchScreenRouteProp = RouteProp<RootStackParamList, 'Search'>;

const SearchScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<SearchScreenRouteProp>();
  const themeColors = useThemeColors();
  const { isDark } = useTheme();

  const initialQuery = route.params?.initialQuery || '';
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Record<SearchType, SearchResult[]>>({
    chapters: [],
    notes: [],
    content: [],
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef<string>('');

  const fetchAllResults = useCallback(async (q: string) => {
    const trimmedQuery = q.trim();
    if (!trimmedQuery) {
      setResults({ chapters: [], notes: [], content: [] });
      setLoading(false);
      return;
    }

    if (trimmedQuery === lastQueryRef.current) {
      return;
    }
    lastQueryRef.current = trimmedQuery;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoading(true);
    const currentController = abortControllerRef.current;
    try {
      const signal = currentController?.signal;
      const [chapters, notes, content] = await Promise.all([
        search(trimmedQuery, 'chapters', signal),
        search(trimmedQuery, 'notes', signal),
        search(trimmedQuery, 'content', signal),
      ]);

      if (!currentController?.signal.aborted) {
        setResults({ chapters, notes, content });
        setLoading(false);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('[Search] Error:', error.message);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchAllResults(query);
    }, 300);

    return () => {
      clearTimeout(handler);
      abortControllerRef.current?.abort();
    };
  }, [query, fetchAllResults]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handlePressItem = useCallback((item: SearchResult) => {
    if (!item.topic_id) return;

    navigation.navigate('TopicDetail', {
      title: item.topic_title || item.chapter_title,
      html: item.content_text || item.snippet || '',
      topicIds: [Number(item.topic_id)],
    });
  }, [navigation]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { backgroundColor: themeColors.surface }]}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          onBack={() => navigation.goBack()}
          autoFocus={true}
        />
      </View>

      <Tab.Navigator
        //w  sceneContainerStyle={{ backgroundColor: themeColors.background }}
        screenOptions={{
          tabBarActiveTintColor: themeColors.primary,
          tabBarInactiveTintColor: themeColors.textSecondary,
          tabBarIndicatorStyle: { backgroundColor: themeColors.primary, height: 3 },
          tabBarLabelStyle: {
            fontFamily: fontFamily.nunitoBold,
            fontSize: 13,
            textTransform: 'capitalize'
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
            backgroundColor: themeColors.surface,
            borderBottomWidth: 1,
            borderBottomColor: themeColors.border,
          },
        }}
      >
        {/* eslint-disable-next-line react/no-children-prop */}
        <Tab.Screen name="Chapters" children={() => (
          <TabContent type="chapters" results={results.chapters} loading={loading} onPressItem={handlePressItem} />
        )} />
        {/* eslint-disable-next-line react/no-children-prop */}
        <Tab.Screen name="Notes" children={() => (
          <TabContent type="notes" results={results.notes} loading={loading} onPressItem={handlePressItem} />
        )} />
        {/* eslint-disable-next-line react/no-children-prop */}
        <Tab.Screen name="Content" children={() => (
          <TabContent type="content" results={results.content} loading={loading} onPressItem={handlePressItem} />
        )} />
      </Tab.Navigator>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    zIndex: 10,
  },
  tabContainer: {
    flex: 1,
  },
});

export default SearchScreen;