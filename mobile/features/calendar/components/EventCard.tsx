import React, { memo, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { RevisionEvent, EventType } from '@features/calendar/types/calendar.types';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface EventCardProps {
  event: RevisionEvent;
  onPress: (event: RevisionEvent) => void;
  onReschedule?: (event: RevisionEvent) => void;
}

interface _EventStyles {
  backgroundColor: string;
  icon: string;
}

const EVENT_STYLES_ICONS: Record<EventType, string> = {
  completed: '✓',
  today: '📅',
  overdue: '!',
  upcoming: '⏰',
};

const STATUS_TEXT: Record<EventType, string> = {
  completed: 'Completed',
  today: 'Due Today',
  overdue: 'Overdue',
  upcoming: 'Upcoming',
};

/**
 * EventCard Component
 * Displays individual revision event with appropriate styling
 */
export const EventCard: React.FC<EventCardProps> = memo(({
  event,
  onPress,
  onReschedule,
}) => {
  const themeColors = useThemeColors();
  const icon = useMemo(() => EVENT_STYLES_ICONS[event.type], [event.type]);
  const backgroundColor = useMemo(() => {
    switch(event.type) {
      case 'completed': return themeColors.success;
      case 'today': return themeColors.warning;
      case 'overdue': return themeColors.error;
      case 'upcoming': return themeColors.info;
      default: return themeColors.primary;
    }
  }, [event.type, themeColors]);

  const statusText = useMemo(() => STATUS_TEXT[event.type], [event.type]);
  const canReschedule = event.type !== 'completed' && onReschedule;

  return (
    <TouchableOpacity
      onPress={() => onPress(event)}
      style={[cardStyles.container, { backgroundColor }]}
      activeOpacity={0.8}
    >
      <View style={cardStyles.content}>
        <Text style={cardStyles.icon}>{icon}</Text>
        <View style={cardStyles.textContainer}>
          <Text style={cardStyles.title} numberOfLines={1}>
            {event.title}
          </Text>
          <Text style={cardStyles.status}>{statusText}</Text>
        </View>
      </View>
      
      {canReschedule && (
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            onReschedule(event);
          }}
          style={cardStyles.rescheduleBtn}
          activeOpacity={0.7}
        >
          <Text style={cardStyles.rescheduleText}>Reschedule</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
});

EventCard.displayName = 'EventCard';

const cardStyles = StyleSheet.create({
  container: {
    borderRadius: 10,
    padding: 12,
    marginVertical: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  icon: {
    fontSize: 16,
    width: 24,
    textAlign: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Nunito_600SemiBold',
  },
  status: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '500',
    fontFamily: 'Nunito_500Medium',
  },
  rescheduleBtn: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 8,
  },
  rescheduleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'Nunito_600SemiBold',
  },
});
