import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { DifficultyLevel, DifficultyOption } from '@features/flashcard/types';

import { fontFamily } from '@core/theme/fonts';

// ✅ Updated to match web: Again (0m), Hard (1m), Good (5m), Easy (2d)
const difficultyOptions: DifficultyOption[] = [
  {
    level: 'again',
    label: 'Again',
    time: '0m',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  {
    level: 'hard',
    label: 'Hard',
    time: '1m',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  {
    level: 'good',
    label: 'Good',
    time: '5m',
    color: '#EAB308',
    bgColor: '#FEFCE8',
    borderColor: '#FCD34D',
  },
  {
    level: 'easy',
    label: 'Easy',
    time: '2d',
    color: '#22C55E',
    bgColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
];

interface DifficultyDropdownProps {
  selectedDifficulty: DifficultyLevel | null;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (level: DifficultyLevel) => void;
  disabled?: boolean;
}

export function DifficultyDropdown({
  selectedDifficulty,
  isOpen,
  onToggle,
  onSelect,
  disabled = false,
}: DifficultyDropdownProps) {
  const selectedOption = difficultyOptions.find(o => o.level === selectedDifficulty);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.button,
          disabled && styles.buttonDisabled,
          selectedOption && {
            backgroundColor: selectedOption.bgColor,
            borderColor: selectedOption.borderColor,
          },
        ]}
        onPress={onToggle}
        disabled={disabled}
      >
        <Text
          style={[
            styles.buttonText,
            selectedOption && { color: selectedOption.color },
          ]}
        >
          {selectedOption
            ? `${selectedOption.label} (${selectedOption.time})`
            : 'Rate difficulty'}
        </Text>
        <Text style={[styles.arrow, isOpen && styles.arrowOpen]}>▼</Text>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.menu}>
          {difficultyOptions.map((option) => (
            <TouchableOpacity
              key={option.level}
              style={[
                styles.item,
                selectedDifficulty === option.level && {
                  backgroundColor: option.bgColor,
                },
              ]}
              onPress={() => onSelect(option.level)}
            >
              <Text
                style={[
                  styles.itemText,
                  { color: option.color },
                  selectedDifficulty === option.level && styles.itemTextSelected,
                ]}
              >
                {option.label} ({option.time})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    zIndex: 100,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    fontFamily: fontFamily.nunitoMedium,
  },
  arrow: {
    fontSize: 10,
    color: '#6B7280',
  },
  arrowOpen: {
    transform: [{ rotate: '180deg' }],
  },
  menu: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  item: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: fontFamily.nunitoMedium,
  },
  itemTextSelected: {
    fontWeight: '600',
  },
});
    

export default DifficultyDropdown;
