import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { DifficultyLevel } from '@features/flashcard/types';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { calculateNextIntervalByRating, formatInterval } from '@features/flashcard/utils/srs';

interface ReviewOption {
  label: string;
  value: DifficultyLevel;
  bgColor: string;
  borderColor: string;
  textColor: string;
}

const reviewOptions: ReviewOption[] = [
  { 
    label: 'Again', 
    value: 'again', 
    bgColor: '#FECACA', // red-200 (same as web hover:bg-red-100 is #FEE2E2)
    borderColor: '#F87171', // red-400
    textColor: '#4B5563' // gray-600
  },
  { 
    label: 'Hard', 
    value: 'hard', 
    bgColor: '#FEF9C3', // yellow-100 (lighter for better web match)
    borderColor: '#FACC15', // yellow-400
    textColor: '#4B5563' // gray-600
  },
  { 
    label: 'Good', 
    value: 'good', 
    bgColor: '#DCFCE7', // green-100 (lighter for better web match)
    borderColor: '#4ADE80', // green-400
    textColor: '#4B5563' // gray-600
  },
  { 
    label: 'Easy', 
    value: 'easy', 
    bgColor: '#8B5CF6', // violet-500
    borderColor: '#A78BFA', // violet-400
    textColor: '#FFFFFF' 
  },
];

interface ReviewButtonsProps {
  onSelect: (value: DifficultyLevel) => void;
  currentInterval: number;
  disabled?: boolean;
}

export function ReviewButtons({ onSelect, currentInterval, disabled = false }: ReviewButtonsProps) {
  const themeColors = useThemeColors();

  const getNextInterval = (rating: DifficultyLevel) => {
    const { newInterval } = calculateNextIntervalByRating(currentInterval, rating);
    return formatInterval(newInterval * 1000);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {reviewOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.button,
              {
                backgroundColor: option.bgColor,
                borderColor: option.borderColor,
              },
              disabled && styles.disabledButton
            ]}
            onPress={() => onSelect(option.value)}
            disabled={disabled}
          >
            <View style={styles.buttonContent}>
              <Text style={[styles.buttonText, { color: option.textColor }]}>
                {option.label}
              </Text>
              <Text style={[styles.timeText, { color: option.textColor }]}>
                {getNextInterval(option.value)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  button: {
    flex: 1,
    height: 86,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonContent: {
    alignItems: 'center',
    gap: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  timeText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoRegular,
    opacity: 0.7,
    marginTop: 2,
  },
  disabledButton: {
    opacity: 0.5,
  },
});

export default ReviewButtons;
