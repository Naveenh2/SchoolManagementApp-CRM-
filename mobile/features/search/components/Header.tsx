import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@core/theme/colors';
import { fontFamily } from '@core/theme/fonts';
import { RootStackParamList } from '@navigation/types';

interface Props {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  transparent?: boolean;
  tintColor?: string;
}

const Header: React.FC<Props> = ({
  title,
  showBack,
  onBack,
  rightAction,
  transparent = false,
  tintColor,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const insets = useSafeAreaInsets();

  const activeTintColor = tintColor || (transparent ? colors.white : colors.black);

  const handleBack = () => {
    if (onBack) onBack();
    else navigation.goBack();
  };

  const goToSearch = useCallback(() => {
    navigation.navigate('Search', {});
  }, [navigation]);

  // Don't show search icon if we're already on Search screen
  const isSearchScreen = route.name === 'Search';

  return (
    <View style={[
      styles.container, 
      { paddingTop: Math.max(insets.top, 12), height: Math.max(insets.top + 50, 80) },
      transparent && styles.transparent
    ]}>
      <StatusBar barStyle={transparent ? "light-content" : "dark-content"} />
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity onPress={handleBack} style={styles.iconButton}>
            <MaterialIcons name="arrow-back" size={24} color={activeTintColor} />
          </TouchableOpacity>
        ) : (
          <View style={[styles.logoContainer, transparent && styles.logoContainerTransparent]}>
             <Ionicons name="school" size={24} color={transparent ? colors.white : colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.center}>
        {title && <Text style={[styles.title, { color: activeTintColor }]} numberOfLines={1}>{title}</Text>}
      </View>

      <View style={styles.right}>
        {!isSearchScreen && (
          <TouchableOpacity onPress={goToSearch} style={styles.iconButton}>
            <MaterialIcons name="search" size={28} color={activeTintColor} />
          </TouchableOpacity>
        )}
        {rightAction}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    zIndex: 999,
    width: '100%',
  },
  transparent: {
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  left: {
    width: 60,
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 44,
  },
  title: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 18,
    color: colors.black,
  },
  iconButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
  },
  logoContainer: {
    width: 40,
    height: 40,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainerTransparent: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  placeholder: {
    width: 44,
  },
});

export default memo(Header);