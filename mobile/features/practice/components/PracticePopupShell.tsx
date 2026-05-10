import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

type PracticePopupShellProps = {
  children: React.ReactNode;
  tint: 'dark' | 'light';
  cardStyle?: StyleProp<ViewStyle>;
};

export default function PracticePopupShell({ children, tint, cardStyle }: PracticePopupShellProps) {
  return (
    <View style={styles.backdrop}>
      <BlurView intensity={32} tint={tint} style={StyleSheet.absoluteFillObject} />
      <View style={[styles.overlayTint, tint === 'dark' ? styles.overlayDark : styles.overlayLight]} />
      <View style={cardStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
  },
  overlayTint: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayDark: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  overlayLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
});
