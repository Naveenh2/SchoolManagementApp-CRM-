import React from 'react';
import { Text, StyleSheet, Pressable, ActivityIndicator, View } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  withTiming, 
  useSharedValue, 
  withSpring,
  Easing
} from 'react-native-reanimated';
import { fontFamily } from '@core/theme/fonts';

interface AnimatedButtonProps {
  onPress: () => void;
  title: string;
  isLoading?: boolean;
  disabled?: boolean;
}

const AnimatedButton: React.FC<AnimatedButtonProps> = ({ 
  onPress, 
  title, 
  isLoading, 
  disabled 
}) => {
  const scale = useSharedValue(1);
  const widthAnim = useSharedValue(1); // 1 = 100%

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      width: withTiming(isLoading ? '90%' : '100%', { duration: 300, easing: Easing.out(Easing.exp) }),
      alignSelf: 'center'
    };
  });

  const textStyle = useAnimatedStyle(() => {
    return {
      opacity: withTiming(isLoading ? 0 : 1, { duration: 200 }),
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.96);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || isLoading}
        style={[styles.button, (disabled || isLoading) && styles.buttonDisabled]}
      >
        <Animated.View style={textStyle}>
          <Text style={styles.buttonText}>{title}</Text>
        </Animated.View>
        
        {isLoading && (
          <View style={styles.loaderContainer}>
            <ActivityIndicator color="#fff" size="small" />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

export default AnimatedButton;

const styles = StyleSheet.create({
  container: {
    height: 54,
    marginTop: 8,
  },
  button: {
    backgroundColor: '#7C3AED',
    height: '100%',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: fontFamily.nunitoBold,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loaderContainer: {
    position: 'absolute',
  },
});
