import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '@core/theme/colors';
import { fontFamily } from '@core/theme/fonts';

interface CustomInputProps extends TextInputProps {
  label: string;
  error?: string;
  showToggle?: boolean;
  isPasswordVisible?: boolean;
  onTogglePassword?: () => void;
}

const CustomInput = forwardRef<TextInput, CustomInputProps>(function CustomInput({
  label,
  error,
  style,
  onFocus,
  onBlur,
  showToggle,
  isPasswordVisible,
  onTogglePassword,
  secureTextEntry,
  ...props
}, ref) {
  const [isFocused, setIsFocused] = useState(false);

  // For password field with toggle: when isPasswordVisible is true, show plain text; otherwise hide
  const shouldHideText = secureTextEntry && !isPasswordVisible;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, error && styles.labelError]}>{label}</Text>
      <View style={[
        styles.inputContainer, 
        isFocused && styles.inputContainerFocused,
        error && styles.inputContainerError
      ]}>
        <TextInput
          ref={ref}
          style={[styles.input, style]}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={shouldHideText}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus && onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur && onBlur(e);
          }}
          {...props}
        />
        {showToggle && secureTextEntry && (
          <TouchableOpacity
            onPress={onTogglePassword}
            style={styles.toggleButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons
              name={isPasswordVisible ? "visibility" : "visibility-off"}
              size={22}
              color={colors.secondary}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

CustomInput.displayName = 'CustomInput';

export default CustomInput;

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    color: colors.black,
    fontFamily: fontFamily.nunitoSemiBold,
    marginBottom: 6,
  },
  labelError: {
    color: colors.error,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    height: 52,
  },
  inputContainerFocused: {
    borderColor: '#7C3AED',
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  inputContainerError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.black,
    fontFamily: fontFamily.nunitoRegular,
  },
  toggleButton: {
    padding: 8,
  },
  error: {
    fontSize: 14,
    color: colors.error,
    marginTop: 4,
  },
});
