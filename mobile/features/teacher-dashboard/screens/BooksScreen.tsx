/**
 * BooksScreen — Teacher/Principal read-only content browser
 * 
 * Redesigned to match the web /[role]/contentManagement flow:
 * 1. Accordion-based Class & Subject selection (matches web sidebar)
 * 2. Detailed Textbook browser (matches web content area)
 */

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import {
  fetchBooks,
  type ClassSubjectBooks,
  type BookItem,
  type BookChapter,
} from '../api/teacher-dashboard.api';

// ── Topic row ─────────────────────────────────────────────────────────────────
function TopicRow({ topic, themeColors }: {
  topic: { id: number; title: string; pageCount: number; publishedPageCount: number };
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const allPublished = topic.publishedPageCount === topic.pageCount && topic.pageCount > 0;
  return (
    <View style={[topicStyles.row, { borderBottomColor: themeColors.border }]}>
      <View style={[topicStyles.dot, { backgroundColor: allPublished ? '#10B981' : '#F59E0B' }]} />
      <Text style={[topicStyles.title, { color: themeColors.text }]} numberOfLines={2}>{topic.title}</Text>
      <Text style={[topicStyles.pages, { color: themeColors.textSecondary }]}>
        {topic.publishedPageCount}/{topic.pageCount} pages
      </Text>
    </View>
  );
}

const topicStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, gap: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  title: { flex: 1, fontSize: 13, fontFamily: fontFamily.nunitoRegular },
  pages: { fontSize: 11, fontFamily: fontFamily.nunitoSemiBold, flexShrink: 0 },
});

// ── Chapter accordion ─────────────────────────────────────────────────────────
function ChapterAccordion({ chapter, themeColors }: {
  chapter: BookChapter;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const [open, setOpen] = useState(false);
  const totalPages = chapter.topics.reduce((a, t) => a + t.pageCount, 0);
  const publishedPages = chapter.topics.reduce((a, t) => a + t.publishedPageCount, 0);

  return (
    <View>
      <TouchableOpacity
        style={[chStyles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}
        onPress={() => setOpen(p => !p)}
        activeOpacity={0.7}
      >
        <MaterialIcons name={open ? 'keyboard-arrow-down' : 'keyboard-arrow-right'} size={18} color={themeColors.textSecondary} />
        <Text style={[chStyles.title, { color: themeColors.text }]} numberOfLines={1}>{chapter.title}</Text>
        <Text style={[chStyles.meta, { color: themeColors.textSecondary }]}>
          {chapter.topics.length} topics · {publishedPages}/{totalPages} pages
        </Text>
      </TouchableOpacity>
      {open && chapter.topics.map(topic => <TopicRow key={topic.id} topic={topic} themeColors={themeColors} />)}
    </View>
  );
}

const chStyles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  title: { flex: 1, fontSize: 13, fontFamily: fontFamily.nunitoSemiBold },
  meta: { fontSize: 11, fontFamily: fontFamily.nunitoRegular, flexShrink: 0 },
});

// ── Book card ─────────────────────────────────────────────────────────────────
function BookCard({ book, themeColors }: {
  book: BookItem;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[bookStyles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <TouchableOpacity style={bookStyles.header} onPress={() => setOpen(p => !p)} activeOpacity={0.7}>
        {book.thumbnailUrl ? (
          <Image 
            source={{ uri: book.thumbnailUrl }} 
            style={bookStyles.thumb} 
            resizeMode="cover" 
            accessibilityLabel={`Thumbnail for ${book.title}`}
            alt={book.title}
          />
        ) : (
          <View style={[bookStyles.thumbPlaceholder, { backgroundColor: '#7C3AED20' }]}>
            <MaterialIcons name="menu-book" size={22} color="#7C3AED" />
          </View>
        )}
        <View style={bookStyles.bookInfo}>
          <Text style={[bookStyles.bookTitle, { color: themeColors.text }]} numberOfLines={2}>{book.title}</Text>
          <Text style={[bookStyles.bookMeta, { color: themeColors.textSecondary }]}>
            {book.totalChapters} chapters · {book.totalTopics} topics · {book.totalPages} pages
          </Text>
        </View>
        <MaterialIcons name={open ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} size={20} color={themeColors.textSecondary} />
      </TouchableOpacity>
      {open && (
        <View style={[bookStyles.chaptersContainer, { borderTopColor: themeColors.border }]}>
          {book.chapters.length === 0 ? (
            <Text style={[bookStyles.emptyText, { color: themeColors.textSecondary }]}>No chapters available.</Text>
          ) : (
            book.chapters.map(ch => <ChapterAccordion key={ch.id} chapter={ch} themeColors={themeColors} />)
          )}
        </View>
      )}
    </View>
  );
}

const bookStyles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  thumb: { width: 52, height: 68, borderRadius: 6, flexShrink: 0 },
  thumbPlaceholder: { width: 52, height: 68, borderRadius: 6, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  bookInfo: { flex: 1 },
  bookTitle: { fontSize: 14, fontFamily: fontFamily.nunitoBold, lineHeight: 20 },
  bookMeta: { fontSize: 11, fontFamily: fontFamily.nunitoRegular, marginTop: 3 },
  chaptersContainer: { borderTopWidth: StyleSheet.hairlineWidth },
  emptyText: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, textAlign: 'center', padding: 16 },
});

