import React, { useState, memo } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  onBack?: () => void;
  autoFocus?: boolean;
}

const SearchBar: React.FC<Props> = ({
  value,
  onChangeText,
  onClear,
  onBack,
  autoFocus = true,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const themeColors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: themeColors.surface }]}>
      <View style={styles.content}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.iconButton}>
            <MaterialIcons name="arrow-back" size={24} color={themeColors.text} />
          </TouchableOpacity>
        )}
        <View style={[styles.inputWrapper, { backgroundColor: themeColors.input }, isFocused && [styles.inputWrapperFocused, { borderColor: themeColors.primary, backgroundColor: themeColors.background }]]}>
          <MaterialIcons name="search" size={20} color={themeColors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={[styles.input, { color: themeColors.text }]}
            placeholder="Search chapters, notes, or content..."
            placeholderTextColor={themeColors.textMuted}
            value={value}
            onChangeText={onChangeText}
            autoFocus={autoFocus}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            returnKeyType="search"
          />
          {value.length > 0 && (
            <TouchableOpacity onPress={onClear} style={styles.clearButton}>
              <MaterialIcons name="close" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 70,
    justifyContent: 'center',
    paddingHorizontal: 8,
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconButton: {
    padding: 8,
    marginRight: 4,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputWrapperFocused: {
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearButton: {
    padding: 4,
  },
});

export default memo(SearchBar);