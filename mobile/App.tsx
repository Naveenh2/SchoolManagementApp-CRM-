import 'react-native-gesture-handler';
import 'react-native-reanimated';
import React from 'react';
import { View, ActivityIndicator, StyleSheet, Platform, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppNavigator } from '@navigation/AppNavigator';

import { AuthProvider } from '@features/auth/context/AuthContext';
import { ThemeProvider } from '@shared/context/ThemeContext';
import { AvatarProvider } from '@features/shop/context/AvatarContext';
import { DropdownProvider } from '@navigation/context/DropdownContext';

import { useFonts } from 'expo-font';
import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
  wrapper: {
    ...(Platform.OS === 'web' 
      ? { width: '100%', height: SCREEN_HEIGHT }
      : { flex: 1 }
    ),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F0F1A',
  },
  mobileContainer: {
    width: Platform.OS === 'web' ? 380 : 360,
    height: Platform.OS === 'web' ? '98%' : 'auto',
    maxHeight: Platform.OS === 'web' ? SCREEN_HEIGHT * 0.98 : '90%',
    backgroundColor: 'white',
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative', // Ensure absolute children are contained
    ...(Platform.OS === 'web'
      ? { boxShadow: '0px 5px 10px 0px rgba(0, 0, 0, 0.25)' }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: 0.25,
          shadowRadius: 10,
          elevation: 10,
        }
    ),
  },
});

export default function App() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  // ⏳ Wait for fonts before rendering UI
  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#0F0F1A',
        }}
      >
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <View style={styles.wrapper}>
              <View style={styles.mobileContainer}>
                <AvatarProvider>
                  <DropdownProvider>
                    <StatusBar style="auto" />
                    <AppNavigator />
                  </DropdownProvider>
                </AvatarProvider>
              </View>
            </View>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AvatarProvider>
            <DropdownProvider>
              <StatusBar style="auto" />
              <AppNavigator />
            </DropdownProvider>
          </AvatarProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}