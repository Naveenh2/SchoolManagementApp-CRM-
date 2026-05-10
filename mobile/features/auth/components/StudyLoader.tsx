import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  useAnimatedStyle,
  Easing,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import Svg, { Path, Line } from 'react-native-svg';
import { fontFamily } from '@core/theme/fonts';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface StudyLoaderProps {
  type?: 'typing' | 'pencil';
}

const StudyLoader: React.FC<StudyLoaderProps> = ({ type = 'typing' }) => {
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);
  const lineProgress = useSharedValue(0);
  const pencilX = useSharedValue(0);

  useEffect(() => {
    if (type === 'typing') {
      const duration = 400;
      dot1.value = withRepeat(
        withSequence(withTiming(1, { duration }), withTiming(0, { duration })),
        -1,
        true
      );
      dot2.value = withDelay(
        150,
        withRepeat(
          withSequence(withTiming(1, { duration }), withTiming(0, { duration })),
          -1,
          true
        )
      );
      dot3.value = withDelay(
        300,
        withRepeat(
          withSequence(withTiming(1, { duration }), withTiming(0, { duration })),
          -1,
          true
        )
      );
    } else {
      // Pencil animation: 2 second loop
      lineProgress.value = withRepeat(
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        -1,
        false
      );
      pencilX.value = withRepeat(
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        -1,
        false
      );
    }
  }, [type]);

  const lineAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: 80 * (1 - lineProgress.value),
  }));

  const pencilAnimatedStyle = useAnimatedStyle(() => {
    const x = interpolate(pencilX.value, [0, 1], [8, 72]);
    const rotate = interpolate(
      pencilX.value,
      [0, 0.3, 0.7, 1],
      [-5, 3, -3, 5]
    );
    return {
      transform: [
        { translateX: x },
        { rotate: `${rotate}deg` },
      ],
    };
  });

  const dot1Style = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const dot2Style = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const dot3Style = useAnimatedStyle(() => ({ opacity: dot3.value }));

  if (type === 'pencil') {
    return (
      <View style={styles.container}>
        <View style={styles.pencilContainer}>
          <Svg width="90" height="36" viewBox="0 0 90 36">
            {/* Animated line being drawn */}
            <AnimatedPath
              d="M8 28 L72 28"
              stroke="#A78BFA"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="80"
              animatedProps={lineAnimatedProps}
            />
            {/* Static baseline */}
            <Line
              x1="8"
              y1="28"
              x2="72"
              y2="28"
              stroke="#7C3AED"
              strokeWidth="2"
              strokeLinecap="round"
              opacity={0.3}
            />
          </Svg>
          {/* Animated Pencil */}
          <Animated.View style={[styles.pencil, pencilAnimatedStyle]}>
            <Svg width="20" height="20" viewBox="0 0 20 20">
              {/* Pencil body */}
              <Path
                d="M14 2 L17 5 L6 16 L3 16 L3 13 Z"
                fill="#FCD34D"
                stroke="#F59E0B"
                strokeWidth="1"
              />
              {/* Pencil tip */}
              <Path
                d="M3 16 L1 19 L6 18 L6 16 Z"
                fill="#92400E"
              />
              {/* Pencil wood */}
              <Path
                d="M14 2 L15 1 L18 4 L17 5 Z"
                fill="#FDE68A"
              />
            </Svg>
          </Animated.View>
        </View>
        <Text style={styles.loaderText}>Preparing your workspace</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.dotsRow}>
        <Text style={styles.loaderText}>Preparing your dashboard</Text>
        <View style={styles.dots}>
          <Animated.Text style={[styles.dot, dot1Style]}>.</Animated.Text>
          <Animated.Text style={[styles.dot, dot2Style]}>.</Animated.Text>
          <Animated.Text style={[styles.dot, dot3Style]}>.</Animated.Text>
        </View>
      </View>
    </View>
  );
};

export default StudyLoader;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  loaderText: {
    fontSize: 15,
    color: '#E9D5FF',
    fontFamily: fontFamily.nunitoSemiBold,
    letterSpacing: 0.3,
  },
  dots: {
    flexDirection: 'row',
    marginLeft: 2,
  },
  dot: {
    fontSize: 16,
    color: '#E9D5FF',
    fontFamily: fontFamily.nunitoBold,
  },
  pencilContainer: {
    width: 90,
    height: 36,
    position: 'relative',
    marginBottom: 8,
  },
  pencil: {
    position: 'absolute',
    top: 6,
    left: 0,
  },
});