// ── Class Group Accordion (Matching Web Sidebar) ──────────────────────────────
function ClassAccordion({ 
  className, 
  subjects, 
  themeColors, 
  onSelect 
}: { 
  className: string; 
  subjects: ClassSubjectBooks[]; 
  themeColors: ReturnType<typeof useThemeColors>;
  onSelect: (cs: ClassSubjectBooks) => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <View style={classStyles.container}>
      <TouchableOpacity 
        style={[classStyles.header, { borderBottomColor: themeColors.border }]} 
        onPress={() => setOpen(p => !p)}
      >
        <Text style={[classStyles.title, { color: themeColors.text }]}>{className}</Text>
        <MaterialIcons name={open ? 'keyboard-arrow-down' : 'keyboard-arrow-up'} size={20} color={themeColors.textSecondary} />
      </TouchableOpacity>

      {open && (
        <View style={classStyles.list}>
          {subjects.map((cs) => (
            <TouchableOpacity 
              key={cs.classSubjectId} 
              style={classStyles.item}
              onPress={() => onSelect(cs)}
            >
              <View style={classStyles.itemInfo}>
                <Text style={[classStyles.subjectName, { color: themeColors.text }]}>{cs.subjectName}</Text>
                <Text style={[classStyles.boardName, { color: themeColors.textSecondary }]}>{cs.boardName}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const classStyles = StyleSheet.create({
  container: { marginBottom: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 15, fontFamily: fontFamily.nunitoBold },
  list: { paddingLeft: 12 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.05)' },
  itemInfo: { flex: 1, gap: 2 },
  subjectName: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold },
  boardName: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
});

export default function BooksScreen() {
  const themeColors = useThemeColors();
  const [classSubjects, setClassSubjects] = useState<ClassSubjectBooks[]>([]);
  const [selectedCS, setSelectedCS] = useState<ClassSubjectBooks | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchBooks();
      setClassSubjects(data.classSubjects);
    } catch {
      console.error('Failed to load books.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const groupedData = useMemo(() => {
    const filtered = search.trim() === '' 
      ? classSubjects 
      : classSubjects.filter(cs => 
          cs.subjectName.toLowerCase().includes(search.toLowerCase()) || 
          cs.className.toLowerCase().includes(search.toLowerCase())
        );

    const groups: Record<string, ClassSubjectBooks[]> = {};
    filtered.forEach(cs => {
      const name = cs.className.includes('th') ? cs.className : `${cs.className}th`;
      if (!groups[name]) groups[name] = [];
      groups[name].push(cs);
    });
    return groups;
  }, [classSubjects, search]);

  if (loading && classSubjects.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  // ── VIEW 2: Detailed Textbooks ──
  if (selectedCS) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
        <View style={[styles.detailHeader, { borderBottomColor: themeColors.border }]}>
          <TouchableOpacity onPress={() => setSelectedCS(null)} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color={themeColors.text} />
          </TouchableOpacity>
          <View style={styles.detailTitleBox}>
            <Text style={[styles.detailTitle, { color: themeColors.text }]} numberOfLines={1}>
              {selectedCS.subjectName}
            </Text>
            <Text style={[styles.detailSubtitle, { color: themeColors.textSecondary }]}>
              Class {selectedCS.className} · {selectedCS.boardName}
            </Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {selectedCS.books.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialIcons name="menu-book" size={48} color={themeColors.textSecondary + '40'} />
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>No books assigned yet.</Text>
            </View>
          ) : (
            selectedCS.books.map(book => <BookCard key={book.id} book={book} themeColors={themeColors} />)
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── VIEW 1: Subject Selection (Matches Web Sidebar Accordion) ──
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <View style={styles.searchContainer}>
        <View style={[styles.searchBox, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <MaterialIcons name="search" size={20} color={themeColors.textSecondary} />
          <TextInput
            placeholder="Search class or subject"
            placeholderTextColor={themeColors.textSecondary}
            style={[styles.searchInput, { color: themeColors.text }]}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <MaterialIcons name="cancel" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { flexGrow: 1 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" colors={['#7C3AED']} />}
      >
        {Object.keys(groupedData).length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="menu-book" size={64} color={themeColors.textSecondary + '30'} />
            <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
              {search ? 'No matches found' : 'Select a class and subject from the sidebar to view textbooks.'}
            </Text>
          </View>
        ) : (
          <View style={styles.subjectList}>
            {Object.entries(groupedData).map(([className, subjects]) => (
              <ClassAccordion 
                key={className} 
                className={className} 
                subjects={subjects} 
                themeColors={themeColors} 
                onSelect={setSelectedCS} 
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 32 },
  // Detail Header
  detailHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  detailTitleBox: { flex: 1 },
  detailTitle: { fontSize: 18, fontFamily: fontFamily.nunitoBold },
  detailSubtitle: { fontSize: 12, fontFamily: fontFamily.nunitoRegular },
  // Search
  searchContainer: { padding: 16, paddingBottom: 8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 48, borderRadius: 12, borderWidth: 1, gap: 10 },
  searchInput: { flex: 1, fontSize: 14, fontFamily: fontFamily.nunitoRegular },
  // Subject List
  subjectList: { gap: 4 },
  // Empty State
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 80 },
  emptyText: { fontSize: 15, fontFamily: fontFamily.nunitoSemiBold, color: '#9CA3AF', textAlign: 'center', maxWidth: '80%', lineHeight: 22 },
});
