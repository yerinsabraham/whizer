import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { theme } from '@/constants/global-theme';
import { STORAGE_KEYS } from '@/constants/storage';

const AnimatedGradient = Animated.createAnimatedComponent(LinearGradient);
const AnimatedImage = Animated.createAnimatedComponent(Image);

const LOGO = require('@/assets/images/icon.png');

const BACKGROUND_COLORS = ['#050505', '#0B0B0B', '#111216'] as const;
const GLOW_COLORS = [
  'rgba(255,255,255,0.12)',
  'rgba(158,158,158,0.04)',
  'rgba(0,0,0,0.6)',
] as const;

export default function Splash() {
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.85);
  const glowOpacity = useSharedValue(0.7);
  const glowScale = useSharedValue(0.95);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });

    logoScale.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });

    glowOpacity.value = withRepeat(
      withTiming(0.9, { duration: 2200, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );

    glowScale.value = withRepeat(
      withTiming(1.05, { duration: 2400, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );

    const timer = setTimeout(async () => {
      try {
        const hasOnboarded = await SecureStore.getItemAsync(STORAGE_KEYS.hasOnboarded);
        router.replace(hasOnboarded ? '/welcome' : '/onboarding');
      } catch {
        router.replace('/onboarding');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [glowOpacity, glowScale, logoOpacity, logoScale]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient style={StyleSheet.absoluteFill} colors={BACKGROUND_COLORS} />
      <AnimatedGradient
        colors={GLOW_COLORS}
        style={[styles.glow, glowStyle]}
        start={{ x: 0.1, y: 0.2 }}
        end={{ x: 0.9, y: 0.8 }}
      />
      <View style={styles.logoContainer}>
        <AnimatedImage style={[styles.logo, logoStyle]} source={LOGO} contentFit="contain" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.7,
    borderRadius: 420,
  },
  logoContainer: {
    width: 220,
    height: 220,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    shadowColor: 'rgba(255, 255, 255, 0.35)',
    shadowOffset: { width: -12, height: -12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 18,
  },
  logo: {
    width: '70%',
    height: '70%',
  },
});
