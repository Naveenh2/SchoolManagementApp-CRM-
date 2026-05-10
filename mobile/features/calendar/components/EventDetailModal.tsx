import React, { memo, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import type { RevisionEvent, EventType } from '@features/calendar/types/calendar.types';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface EventDetailModalProps {
  visible: boolean;
  event: RevisionEvent | null;
  onClose: () => void;
  onOpenTopic: (topicId: number) => void;
  onReschedule: (event: RevisionEvent) => void;
}

const STATUS_CONFIG: Record<EventType, { icon: string; label: string; color: string }> = {
  completed: { icon: '✓', label: 'Completed', color: '#22c55e' },
  today: { icon: '📅', label: 'Due Today', color: '#facc15' },
  overdue: { icon: '!', label: 'Overdue', color: '#ef4444' },
  upcoming: { icon: '⏰', label: 'Upcoming', color: '#3b82f6' },
};

/**
 * EventDetailModal Component
 * Mobile equivalent of EventHoverCard - displays event details and actions
 */
export const EventDetailModal: React.FC<EventDetailModalProps> = memo(({
  visible,
  event,
  onClose,
  onOpenTopic,
  onReschedule,
}) => {
  const themeColors = useThemeColors();
  const statusConfig = useMemo(() => {
    if (!event) return null;
    return STATUS_CONFIG[event.type];
  }, [event]);

  const isLimitReached = useMemo(() => {
    return (event?.postponed_counter ?? 0) >= 3;
  }, [event?.postponed_counter]);

  const canReschedule = useMemo(() => {
    return event?.type !== 'completed';
  }, [event?.type]);

  if (!event || !statusConfig) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: themeColors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          {/* Header with Status */}
          <View style={styles.header}>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.color }]}>
              <Text style={styles.statusIcon}>{statusConfig.icon}</Text>
              <Text style={styles.statusText}>{statusConfig.label}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={[styles.closeText, { color: themeColors.textMuted }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: themeColors.text }]}>{event.title}</Text>

          {/* Reschedule Counter */}
          {canReschedule && (
            <View style={styles.rescheduleInfo}>
              <Text style={[styles.rescheduleLabel, { color: themeColors.textSecondary }]}>Reschedules: </Text>
              <Text style={[
                styles.rescheduleCount,
                isLimitReached ? styles.limitReached : styles.withinLimit
              ]}>
                {event.postponed_counter ?? 0}/3
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.openTopicBtn, { backgroundColor: themeColors.tag }]}
              onPress={() => {
                onClose();
                onOpenTopic(event.topicId);
              }}
            >
              <Text style={styles.openTopicText}>Open Topic</Text>
            </TouchableOpacity>

            {canReschedule && (
              <TouchableOpacity
                style={[
                  styles.rescheduleBtn,
                  isLimitReached && styles.rescheduleBtnDisabled
                ]}
                onPress={() => {
                  onClose();
                  onReschedule(event);
                }}
                disabled={isLimitReached}
              >
                <Text style={[
                  styles.rescheduleBtnText,
                  isLimitReached && styles.rescheduleBtnTextDisabled
                ]}>
                  {isLimitReached ? 'Limit Reached' : 'Reschedule'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
});

EventDetailModal.displayName = 'EventDetailModal';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 320,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8 },
      android: { elevation: 5 },
      web: { boxShadow: '0px 4px 8px 0px rgba(0, 0, 0, 0.15)' },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusIcon: {
    fontSize: 12,
    color: '#fff',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  closeButton: {
    padding: 4,
  },
  closeText: {
    fontSize: 18,
    color: '#9ca3af',
    fontWeight: '600',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    lineHeight: 24,
  },
  rescheduleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  rescheduleLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  rescheduleCount: {
    fontSize: 13,
    fontWeight: '700',
  },
  withinLimit: {
    color: '#2563eb',
  },
  limitReached: {
    color: '#dc2626',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  openTopicBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
  },
  openTopicText: {
    color: '#2563eb',
    fontWeight: '700',
    fontSize: 14,
  },
  rescheduleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#1f2937',
    alignItems: 'center',
  },
  rescheduleBtnDisabled: {
    backgroundColor: '#f3f4f6',
  },
  rescheduleBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  rescheduleBtnTextDisabled: {
    color: '#9ca3af',
  },
});