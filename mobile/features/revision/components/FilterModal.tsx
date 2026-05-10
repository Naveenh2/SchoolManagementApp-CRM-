import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  Pressable,
  Platform,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  type TextStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';


interface FilterOption {
  id: number;
  title: string;
}

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (selectedIds: number[]) => void;
  title: string;
  options: FilterOption[];
  initialSelectedIds: number[];
  searchPlaceholder?: string;
}

export default function FilterModal({
  visible,
  onClose,
  onApply,
  title,
  options,
  initialSelectedIds,
  searchPlaceholder = "Search options..."
}: FilterModalProps) {
  const themeColors = useThemeColors();
  // Reset state when modal opens using key prop pattern
  const [selectedIds, setSelectedIds] = useState<number[]>(initialSelectedIds);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = useMemo(() => {
    if (!options || !Array.isArray(options)) {
      return [];
    }
    return options.filter(opt =>
      opt?.title && opt.title.toLowerCase().includes(searchQuery?.toLowerCase?.() || '')
    );
  }, [options, searchQuery]);

  const toggleOption = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === options.length && options.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(options.map(o => o.id));
    }
  };

  const handleApply = () => {
    onApply(selectedIds);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {Platform.OS === 'web' ? (
        // Web: render content directly without TouchableWithoutFeedback or KeyboardAvoidingView
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <View style={[styles.modalContent, { backgroundColor: themeColors.card }]}>
              {/* Header */}
              <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
                <Text style={[styles.title, { color: themeColors.text }]}>{title}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={24} color={themeColors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Search Bar */}
              <View style={[styles.searchContainer, { backgroundColor: themeColors.input }]}>
                <MaterialIcons name="search" size={20} color={themeColors.textSecondary} style={styles.searchIcon} />
                <TextInput
                  style={[styles.searchInput, { color: themeColors.text }]}
                  placeholder={searchPlaceholder}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholderTextColor={themeColors.textMuted}
                />
              </View>

              {/* Options List */}
              <FlatList
                data={filteredOptions}
                keyExtractor={(item) => item.id.toString()}
                showsVerticalScrollIndicator={true}
                style={styles.list}
                renderItem={({ item }) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <Pressable
                      style={[styles.optionItem, { borderBottomColor: themeColors.border }]}
                      onPress={() => toggleOption(item.id)}
                    >
                      <Text style={[styles.optionText, { color: themeColors.text }, isSelected && [styles.optionTextSelected, { color: themeColors.primary }]]}>
                        {item.title}
                      </Text>
                      <View style={[styles.checkbox, isSelected && [styles.checkboxSelected, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }], !isSelected && { borderColor: themeColors.border }]}>
                        {isSelected && <MaterialIcons name="check" size={16} color="#FFF" />}
                      </View>
                    </Pressable>
                  );
                }}
                ListEmptyComponent={
                  <Text style={[styles.emptyText, { color: themeColors.textMuted }]}>No options found</Text>
                }
              />

              {/* Footer */}
              <View style={[styles.footer, { borderTopColor: themeColors.border }]}>
                <TouchableOpacity onPress={handleSelectAll} style={[styles.selectAllBtn, { borderColor: themeColors.primary }]}>
                  <Text style={[styles.selectAllText, { color: themeColors.primary }]}>
                    {selectedIds.length === options.length && options.length > 0 ? 'Deselect All' : 'Select All'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleApply} style={[styles.applyBtn, { backgroundColor: themeColors.primary }]}>
                  <Text style={styles.applyText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      ) : (
        // Native: wrap with TouchableWithoutFeedback and KeyboardAvoidingView
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.overlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.modalContainer}
            >
              <TouchableWithoutFeedback>
                <View style={[styles.modalContent, { backgroundColor: themeColors.card }]}>
                  {/* Header */}
                  <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
                    <Text style={[styles.title, { color: themeColors.text }]}>{title}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                      <MaterialIcons name="close" size={24} color={themeColors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  {/* Search Bar */}
                  <View style={[styles.searchContainer, { backgroundColor: themeColors.input }]}>
                    <MaterialIcons name="search" size={20} color={themeColors.textSecondary} style={styles.searchIcon} />
                    <TextInput
                      style={[styles.searchInput, { color: themeColors.text }]}
                      placeholder={searchPlaceholder}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholderTextColor={themeColors.textMuted}
                    />
                  </View>

                  {/* Options List */}
                  <FlatList
                    data={filteredOptions}
                    keyExtractor={(item) => item.id.toString()}
                    showsVerticalScrollIndicator={true}
                    style={styles.list}
                    renderItem={({ item }) => {
                      const isSelected = selectedIds.includes(item.id);
                      return (
                        <Pressable
                          style={[styles.optionItem, { borderBottomColor: themeColors.border }]}
                          onPress={() => toggleOption(item.id)}
                        >
                          <Text style={[styles.optionText, { color: themeColors.text }, isSelected && [styles.optionTextSelected, { color: themeColors.primary }]]}>
                            {item.title}
                          </Text>
                          <View style={[styles.checkbox, isSelected && [styles.checkboxSelected, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }], !isSelected && { borderColor: themeColors.border }]}>
                            {isSelected && <MaterialIcons name="check" size={16} color="#FFF" />}
                          </View>
                        </Pressable>
                      );
                    }}
                    ListEmptyComponent={
                      <Text style={[styles.emptyText, { color: themeColors.textMuted }]}>No options found</Text>
                    }
                  />

                  {/* Footer */}
                  <View style={[styles.footer, { borderTopColor: themeColors.border }]}>
                    <TouchableOpacity onPress={handleSelectAll} style={[styles.selectAllBtn, { borderColor: themeColors.primary }]}>
                      <Text style={[styles.selectAllText, { color: themeColors.primary }]}>
                        {selectedIds.length === options.length && options.length > 0 ? 'Deselect All' : 'Select All'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleApply} style={[styles.applyBtn, { backgroundColor: themeColors.primary }]}>
                      <Text style={styles.applyText}>Apply Filters</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 500 : 360,
    maxHeight: '90%',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    width: '100%',
    maxHeight: '100%',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0px 10px 25px rgba(0,0,0,0.1)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 18,
    fontFamily: fontFamily.nunitoBold,
    color: '#111827',
  },
  closeBtn: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    margin: 20,
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 15,
    color: '#111827',
    fontFamily: fontFamily.nunitoRegular,
    outlineStyle: 'none',
  } as unknown as TextStyle,
  list: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  optionText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
    fontFamily: fontFamily.nunitoMedium,
  },
  optionTextSelected: {
    color: '#8B5CF6',
    fontFamily: fontFamily.nunitoBold,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkboxSelected: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  emptyText: {
    textAlign: 'center',
    padding: 30,
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: fontFamily.nunitoRegular,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 12,
  },
  selectAllBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
  },
  selectAllText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    ...Platform.select({
      web: {
        boxShadow: '0px 4px 12px rgba(139, 92, 246, 0.3)',
      },
      android: {
        elevation: 4,
      },
    }),
  },
  applyText: {
    color: '#FFF',
    fontSize: 15,
    fontFamily: fontFamily.nunitoBold,
  },
});
