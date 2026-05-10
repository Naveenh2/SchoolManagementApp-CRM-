import React, { useState, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { rescheduleRevision } from '@features/calendar/api/calendar.api';
import type { RescheduleResponse } from '@features/calendar/types/calendar.types';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface RescheduleModalProps {
  visible: boolean;
  revisionId: number | null;
  postponedCount: number;
  originalDate: string | null;
  onClose: () => void;
  onSuccess: (response: RescheduleResponse) => void;
}

interface ConstraintInfo {
  days: number;
  deadline: Date;
  label: string;
  message: string;
}

/**
 * RescheduleModal Component
 * Modal for rescheduling revisions with constraint validation
 */
export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  visible,
  revisionId,
  postponedCount,
  originalDate,
  onClose,
  onSuccess,
}) => {
  const [date, setDate] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const themeColors = useThemeColors();

  const todayLocal = useMemo(() => new Date().toISOString().split('T')[0], []);

  const constraints = useMemo<ConstraintInfo | null>(() => {
    if (!originalDate) return null;
    const baseDate = new Date(originalDate);

    if (postponedCount === 1) {
      const deadline = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      return {
        days: 30,
        deadline,
        label: '30-Day Window',
        message: `Attempt 2: Date must be before ${deadline.toLocaleDateString()}`,
      };
    }
    if (postponedCount === 2) {
      const deadline = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      return {
        days: 7,
        deadline,
        label: '7-Day Limit',
        message: `Final Attempt: Date must be before ${deadline.toLocaleDateString()}`,
      };
    }
    return null;
  }, [originalDate, postponedCount]);

  const validationError = useMemo<string | null>(() => {
    const dateStr = date.toISOString().split('T')[0];
    if (dateStr < todayLocal) return 'Cannot reschedule to past dates.';
    if (constraints && date > constraints.deadline) {
      return `Date exceeds the ${constraints.days}-day limit.`;
    }
    return null;
  }, [date, todayLocal, constraints]);

  const handleDateChange = useCallback((_event: unknown, selectedDate?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDate(selectedDate);
    }
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!revisionId || validationError) return;

    setLoading(true);
    try {
      const dateStr = date.toISOString().split('T')[0];
      const response = await rescheduleRevision({
        revisionId,
        newDate: dateStr,
        todayDate: todayLocal,
      }) as { success: boolean; message?: string; };

      if (response.success) {
        onSuccess(response);
        onClose();
      } else {
        Alert.alert('Reschedule Failed', response.message || 'Failed to reschedule revision');
      }
    } catch (_err) {
      Alert.alert('Error', 'Failed to reschedule. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [revisionId, date, todayLocal, validationError, onSuccess, onClose]);

  const maxDate = useMemo(() => {
    return constraints?.deadline;
  }, [constraints]);

  if (!visible) return null;

  const attemptNumber = Math.min(postponedCount + 1, 3);
  const isLimitReached = postponedCount >= 3;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: themeColors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: themeColors.card, shadowColor: themeColors.shadow }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>📅 Reschedule Task</Text>
            <View style={styles.attemptBadge}>
              <Text style={styles.attemptText}>Attempt {attemptNumber}/3</Text>
            </View>
          </View>

          {/* Constraint Warning */}
          {isLimitReached && (
            <View style={[styles.constraintBox, styles.limitReachedBox]}>
              <Text style={styles.limitReachedText}>
                ⚠️ Reschedule limit reached (3/3). You cannot reschedule this revision.
              </Text>
            </View>
          )}

          {constraints && !isLimitReached && (
            <View style={[
              styles.constraintBox,
              postponedCount === 2 ? { backgroundColor: themeColors.warning + '20', borderColor: themeColors.warning } : { backgroundColor: themeColors.info + '20', borderColor: themeColors.info }
            ]}>
              <Text style={[styles.constraintLabel, postponedCount === 2 ? { color: themeColors.warning } : { color: themeColors.info }]}>{constraints.label}</Text>
              <Text style={[styles.constraintMessage, { color: themeColors.text }]}>{constraints.message}</Text>
            </View>
          )}

          {/* Date Picker */}
          <View style={styles.dateSection}>
            <Text style={[styles.dateLabel, { color: themeColors.textSecondary }]}>Select New Date</Text>
            
            <TouchableOpacity
              style={[styles.dateButton, { borderColor: themeColors.border, backgroundColor: themeColors.input }, validationError && styles.dateButtonError]}
              onPress={() => !isLimitReached && setShowPicker(true)}
              disabled={isLimitReached}
            >
              <Text style={[styles.dateButtonText, { color: themeColors.text }]}>
                {date.toLocaleDateString(undefined, {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </TouchableOpacity>

            {validationError && (
              <Text style={styles.errorText}>{validationError}</Text>
            )}
          </View>

          {showPicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              minimumDate={new Date()}
              maximumDate={maxDate}
            />
          )}

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: themeColors.border }]}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={[styles.cancelText, { color: themeColors.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                (loading || !!validationError || isLimitReached) && styles.saveBtnDisabled
              ]}
              onPress={handleSubmit}
              disabled={loading || !!validationError || isLimitReached}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveText}>Update Schedule</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    ...Platform.select({
      ios:     { shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
      android: { elevation: 5 },
      web:     { boxShadow: '0px 2px 4px 0px rgba(0, 0, 0, 0.25)' },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    fontFamily: 'Nunito_700Bold',
  },
  attemptBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  attemptText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    fontFamily: 'Nunito_600SemiBold',
  },
  constraintBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  warningBox: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  limitReachedBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  limitReachedText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '500',
    fontFamily: 'Nunito_500Medium',
  },
  constraintLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e40af',
    textTransform: 'uppercase',
    marginBottom: 4,
    fontFamily: 'Nunito_700Bold',
  },
  constraintMessage: {
    fontSize: 12,
    color: '#1e40af',
    fontFamily: 'Nunito_400Regular',
  },
  dateSection: {
    marginBottom: 20,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 8,
    fontFamily: 'Nunito_600SemiBold',
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    padding: 14,
    backgroundColor: '#f9fafb',
  },
  dateButtonError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  dateButtonText: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
    fontFamily: 'Nunito_500Medium',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 6,
    fontWeight: '500',
    fontFamily: 'Nunito_500Medium',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelText: {
    color: '#374151',
    fontWeight: '600',
    fontFamily: 'Nunito_600SemiBold',
  },
  saveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#2563eb',
  },
  saveBtnDisabled: {
    backgroundColor: '#d1d5db',
  },
  saveText: {
    color: '#fff',
    fontWeight: '700',
    fontFamily: 'Nunito_700Bold',
  },
});
