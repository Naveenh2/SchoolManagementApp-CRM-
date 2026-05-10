import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Pressable,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import type { UniqueClass, UniqueSubject } from '../types/dashboard.types';

interface DashboardFiltersProps {
  classes: UniqueClass[];
  subjects: UniqueSubject[];
  selectedClassId?: number;
  selectedSubjectId?: number;
  onClassChange: (classId: number | undefined) => void;
  onSubjectChange: (subjectId: number | undefined) => void;
}

interface PickerOption {
  id: number | undefined;
  label: string;
}

function FilterPicker({
  label,
  options,
  selectedId,
  onSelect,
}: {
  label: string;
  options: PickerOption[];
  selectedId: number | undefined;
  onSelect: (id: number | undefined) => void;
}) {
  const themeColors = useThemeColors();
  const [visible, setVisible] = useState(false);

  const selectedLabel = options.find((o) => o.id === selectedId)?.label ?? label;
  const isActive = selectedId !== undefined;

  return (
    <>
      <TouchableOpacity
        style={[
          styles.filterBtn,
          {
            backgroundColor: isActive ? '#7C3AED15' : themeColors.surface,
            borderColor: isActive ? '#7C3AED' : themeColors.border,
          },
        ]}
        onPress={() => setVisible(true)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.filterBtnText,
            { color: isActive ? '#7C3AED' : themeColors.textSecondary },
          ]}
          numberOfLines={1}
        >
          {selectedLabel}
        </Text>
        <MaterialIcons
          name="keyboard-arrow-down"
          size={16}
          color={isActive ? '#7C3AED' : themeColors.textSecondary}
        />
      </TouchableOpacity>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
          <View style={[styles.pickerContainer, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <Text style={[styles.pickerTitle, { color: themeColors.text }]}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => String(item.id ?? 'all')}
              renderItem={({ item }) => {
                const active = item.id === selectedId;
                return (
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      active && { backgroundColor: '#7C3AED15' },
                    ]}
                    onPress={() => {
                      onSelect(item.id);
                      setVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        { color: active ? '#7C3AED' : themeColors.text },
                        active && { fontFamily: fontFamily.nunitoBold },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active && (
                      <MaterialIcons name="check" size={16} color="#7C3AED" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export function DashboardFilters({
  classes,
  subjects,
  selectedClassId,
  selectedSubjectId,
  onClassChange,
  onSubjectChange,
}: DashboardFiltersProps) {
  const themeColors = useThemeColors();
  const hasFilters = selectedClassId !== undefined || selectedSubjectId !== undefined;

  const classOptions: PickerOption[] = [
    { id: undefined, label: 'All Classes' },
    ...classes.map((c) => ({ id: c.id, label: `Class ${c.name}` })),
  ];

  const subjectOptions: PickerOption[] = [
    { id: undefined, label: 'All Subjects' },
    ...subjects.map((s) => ({ id: s.id, label: s.name })),
  ];

  return (
    <View style={styles.row}>
      <FilterPicker
        label="All Classes"
        options={classOptions}
        selectedId={selectedClassId}
        onSelect={onClassChange}
      />
      <FilterPicker
        label="All Subjects"
        options={subjectOptions}
        selectedId={selectedSubjectId}
        onSelect={onSubjectChange}
      />
      {hasFilters && (
        <TouchableOpacity
          style={[styles.clearBtn, { borderColor: themeColors.border }]}
          onPress={() => {
            onClassChange(undefined);
            onSubjectChange(undefined);
          }}
          activeOpacity={0.7}
        >
          <MaterialIcons name="close" size={14} color={themeColors.textSecondary} />
          <Text style={[styles.clearText, { color: themeColors.textSecondary }]}>Clear</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    maxWidth: 140,
  },
  filterBtnText: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoSemiBold,
    flex: 1,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearText: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  // Modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pickerContainer: {
    width: '100%',
    maxHeight: 360,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pickerTitle: {
    fontSize: 15,
    fontFamily: fontFamily.nunitoBold,
    padding: 16,
    paddingBottom: 8,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pickerItemText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoRegular,
  },
});
