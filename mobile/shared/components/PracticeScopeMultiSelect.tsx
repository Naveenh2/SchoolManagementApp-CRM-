import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

export type ScopeOption = { id: number; label: string; meta?: string };

type Props = {
  label: string;
  icon: React.ReactNode;
  options: ScopeOption[];
  selected: number[];
  onChange: (selected: number[]) => void;
  placeholder?: string;
  disabled?: boolean;
  disabledReason?: string;
};

export function PracticeScopeMultiSelect({
  label,
  icon,
  options,
  selected,
  onChange,
  placeholder = 'Select...',
  disabled = false,
  disabledReason,
}: Props) {
  const themeColors = useThemeColors();
  const styles = useMemo(() => createStyles(themeColors), [themeColors]);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const openModal = () => {
    if (disabled) return;
    setSearch('');
    setOpen(true);
  };

  const closeModal = () => {
    setSearch('');
    setOpen(false);
  };

  const filtered = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase())),
    [options, search]
  );

  const toggleAll = () => {
    if (selected.length === options.length) onChange([]);
    else onChange(options.map((o) => o.id));
  };

  const toggle = (id: number) => {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else onChange([...selected, id]);
  };

  const allSelected = options.length > 0 && selected.length === options.length;

  const triggerText = () => {
    if (disabled && disabledReason) return disabledReason;
    if (selected.length === 0) return placeholder;
    if (allSelected) return label === 'Books' ? 'All Books' : `All ${label}s`;
    if (selected.length === 1) {
      return options.find((o) => o.id === selected[0])?.label ?? placeholder;
    }
    return `${selected.length} ${label.toLowerCase()}s selected`;
  };

  return (
    <View style={styles.selectRow}>
      <View style={styles.fieldLabelRow}>
        {icon}
        <Text style={styles.fieldLabelText}>{label}</Text>
      </View>
      <Pressable
        onPress={openModal}
        style={[styles.trigger, disabled && styles.triggerDisabled]}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${triggerText()}`}
      >
        <Text
          style={[
            styles.triggerText,
            disabled && styles.triggerTextDisabled,
            selected.length > 0 && !disabled && styles.triggerTextSelected,
          ]}
          numberOfLines={1}
        >
          {triggerText()}
        </Text>
        <View style={styles.triggerRight}>
          {selected.length > 0 && !disabled ? (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{selected.length}</Text>
            </View>
          ) : null}
          <MaterialIcons name="keyboard-arrow-down" size={22} color={themeColors.textSecondary} />
        </View>
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={closeModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <Pressable style={styles.backdrop} onPress={closeModal} accessibilityLabel="Close" />
          <View style={styles.sheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select {label}</Text>
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${label.toLowerCase()}...`}
              placeholderTextColor={themeColors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {options.length > 1 ? (
              <Pressable style={styles.selectAllRow} onPress={toggleAll}>
                <MaterialCommunityIcons name="check-all" size={18} color={themeColors.primary} />
                <Text style={styles.selectAllText}>{allSelected ? 'Deselect All' : 'Select All'}</Text>
              </Pressable>
            ) : null}
            <FlatList
              data={filtered}
              keyExtractor={(item) => String(item.id)}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isChecked = selected.includes(item.id);
                return (
                  <Pressable
                    style={[styles.optionRow, isChecked && styles.optionRowOn]}
                    onPress={() => toggle(item.id)}
                  >
                    <MaterialCommunityIcons
                      name={isChecked ? 'checkbox-marked' : 'checkbox-blank-outline'}
                      size={22}
                      color={isChecked ? themeColors.primary : themeColors.textSecondary}
                    />
                    <View style={styles.optionTextCol}>
                      <Text style={styles.optionLabel}>{item.label}</Text>
                      {item.meta ? <Text style={styles.optionMeta}>{item.meta}</Text> : null}
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={<Text style={styles.emptyText}>No results</Text>}
            />
            <Pressable style={styles.doneBtn} onPress={closeModal}>
              <Text style={styles.doneBtnText}>Done</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const createStyles = (themeColors: ReturnType<typeof useThemeColors>) => StyleSheet.create({
  selectRow: {
    gap: 8,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fieldLabelText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
    color: themeColors.text,
  },
  trigger: {
    borderWidth: 2,
    borderColor: themeColors.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: themeColors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerDisabled: {
    backgroundColor: themeColors.input,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    fontFamily: fontFamily.nunitoRegular,
    color: themeColors.textSecondary,
  },
  triggerTextDisabled: {
    fontStyle: 'italic',
  },
  triggerTextSelected: {
    color: themeColors.text,
    fontFamily: fontFamily.nunitoBold,
  },
  triggerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 999,
    backgroundColor: themeColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoBold,
    color: '#FFFFFF',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: themeColors.overlay,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    backgroundColor: themeColors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 28,
    paddingTop: 8,
    maxHeight: '78%',
    borderWidth: 1,
    borderColor: themeColors.border,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: themeColors.textMuted,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: fontFamily.nunitoBold,
    color: themeColors.text,
    marginBottom: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: themeColors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: fontFamily.nunitoRegular,
    color: themeColors.text,
    marginBottom: 8,
    backgroundColor: themeColors.input,
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  selectAllText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
    color: themeColors.primary,
  },
  list: {
    maxHeight: 320,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  optionRowOn: {
    backgroundColor: themeColors.primary + '1A',
  },
  optionTextCol: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
    color: themeColors.text,
  },
  optionMeta: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoMedium,
    color: themeColors.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    color: themeColors.textSecondary,
    paddingVertical: 24,
    fontFamily: fontFamily.nunitoRegular,
  },
  doneBtn: {
    marginTop: 12,
    backgroundColor: themeColors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: fontFamily.nunitoBold,
  },
});
