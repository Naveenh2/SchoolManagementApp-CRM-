import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface ActionButtonsProps {
  showHint: boolean;
  hintText?: string;
  onToggleHint: () => void;
  onMarkKnown: () => void;
  disabled?: boolean;
}

export function ActionButtons({
  showHint,
  hintText,
  onToggleHint,
  onMarkKnown,
  disabled = false,
}: ActionButtonsProps) {
  const themeColors = useThemeColors();
  const isDark = themeColors.isDark;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.hintButton, 
          isDark && { backgroundColor: '#422006', borderColor: '#854D0E' },
          disabled && styles.buttonDisabled
        ]}
        onPress={onToggleHint}
        disabled={disabled}
      >
        <Text style={[styles.hintTitle, isDark && { color: '#FDE047' }]}>💡 Hint</Text>
        <Text style={[styles.hintSubtitle, isDark && { color: '#EAB308' }]} numberOfLines={2}>
          {showHint ? hintText || 'No hint available' : 'Show Tip'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.knowButton, disabled && styles.buttonDisabled]}
        onPress={onMarkKnown}
        disabled={disabled}
      >
        <Text style={styles.knowTitle}>I Know This</Text>
        <Text style={[styles.knowSubtitle, { color: '#DDD6FE' }]}>Complete</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
  },
  hintButton: {
    flex: 1,
    backgroundColor: '#FEFCE8',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#EAB308',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 70,
  },
  hintTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#854D0E',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  hintSubtitle: {
    fontSize: 12,
    color: '#A16207',
    marginTop: 4,
    fontFamily: fontFamily.nunitoRegular,
    lineHeight: 16,
  },
  knowButton: {
    flex: 1.5,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    minHeight: 70,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  knowTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: fontFamily.nunitoBold,
  },
  knowSubtitle: {
    fontSize: 12,
    color: '#DDD6FE',
    marginTop: 4,
    fontFamily: fontFamily.nunitoRegular,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

export default ActionButtons;
