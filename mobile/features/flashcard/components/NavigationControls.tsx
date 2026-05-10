import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { DifficultyDropdown } from '@features/flashcard/components/DifficultyDropdown';
import { DifficultyLevel } from '@features/flashcard/types';
import { fontFamily } from '@core/theme/fonts';

interface NavigationControlsProps {
  canGoPrevious: boolean;
  canGoNext: boolean;
  selectedDifficulty: DifficultyLevel | null;
  isDropdownOpen: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggleDropdown: () => void;
  onSelectDifficulty: (level: DifficultyLevel) => void;
  disabled?: boolean;
}

export function NavigationControls({
  canGoPrevious,
  canGoNext,
  selectedDifficulty,
  isDropdownOpen,
  onPrevious,
  onNext,
  onToggleDropdown,
  onSelectDifficulty,
  disabled = false,
}: NavigationControlsProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.navButton, !canGoPrevious && styles.navButtonDisabled]}
        onPress={onPrevious}
        disabled={!canGoPrevious || disabled}
      >
        <Text style={styles.navIcon}>‹</Text>
      </TouchableOpacity>

      <DifficultyDropdown
        selectedDifficulty={selectedDifficulty}
        isOpen={isDropdownOpen}
        onToggle={onToggleDropdown}
        onSelect={onSelectDifficulty}
        disabled={disabled}
      />

      <TouchableOpacity
        style={[styles.navButton, (!canGoNext || !selectedDifficulty) && styles.navButtonDisabled]}
        onPress={onNext}
        disabled={!canGoNext || !selectedDifficulty || disabled}
      >
        <Text style={styles.navIcon}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navIcon: {
    fontSize: 24,
    color: '#6B7280',
    fontWeight: '400',
    lineHeight: 28,
    fontFamily: fontFamily.nunitoRegular,
  },
});

export default NavigationControls;
