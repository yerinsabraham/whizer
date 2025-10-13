import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

import { theme } from '@/constants/global-theme';
import { STORAGE_KEYS } from '@/constants/storage';

type Slide = {
  id: string;
  headline: string;
};

const SLIDES: Slide[] = [
  {
    id: 'speak',
    headline: 'Send money as easily as you speak.',
  },
  {
    id: 'any-app',
    headline: 'Pay directly from any app.',
  },
  {
    id: 'assistant',
    headline: 'Your AI-driven money assistant.',
  },
];

const { width } = Dimensions.get('window');
const ITEM_SPACING = 32;

export default function OnboardingScreen() {
  const listRef = useRef<FlatList<Slide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;

  const viewConfig = useRef({
    viewAreaCoveragePercentThreshold: 55,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index: number | null }[] }) => {
      if (viewableItems[0]?.index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const handleComplete = useCallback(async () => {
    try {
      const isAvailable = await SecureStore.isAvailableAsync();
      if (isAvailable) {
        await SecureStore.setItemAsync(STORAGE_KEYS.hasOnboarded, 'true');
      }
    } catch (error) {
      console.warn('Failed to persist onboarding status', error);
    } finally {
      router.replace('/welcome');
    }
  }, []);

  const handleNext = useCallback(() => {
    const nextIndex = Math.min(activeIndex + 1, SLIDES.length - 1);
    if (nextIndex === activeIndex) {
      handleComplete();
      return;
    }

    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  }, [activeIndex, handleComplete]);

  const handleSkip = useCallback(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, []);

  const gradientStops = useMemo(
    () =>
      ['rgba(255, 255, 255, 0.04)', 'rgba(158, 158, 158, 0.08)', 'rgba(11, 11, 11, 0.6)'] as const,
    [],
  );

  const onScroll = useMemo(
    () =>
      Animated.event<NativeSyntheticEvent<NativeScrollEvent>>(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false },
      ),
    [scrollX],
  );

  const renderItem = useCallback(
    ({ item }: { item: Slide }) => (
      <View style={[styles.slide, { width }]}>
        <Animated.View style={styles.card}>
          <Text style={styles.headline}>{item.headline}</Text>
        </Animated.View>
      </View>
    ),
    [],
  );

  const keyExtractor = useCallback((slide: Slide) => slide.id, []);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient
        colors={['#050505', '#0B0B0B', '#15181C'] as const}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.glowWrapper]}>
        <LinearGradient
          colors={gradientStops}
          style={styles.glow}
          start={{ x: 0.2, y: 0.1 }}
          end={{ x: 0.9, y: 0.8 }}
        />
      </Animated.View>

      <View style={styles.header}>
        <TouchableOpacity style={styles.skip} onPress={handleSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <Animated.FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        contentContainerStyle={styles.listContent}
        onScroll={onScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewConfig}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {SLIDES.map((_, index) => {
            const inputRange = [(index - 1) * width, index * width, (index + 1) * width];

            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 24, 8],
              extrapolate: 'clamp',
            });

            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                  },
                ]}
              />
            );
          })}
        </View>

        {activeIndex < SLIDES.length - 1 ? (
          <TouchableOpacity style={styles.nextButton} onPress={handleNext} activeOpacity={0.85}>
            <Text style={styles.nextText}>Next</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.cta} onPress={handleComplete} activeOpacity={0.9}>
            <Text style={styles.ctaText}>Get Started</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  glowWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: width * 0.45,
    opacity: 0.6,
  },
  header: {
    paddingHorizontal: ITEM_SPACING,
    paddingTop: 12,
    alignItems: 'flex-end',
  },
  skip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipText: {
    color: theme.colors.accent,
    fontSize: 14,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  listContent: {
    alignItems: 'center',
  },
  slide: {
    paddingHorizontal: ITEM_SPACING,
    justifyContent: 'center',
  },
  card: {
    padding: 32,
    borderRadius: 28,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.shadow.neumorphic.light,
    shadowOffset: {
      width: -theme.shadow.neumorphic.offset.x,
      height: -theme.shadow.neumorphic.offset.y,
    },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 18,
  },
  headline: {
    color: theme.colors.text,
    fontSize: 32,
    lineHeight: 40,
    fontFamily: theme.font.family.semiBold,
  },
  footer: {
    paddingHorizontal: ITEM_SPACING,
    paddingBottom: 32,
    gap: 24,
  },
  pagination: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 8,
    backgroundColor: theme.colors.accent,
  },
  nextButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: theme.shape.radius.medium,
    borderWidth: 1,
    borderColor: 'rgba(158, 158, 158, 0.4)',
  },
  nextText: {
    color: theme.colors.text,
    fontSize: 16,
    letterSpacing: 0.6,
    fontFamily: theme.font.family.semiBold,
  },
  cta: {
    backgroundColor: theme.colors.success,
    paddingVertical: 18,
    borderRadius: theme.shape.radius.large,
    alignItems: 'center',
    shadowColor: 'rgba(86, 229, 164, 0.4)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  ctaText: {
    color: theme.colors.background,
    fontSize: 18,
    letterSpacing: 0.8,
    fontFamily: theme.font.family.bold,
  },
});
