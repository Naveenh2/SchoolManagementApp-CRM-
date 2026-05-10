import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity, Animated } from 'react-native';
import { WeakTopic } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface Props {
  topics: WeakTopic[];
}

type RootStackParamList = {
  TopicDetail: { topicId: number };
};

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_MARGIN = 16;
const CARD_GAP = 12; // Space between cards
const CARD_WIDTH = SCREEN_WIDTH - (CARD_MARGIN * 2); 
const AUTOPLAY_DELAY = 3000;

export function WeakTopicsSection({ topics }: Props) {
  const theme = useThemeColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isDark = theme.background === '#0F0F1A';
  
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const [scrollX] = useState(() => new Animated.Value(0));

  // Ensure accuracy values are numeric
  const normalizedTopics = (topics || []).map(t => ({
    ...t,
    accuracy: Number(t.accuracy) || 0,
  }));

  // Autoplay effect - uses ref to avoid recreating interval on scroll
  const activeIndexRef = useRef(activeIndex);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    if (normalizedTopics.length <= 1) return;

    const interval = setInterval(() => {
      const nextIndex = (activeIndexRef.current + 1) % normalizedTopics.length;
      scrollViewRef.current?.scrollTo({
        x: nextIndex * (CARD_WIDTH + CARD_GAP),
        animated: true,
      });
    }, AUTOPLAY_DELAY);

    return () => clearInterval(interval);
  }, [normalizedTopics.length]);

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: false,
      listener: (event: { nativeEvent: { contentOffset: { x: number } } }) => {
        const xOffset = event.nativeEvent.contentOffset.x;
        const index = Math.floor(xOffset / (CARD_WIDTH + CARD_GAP) + 0.5);
        if (activeIndex !== index) {
          setActiveIndex(index);
        }
      },
    }
  );

  if (normalizedTopics.length === 0) {
    return (
      <View style={[
        styles.emptyCard, 
        { 
          backgroundColor: isDark ? `${theme.success}10` : '#F0FDF9', 
          borderColor: theme.success,
          borderBottomWidth: 8,
        }
      ]}>
        <Text style={[styles.title, { color: theme.text }]}>No Weak Topics!</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          You are doing great! Keep it up.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={CARD_WIDTH + CARD_GAP}
        snapToAlignment="center"
        decelerationRate="fast"
        contentContainerStyle={styles.scrollContent}
      >
        {normalizedTopics.map((topic, i) => (
          <TouchableOpacity
            key={topic.id}
            activeOpacity={0.9}
            style={[
              styles.topicCard,
              { 
                backgroundColor: isDark ? `${theme.warning}10` : '#FFFBEB', 
                borderColor: theme.warning,
                borderBottomWidth: 8,
                marginRight: i === normalizedTopics.length - 1 ? 0 : CARD_GAP,
              }
            ]}
            onPress={() => navigation.navigate('TopicDetail', { topicId: topic.id })}
          >
            <View style={styles.cardContent}>
              <Text style={[styles.topicTitle, { color: theme.text }]} numberOfLines={2}>
                {topic.title}
              </Text>
              <Text style={[styles.accuracyText, { color: theme.textSecondary }]}>
                Accuracy: <Text style={{ fontFamily: fontFamily.nunitoBold }}>{topic.accuracy}%</Text>
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Progress Indicators */}
      {normalizedTopics.length > 1 && (
        <View style={[styles.pagination, { backgroundColor: `${theme.card}B3`, borderColor: theme.border }]}>
          {normalizedTopics.map((_, i) => {
            const width = scrollX.interpolate({
              inputRange: [
                (i - 1) * (CARD_WIDTH + CARD_GAP),
                i * (CARD_WIDTH + CARD_GAP),
                (i + 1) * (CARD_WIDTH + CARD_GAP),
              ],
              outputRange: [8, 20, 8],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  { 
                    width,
                    backgroundColor: i === activeIndex ? theme.text : theme.textMuted 
                  }
                ]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  scrollContent: {
    paddingHorizontal: CARD_MARGIN, // Side padding for the scrollable area
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 2,
    padding: 32,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    width: CARD_WIDTH,
    alignSelf: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  topicCard: {
    width: CARD_WIDTH,
    borderRadius: 24,
    borderWidth: 2,
    height: 180,
    alignSelf: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 22,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 15,
    textAlign: 'center',
  },
  topicTitle: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 28,
  },
  accuracyText: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 16,
  },
  pagination: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
