import React, { useState, useRef, useEffect } from 'react';
import { withDelay, withSpring } from 'react-native-reanimated';

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { useAuth } from '@core/hooks/useAuth';
import CustomInput from '@shared/components/CustomInput';
import { validateLogin } from '@core/utils/validators';
import { fontFamily } from '@core/theme/fonts';
import prepdhaLogo from '@assets/prepdha-logo.png';

export default function LoginScreen() {
  const [schoolKeyword, setSchoolKeyword] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const { login, loading: authLoading } = useAuth();

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  // Smooth Easing Out
  const easeOut = Easing.out(Easing.exp);

  // Logo Animation
  const logoOpacity = useSharedValue(0);
  const logoFloat = useSharedValue(0);

  // Card Animation
  const cardOpacity = useSharedValue(0);
  const cardTranslateY = useSharedValue(50);
  const cardScale = useSharedValue(0.95);

  // Welcome Text
  const welcomeOpacity = useSharedValue(0);
  const waveRotation = useSharedValue(0);
  const welcomeTranslateY = useSharedValue(40); // start below position

  // Background Blobs
  const blob1Scale = useSharedValue(1);
  const blob1X = useSharedValue(0);
  const blob2Scale = useSharedValue(1);
  const blob2Y = useSharedValue(0);
  const blob3Scale = useSharedValue(1);
  const blob3X = useSharedValue(0);

  useEffect(() => {
    // 1. Logo Fade In & Float
    logoOpacity.value = withTiming(1, { duration: 700, easing: easeOut });
    logoFloat.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // 1. opacity first
    cardOpacity.value = withTiming(1, {
      duration: 300,
    });

    // 2. slide UP (visible motion)
    cardTranslateY.value = withDelay(
      100,
      withSpring(0, {
        damping: 10,
        stiffness: 90,
      })
    );

    // 3. slight overshoot scale (gives "pop")
    cardScale.value = withDelay(
      150,
      withSpring(1, {
        damping: 12,
        stiffness: 120,
      })
    );

    // 3. Welcome Text Fade In (Safe sequence approach)
    welcomeOpacity.value = withSequence(
      withTiming(0, { duration: 400 }), // Fake delay
      withTiming(1, { duration: 600, easing: easeOut })
    );

    // 4. Emoji Wave (more swing)
    waveRotation.value = withRepeat(
      withSequence(
        withTiming(25, { duration: 400, easing: Easing.inOut(Easing.ease) }),
        withTiming(-10, { duration: 400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // 5. Background Blobs (Slow, 6-10s loop)
    blob1Scale.value = withRepeat(withTiming(1.2, { duration: 6000, easing: Easing.inOut(Easing.ease) }), -1, true);
    blob1X.value = withRepeat(withTiming(30, { duration: 8000, easing: Easing.inOut(Easing.ease) }), -1, true);

    blob2Scale.value = withRepeat(withTiming(1.3, { duration: 7500, easing: Easing.inOut(Easing.ease) }), -1, true);
    blob2Y.value = withRepeat(withTiming(-40, { duration: 9000, easing: Easing.inOut(Easing.ease) }), -1, true);

    blob3Scale.value = withRepeat(withTiming(1.15, { duration: 6500, easing: Easing.inOut(Easing.ease) }), -1, true);
    blob3X.value = withRepeat(withTiming(-30, { duration: 7000, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);

  const handleLogin = async () => {
    const validationErrors = validateLogin(username, password);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setIsLoading(true);

    try {
      await login({ schoolKeyword, username, password });
    } catch (error: unknown) {
      const err = error as { message?: string; response?: { data?: unknown } };
      console.error('Login error:', err.response?.data || err.message);
      // Show "Invalid user" error in UI instead of Alert
      setErrors(['Invalid user']);
    } finally {
      setIsLoading(false);
    }
  };

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoFloat.value }],
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [
      { translateY: cardTranslateY.value },
      { scale: cardScale.value }
    ],
  }));

  const welcomeStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
  }));

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${waveRotation.value}deg` }],
  }));

  const blob1Style = useAnimatedStyle(() => ({
    transform: [{ scale: blob1Scale.value }, { translateX: blob1X.value }],
  }));

  const blob2Style = useAnimatedStyle(() => ({
    transform: [{ scale: blob2Scale.value }, { translateY: blob2Y.value }],
  }));

  const blob3Style = useAnimatedStyle(() => ({
    transform: [{ scale: blob3Scale.value }, { translateX: blob3X.value }],
  }));

  if (authLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </SafeAreaView>
    );
  }

  const content = (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={styles.mainContent}>

        {/* Top Section */}
        <View style={styles.topSection}>
          <Animated.Image
            source={prepdhaLogo}
            style={[styles.logoImage, logoStyle]}
            resizeMode="contain"
            accessibilityLabel="Prepdha logo"
          />
          <Text style={styles.tagline}>EMPOWER YOUR CLASSROOM</Text>
          <Text style={styles.description}>
            Structured study materials, proven tools, real-time{'\n'}insights, AI-powered analysis, all in one place.
          </Text>
        </View>

        {/* Original White Card but with Animations */}
        <Animated.View style={[styles.card, cardAnimatedStyle]}>
          <Animated.View style={[styles.welcomeContainer, welcomeStyle]}>
            <Text style={styles.welcomeText}>Welcome Back </Text>
            <Animated.Text style={[styles.welcomeText, waveStyle]}>👋</Animated.Text>
          </Animated.View>

          {/* Form - Restored to pure functional non-animated wrappers to prevent touch/visibility bugs */}
          <View style={styles.form}>
            {/* Show Invalid user error at top of form */}
            {errors.includes('Invalid user') && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Invalid user</Text>
              </View>
            )}

            <CustomInput
              label="School Keyword"
              value={schoolKeyword}
              onChangeText={setSchoolKeyword}
              placeholder="e.g. prepdha"
            />

            <CustomInput
              label="Username (Login ID)"
              value={username}
              onChangeText={setUsername}
              placeholder="Enter your username"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              blurOnSubmit={false}
            />

<CustomInput
              ref={passwordRef}
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              showToggle
              isPasswordVisible={isPasswordVisible}
              onTogglePassword={togglePasswordVisibility}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>

      </View>
    </ScrollView>
  );

  // Platform specific wrappers
  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#2E1065', '#6D28D9', '#7C3AED']} style={styles.gradientBackground}>
          <Animated.View pointerEvents="none" style={[styles.blob, styles.blob1, blob1Style]} />
          <Animated.View pointerEvents="none" style={[styles.blob, styles.blob2, blob2Style]} />
          <Animated.View pointerEvents="none" style={[styles.blob, styles.blob3, blob3Style]} />
          {content}
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#2E1065', '#6D28D9', '#7C3AED']} style={styles.gradientBackground}>
        <Animated.View pointerEvents="none" style={[styles.blob, styles.blob1, blob1Style]} />
        <Animated.View pointerEvents="none" style={[styles.blob, styles.blob2, blob2Style]} />
        <Animated.View pointerEvents="none" style={[styles.blob, styles.blob3, blob3Style]} />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {content}
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradientBackground: { flex: 1 },

  // Background blobs (Original transparent white)
  blob: {
    position: 'absolute',
    borderRadius: 9999,
  },
  blob1: {
    width: 300,
    height: 300,
    top: -100,
    left: -100,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  blob2: {
    width: 200,
    height: 200,
    bottom: 100,
    right: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  blob3: {
    width: 150,
    height: 150,
    top: '50%',
    right: -50,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },

  mainContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },

  topSection: {
    alignItems: 'center',
    gap: 6,
  },

  logoImage: {
    width: 160,
    height: 48,
    marginBottom: 4,
  },

  tagline: {
    fontSize: 16,
    color: '#E9D5FF',
    fontFamily: fontFamily.nunitoBold,
    marginTop: 2,
  },

  description: {
    fontSize: 14,
    color: '#E9D5FF',
    fontFamily: fontFamily.nunitoRegular,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: 0,
    lineHeight: 16,
  },

  // Original White Card
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 16,
    paddingVertical: 20,
    marginTop: 20,
    marginBottom: 20,
  },

  welcomeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },

  welcomeText: {
    fontSize: 18,
    color: '#1E293B',
    fontFamily: fontFamily.nunitoBold,
    textAlign: 'center',
  },

  form: {
    gap: 0,
  },

  errorContainer: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },

  errorText: {
    color: '#DC2626',
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
  },

  button: {
    backgroundColor: '#7C3AED',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },

  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: fontFamily.nunitoBold,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2E1065',
  },
});
