import { useTheme } from '@shared/context/ThemeContext';
import { colors } from '@core/theme/colors';

export function useThemeColors() {
  const { isDark } = useTheme();

  if (isDark) {
    return {
      background: '#0F0F1A',
      surface: '#1A1B2E',
      card: '#24283B',
      text: '#FFFFFF',
      textSecondary: '#CCCCCC',
      textMuted: '#9CA3AF',
      border: 'rgba(255,255,255,0.12)',
      input: '#1A1B2E',
      overlay: 'rgba(0,0,0,0.7)',
      tag: '#2D3748',
      primary: colors.primary,
      success: colors.success,
      warning: colors.warning,
      error: colors.error,
      info: '#3B82F6',
      shadow: 'rgba(0,0,0,0.4)',
      white: '#FFFFFF',
      transparent: 'transparent',
      isDark: true,
    };
  } else {
    return {
      background: colors.offWhite,
      surface: '#FFFFFF',
      card: '#FFFFFF',
      text: colors.black,
      textSecondary: colors.darkGray,
      textMuted: '#6B7280',
      border: colors.lightGray,
      input: '#F3F4F6',
      overlay: 'rgba(0,0,0,0.5)',
      tag: '#E5E7EB',
      primary: colors.primary,
      success: colors.success,
      warning: colors.warning,
      error: colors.error,
      info: '#3B82F6',
      shadow: colors.shadow,
      white: '#FFFFFF',
      transparent: 'transparent',
      isDark: false,
    };
  }
}
