import React, { useEffect, useMemo, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Animated
} from 'react-native';
import { fontFamily } from '@core/theme/fonts';

interface SuccessOverlayProps {
  visible: boolean;
  message: string;
  onClose: () => void;
}

export const SuccessOverlay: React.FC<SuccessOverlayProps> = ({ 
  visible, 
  message, 
  onClose 
}) => {
  const scaleAnim = useMemo(() => new Animated.Value(0), []);
  const opacityAnim = useMemo(() => new Animated.Value(0), []);
  const isPurchaseMessage = useMemo(() => message.includes('You unlocked'), [message]);

  const hide = React.useCallback(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.8,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  }, [scaleAnim, opacityAnim, onClose]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        hide();
      }, 3500);

      return () => clearTimeout(timer);
    }
  }, [visible, scaleAnim, opacityAnim, hide]);

  if (!visible) return null;

  return (
    <Animated.View style={[
      styles.container,
      {
        opacity: opacityAnim,
        transform: [{ scale: scaleAnim }]
      }
    ]}>
      <View style={[
        styles.messageBox,
        isPurchaseMessage && styles.orangeMessageBox
      ]}>
        <Text style={[
          styles.messageText,
          isPurchaseMessage && styles.orangeMessageText
        ]}>{message}</Text>
      </View>

      <View style={styles.particleContainer}>
        {Array.from({ length: 25 }, (_, i) => (
          <Particle key={i} />
        ))}
      </View>
    </Animated.View>
  );
};

const PARTICLE_COLORS = ['#FBBF24', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];

const Particle = () => {
  const anim = useMemo(() => new Animated.Value(0), []);
  // Use state for random values to ensure they are generated only once after mount
  const [randomValues] = useState(() => ({
    x: Math.random() * 300 - 150,
    y: Math.random() * 300 - 150,
    rot: Math.random() * 360,
    size: 4 + Math.random() * 8,
    delay: Math.random() * 500,
    colorIndex: Math.floor(Math.random() * PARTICLE_COLORS.length),
    duration: 1500 + Math.random() * 1000,
  }));

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: randomValues.duration,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, randomValues.delay);

    return () => clearTimeout(timer);
  }, [anim, randomValues.delay, randomValues.duration]);

  const { x, y, rot, size } = randomValues;
  const color = PARTICLE_COLORS[randomValues.colorIndex];

  return (
    <Animated.View style={[
      styles.particle,
      {
        width: size,
        height: size * 1.5, // rectangular paper shape
        backgroundColor: color,
        opacity: anim.interpolate({ 
          inputRange: [0, 0.3, 0.7, 1], 
          outputRange: [0, 1, 1, 0] 
        }),
        transform: [
          { 
            translateX: anim.interpolate({ 
              inputRange: [0, 1], 
              outputRange: [0, x] 
            }) 
          },
          { 
            translateY: anim.interpolate({ 
              inputRange: [0, 1], 
              outputRange: [0, y] 
            }) 
          },
          { 
            rotate: anim.interpolate({ 
              inputRange: [0, 1], 
              outputRange: [`0deg`, `${rot}deg`] 
            }) 
          },
          { scale: anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 1.3, 0.7] }) },
        ],
      }
    ]} />
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
    zIndex: 1000,
  },
  messageBox: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: '#6366f1',
    borderRadius: 24,
    minWidth: 260,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  orangeMessageBox: {
    backgroundColor: '#F59E0B',
    shadowColor: '#F59E0B',
  },
  messageText: {
    color: 'white',
    fontSize: 16,
    fontFamily: fontFamily.nunitoExtraBold,
    textAlign: 'center',
    letterSpacing: 0.5,
    lineHeight: 20,
  },
  orangeMessageText: {
    fontSize: 18,
    lineHeight: 22,
  },
  particleContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  particle: {
    position: 'absolute',
    left: '50%',
    top: '50%',
  }
});