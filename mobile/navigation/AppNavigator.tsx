import React, { useContext } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AuthContext } from '@features/auth/context/AuthContext';
import LoginScreen from '@features/auth/screens/LoginScreen';
import HomeScreen from '@features/dashboard/screens/DashboardScreen';
import MainTabScreen from '@navigation/MainTabScreen';
import TopicDetailScreen from '@features/revision/screens/TopicDetailScreen';
import CalendarScreen from '@features/calendar/screens/CalendarScreen';
import SearchScreen from '@features/search/screens/SearchScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// 🌙 Custom navigation theme (dark UI to match purple design)
const MyTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#0F0F1A', // dark background behind screens
  },
};

export function AppNavigator() {
  const authContext = useContext(AuthContext)!;

  if (authContext.loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#0F0F1A', // matches theme
        }}
      >
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={MyTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {authContext.user ? (
          <>
            <Stack.Screen name="MainTab" component={MainTabScreen} />
            <Stack.Screen name="TopicDetail" component={TopicDetailScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Calendar" component={CalendarScreen} />
            <Stack.Screen name="Search" component={SearchScreen} />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}