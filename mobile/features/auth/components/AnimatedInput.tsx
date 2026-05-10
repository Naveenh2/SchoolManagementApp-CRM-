import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  withTiming, 
  useSharedValue, 
  interpolateColor,
  Easing
} from 'react-native-reanimated';
import { fontFamily } from '@core/theme/fonts';

interface AnimatedInputProps extends TextInputProps {
  label: string;
  error?: string;
  delay?: number;
}

const AnimatedInput = forwardRef<TextInput, AnimatedInputProps>(({
  label,
  error,
  style,
  delay = 0,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useSharedValue(0);

  const containerStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: withTiming(focusAnim.value === 1 ? 1.02 : 1, { duration: 200 }) }],
      borderColor: interpolateColor(
        focusAnim.value,
        [0, 1],
        ['rgba(124, 58, 237, 0.2)', '#7C3AED']
      ),
    };
  });

  const handleFocus = (e: any) => {
    setIsFocused(true);
    focusAnim.value = withTiming(1, { duration: 200 });
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    focusAnim.value = withTiming(0, { duration: 200 });
    onBlur?.(e);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, error && styles.labelError]}>{label}</Text>
      <Animated.View style={[styles.inputContainer, containerStyle, error && styles.inputContainerError]}>
        <TextInput
          ref={ref}
          style={[styles.input, style]}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          autoCorrect={false}
          {...props}
        />
      </Animated.View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

AnimatedInput.displayName = 'AnimatedInput';

export default AnimatedInput;

const styles = StyleSheet.create({
  container: {
    marginBottom: 12, // Reduced gap as requested
  },
  label: {
    fontSize: 14,
    color: '#475569',
    fontFamily: fontFamily.nunitoSemiBold,
    marginBottom: 6,
  },
  labelError: {
    color: '#DC2626',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    height: 52,
  },
  inputContainerError: {
    borderColor: '#DC2626',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontFamily: fontFamily.nunitoRegular,
  },
  error: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 4,
    fontFamily: fontFamily.nunitoRegular,
  },
});
