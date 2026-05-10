import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { Calendar as RNCalendar, type DateData } from 'react-native-calendars';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { fetchCalendarRevisions } from '@features/calendar/api/calendar.api';
import {
  CalendarLegend,
  EventCard,
  RescheduleModal,
  EventDetailModal,
} from '@features/calendar/components';
import type {
  RevisionEvent,
  EventType,
  CalendarApiRevision,
  MarkedDates,
} from '@features/calendar/types/calendar.types';
import type { RootStackParamList } from '@navigation/types';
import { useThemeColors } from '@core/hooks/useThemeColors';

// react-native-calendars does not ship proper TS types for all props
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Calendar = RNCalendar as any;

const EVENT_COLORS: Record<EventType, string> = {
  completed: '#22c55e',
  today: '#facc15',
  overdue: '#ef4444',
  upcoming: '#3b82f6',
};

// ---------------- DATE ----------------
const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// ---------------- BUILD EVENTS ----------------
const buildCalendarEvents = (data: CalendarApiRevision[]): RevisionEvent[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return data.flatMap((rev) => {
    const lastDate = new Date(rev.last_revision_at);
    lastDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(rev.next_revision_at);
    nextDate.setHours(0, 0, 0, 0);

    const events: RevisionEvent[] = [];

    events.push({
      id: `${rev.id}-completed`,
      title: rev.topic.title,
      date: formatLocalDate(lastDate),
      topicId: rev.topic_id,
      chapterId: rev.topic.chapter_id,
      revision_id: rev.id,
      postponed_counter: rev.postponed_counter,
      type: 'completed',
    });

    if (nextDate < today) {
      events.push({
        id: `${rev.id}-overdue`,
        title: `${rev.topic.title} (Overdue)`,
        date: formatLocalDate(today),
        topicId: rev.topic_id,
        chapterId: rev.topic.chapter_id,
        revision_id: rev.id,
        postponed_counter: rev.postponed_counter,
        type: 'overdue',
      });
    } else if (nextDate.getTime() !== today.getTime()) {
      events.push({
        id: `${rev.id}-upcoming`,
        title: rev.topic.title,
        date: formatLocalDate(nextDate),
        topicId: rev.topic_id,
        chapterId: rev.topic.chapter_id,
        revision_id: rev.id,
        postponed_counter: rev.postponed_counter,
        type: 'upcoming',
      });
    }

    return events;
  });
};

// ---------------- SCREEN ----------------
export default function CalendarScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [events, setEvents] = useState<RevisionEvent[]>([]);
  const todayStr = formatLocalDate(new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [currentMonth] = useState(todayStr);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<RevisionEvent | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [rescheduleModalVisible, setRescheduleModalVisible] = useState(false);
  const themeColors = useThemeColors();

  // API
  const loadEvents = useCallback(async () => {
    try {
      setRefreshing(true);
      const data = await fetchCalendarRevisions();
      const built = buildCalendarEvents(data);
      setEvents(built);
    } catch (error: unknown) {
      console.error('[Calendar] Failed to load:', error);
      Alert.alert('Error', 'Failed to load calendar');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const markedDates = useMemo(() => {
    const marked: MarkedDates = {};

    events.forEach((e) => {
      if (!marked[e.date]) marked[e.date] = { dots: [] };
      marked[e.date].dots?.push({
        key: e.id,
        color: EVENT_COLORS[e.type],
      });
    });

    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: themeColors.primary + '40',
      };
    }

    return marked;
  }, [events, selectedDate, themeColors.primary]);

  const selectedDateEvents = useMemo(
    () => events.filter((e) => e.date === selectedDate),
    [events, selectedDate]
  );

  const handleOpenTopic = (topicId: number) => {
    navigation.navigate('TopicDetail', { topicId });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]} edges={['left', 'right', 'bottom']}>

      <CalendarLegend />

      <Calendar
        key={`calendar-${events.length}-${themeColors.background}`}
        current={currentMonth}
        onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        markingType="multi-dot"
        enableSwipeMonths
        theme={{
          calendarBackground: themeColors.surface,
          textSectionTitleColor: themeColors.textSecondary,
          selectedDayBackgroundColor: themeColors.primary,
          selectedDayTextColor: themeColors.white,
          todayTextColor: themeColors.warning,
          dayTextColor: themeColors.text,
          textDisabledColor: themeColors.textMuted,
          monthTextColor: themeColors.text,
          arrowColor: themeColors.primary,
        }}
      />

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadEvents} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {selectedDateEvents.length > 0 ? (
          selectedDateEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onPress={(e) => {
                setSelectedEvent(e);
                setDetailModalVisible(true);
                console.log('Opening event:', e);
              }}
              onReschedule={() => {
                setSelectedEvent(event);
                setRescheduleModalVisible(true);
              }}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
              {refreshing ? 'Loading revisions...' : 'No revisions for this date'}
            </Text>
          </View>
        )}
      </ScrollView>

      <EventDetailModal
        visible={detailModalVisible}
        event={selectedEvent}
        onClose={() => setDetailModalVisible(false)}
        onOpenTopic={handleOpenTopic}
        onReschedule={(event) => {
          setDetailModalVisible(false);
          setSelectedEvent(event);
          setRescheduleModalVisible(true);
        }}
      />

      <RescheduleModal
        visible={rescheduleModalVisible}
        revisionId={selectedEvent?.revision_id ?? null}
        postponedCount={selectedEvent?.postponed_counter ?? 0}
        originalDate={selectedEvent?.date ?? null}
        onClose={() => setRescheduleModalVisible(false)}
        onSuccess={loadEvents}
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Nunito_400Regular',
  },
});
