import { Platform } from 'react-native';

interface ShadowProps {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation?: number;
}

interface ShadowStyle {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
}

export const getShadowStyle = (props: ShadowProps): ShadowStyle => {
  if (Platform.OS === 'web') {
    // On web, shadows are handled via CSS boxShadow in conditional styles
    // Return an empty object - styles will be ignored gracefully
    return {};
  }

  // For native platforms, use standard shadow properties
  return {
    shadowColor: props.shadowColor,
    shadowOffset: props.shadowOffset,
    shadowOpacity: props.shadowOpacity,
    shadowRadius: props.shadowRadius,
    elevation: props.elevation || 5,
  };
};