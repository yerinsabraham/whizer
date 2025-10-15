import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  FadeInRight,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import type { Theme } from '@/constants/global-theme';
import { useTheme } from '@/hooks/use-theme';
import { useSettingsStore, type WakeWord } from '@/stores/settings-store';

const WAKE_WORD_OPTIONS = [
  { id: 'hey-whizer', label: 'Hey Whizer' },
  { id: 'whizer', label: 'Whizer' },
  { id: 'none', label: 'None' },
] as const satisfies readonly { id: WakeWord; label: string }[];

export default function SettingsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const themeMode = useSettingsStore(state => state.theme);
  const wakeWord = useSettingsStore(state => state.wakeWord);
  const setTheme = useSettingsStore(state => state.setTheme);
  const setWakeWord = useSettingsStore(state => state.setWakeWord);

  const [segmentedWidth, setSegmentedWidth] = useState(0);
  const [aboutVisible, setAboutVisible] = useState(false);

  const indicatorTranslate = useSharedValue(0);
  const toastOpacity = useSharedValue(0);
  const toastTranslate = useSharedValue(12);
  const aboutOpacity = useSharedValue(0);
  const aboutScale = useSharedValue(0.96);

  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aboutTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const optionWidth = segmentedWidth / WAKE_WORD_OPTIONS.length;

  useEffect(() => {
    const currentIndex = Math.max(
      0,
      WAKE_WORD_OPTIONS.findIndex(option => option.id === wakeWord),
    );
    indicatorTranslate.value = withTiming(currentIndex * optionWidth, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  }, [indicatorTranslate, optionWidth, wakeWord]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (aboutTimeoutRef.current) {
        clearTimeout(aboutTimeoutRef.current);
      }
    };
  }, []);

  const toastStyle = useAnimatedStyle(() => ({
    opacity: toastOpacity.value,
    transform: [{ translateY: toastTranslate.value }],
  }));

  const indicatorStyle = useAnimatedStyle(() => ({
    width: optionWidth,
    transform: [{ translateX: indicatorTranslate.value }],
  }));

  const aboutBackdropStyle = useAnimatedStyle(() => ({
    opacity: aboutOpacity.value,
  }));

  const aboutCardStyle = useAnimatedStyle(() => ({
    opacity: aboutOpacity.value,
    transform: [{ scale: aboutScale.value }],
  }));

  const triggerToast = useCallback(() => {
    toastOpacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
    toastTranslate.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = setTimeout(() => {
      toastOpacity.value = withTiming(0, { duration: 220, easing: Easing.in(Easing.cubic) });
      toastTranslate.value = withTiming(12, { duration: 220, easing: Easing.in(Easing.cubic) });
    }, 2200);
  }, [toastOpacity, toastTranslate]);

  const openAbout = useCallback(() => {
    setAboutVisible(true);
    requestAnimationFrame(() => {
      aboutOpacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) });
      aboutScale.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    });
  }, [aboutOpacity, aboutScale]);

  const closeAbout = useCallback(() => {
    aboutOpacity.value = withTiming(0, { duration: 200, easing: Easing.inOut(Easing.cubic) });
    aboutScale.value = withTiming(0.96, { duration: 200, easing: Easing.inOut(Easing.cubic) });
    if (aboutTimeoutRef.current) {
      clearTimeout(aboutTimeoutRef.current);
    }
    aboutTimeoutRef.current = setTimeout(() => setAboutVisible(false), 220);
  }, [aboutOpacity, aboutScale]);

  const handleToggleTheme = useCallback(async () => {
    await Haptics.selectionAsync();
    setTheme(themeMode === 'dark' ? 'light' : 'dark');
  }, [setTheme, themeMode]);

  const handleWakeWordChange = useCallback(
    async (option: WakeWord) => {
      if (option === wakeWord) {
        return;
      }
      await Haptics.selectionAsync();
      setWakeWord(option);
      triggerToast();
    },
    [setWakeWord, triggerToast, wakeWord],
  );

  const handleNavigatePrivacy = useCallback(async () => {
    await Haptics.selectionAsync();
    router.push('/settings/privacy');
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleLinkPress = useCallback((url: string) => {
    Linking.openURL(url).catch(() => undefined);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Animated.ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.headerBack} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Animated.View entering={FadeInRight.duration(320)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Appearance</Text>
            <Text style={styles.sectionSubtitle}>Choose your theme.</Text>
          </View>
          <View style={styles.sectionBody}>
            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.toggleLabel}>Dark Mode</Text>
                <Text style={styles.toggleHint}>
                  {themeMode === 'dark'
                    ? 'Whizer signature aesthetic is active.'
                    : 'Switch back to Whizer’s dark canvas.'}
                </Text>
              </View>
              <Switch
                value={themeMode === 'dark'}
                onValueChange={handleToggleTheme}
                thumbColor={theme.colors.text}
                trackColor={{
                  false: 'rgba(12,12,16,0.18)',
                  true: 'rgba(86,229,164,0.35)',
                }}
                ios_backgroundColor="rgba(12,12,16,0.18)"
              />
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInRight.delay(70).duration(320)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Voice Settings</Text>
            <Text style={styles.sectionSubtitle}>Choose your wake word.</Text>
          </View>
          <View style={styles.sectionBody}>
            <View
              style={styles.segmented}
              onLayout={event => setSegmentedWidth(event.nativeEvent.layout.width)}
            >
              <Animated.View style={[styles.segmentedIndicator, indicatorStyle]} />
              {WAKE_WORD_OPTIONS.map(option => {
                const isActive = option.id === wakeWord;
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={styles.segmentedOption}
                    activeOpacity={0.85}
                    onPress={() => handleWakeWordChange(option.id)}
                  >
                    <Text style={[styles.segmentedLabel, isActive && styles.segmentedLabelActive]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInRight.delay(140).duration(320)} style={styles.section}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.listItem}
            onPress={handleNavigatePrivacy}
          >
            <View style={styles.listIcon}>
              <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.text} />
            </View>
            <View style={styles.listContent}>
              <Text style={styles.listTitle}>Privacy & Security</Text>
              <Text style={styles.listSubtitle}>Biometrics, 2FA, clear data.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.muted} />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInRight.delay(210).duration(320)} style={styles.section}>
          <TouchableOpacity activeOpacity={0.85} style={styles.listItem} onPress={openAbout}>
            <View style={styles.listIcon}>
              <Ionicons name="information-circle-outline" size={18} color={theme.colors.text} />
            </View>
            <View style={styles.listContent}>
              <Text style={styles.listTitle}>About Whizer</Text>
              <Text style={styles.listSubtitle}>Version info, terms, and links.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.muted} />
          </TouchableOpacity>
        </Animated.View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[styles.toast, toastStyle]}>
        <Ionicons name="sparkles" size={16} color={theme.colors.text} />
        <Text style={styles.toastText}>Voice wake word updated.</Text>
      </Animated.View>

      {aboutVisible && (
        <Modal transparent animationType="none" visible={aboutVisible} onRequestClose={closeAbout}>
          <Animated.View style={[styles.aboutBackdrop, aboutBackdropStyle]}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeAbout}
            />
            <Animated.View
              style={[styles.aboutCard, aboutCardStyle]}
              entering={FadeInUp.duration(320)}
            >
              <View style={styles.aboutLogo}>
                <Ionicons name="planet-outline" size={28} color={theme.colors.text} />
              </View>
              <Text style={styles.aboutVersion}>Version 1.0.0</Text>
              <Text style={styles.aboutTagline}>Whizer — The AI layer for money movement.</Text>
              <View style={styles.aboutLinks}>
                <TouchableOpacity onPress={() => handleLinkPress('https://whizer.money/terms')}>
                  <Text style={styles.aboutLink}>Terms</Text>
                </TouchableOpacity>
                <View style={styles.aboutLinkDivider} />
                <TouchableOpacity onPress={() => handleLinkPress('https://whizer.money/privacy')}>
                  <Text style={styles.aboutLink}>Privacy Policy</Text>
                </TouchableOpacity>
                <View style={styles.aboutLinkDivider} />
                <TouchableOpacity onPress={() => handleLinkPress('https://whizer.money')}>
                  <Text style={styles.aboutLink}>Website</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.aboutClose} activeOpacity={0.85} onPress={closeAbout}>
                <Text style={styles.aboutCloseText}>Close</Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    container: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 24,
      paddingBottom: 48,
      paddingTop: 28,
      gap: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    headerBack: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,12,16,0.08)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.1)',
    },
    headerTitle: {
      color: theme.colors.text,
      fontSize: 20,
      fontFamily: theme.font.family.semiBold,
      letterSpacing: 0.4,
    },
    headerSpacer: {
      width: 38,
    },
    section: {
      borderRadius: theme.shape.radius.xLarge,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.1)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(12,12,12,0.9)' : 'rgba(255,255,255,0.92)',
      padding: 20,
      gap: 16,
    },
    sectionHeader: {
      gap: 6,
    },
    sectionBody: {
      gap: 16,
    },
    sectionTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontFamily: theme.font.family.semiBold,
      letterSpacing: 0.4,
    },
    sectionSubtitle: {
      color: theme.colors.muted,
      fontSize: 13,
      fontFamily: theme.font.family.regular,
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    toggleLabel: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.medium,
    },
    toggleHint: {
      color: theme.colors.muted,
      fontSize: 13,
      fontFamily: theme.font.family.regular,
      marginTop: 2,
      maxWidth: 220,
    },
    segmented: {
      position: 'relative',
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.shape.radius.large,
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(12,12,16,0.05)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
      overflow: 'hidden',
    },
    segmentedIndicator: {
      position: 'absolute',
      top: 3,
      bottom: 3,
      borderRadius: theme.shape.radius.large,
      backgroundColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.18)' : 'rgba(46,204,143,0.18)',
    },
    segmentedOption: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
    },
    segmentedLabel: {
      color: theme.colors.muted,
      fontSize: 14,
      fontFamily: theme.font.family.medium,
    },
    segmentedLabelActive: {
      color: theme.colors.text,
    },
    listItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    listIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,12,16,0.08)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
    },
    listContent: {
      flex: 1,
      gap: 4,
    },
    listTitle: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.medium,
    },
    listSubtitle: {
      color: theme.colors.muted,
      fontSize: 13,
      fontFamily: theme.font.family.regular,
    },
    toast: {
      position: 'absolute',
      left: 24,
      right: 24,
      bottom: 32,
      paddingVertical: 12,
      paddingHorizontal: 18,
      borderRadius: theme.shape.radius.large,
      backgroundColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.16)' : 'rgba(46,204,143,0.18)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.4)' : 'rgba(46,204,143,0.28)',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    toastText: {
      color: theme.colors.text,
      fontSize: 13,
      fontFamily: theme.font.family.medium,
    },
    aboutBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    aboutCard: {
      width: '100%',
      borderRadius: theme.shape.radius.xLarge,
      backgroundColor: theme.mode === 'dark' ? 'rgba(12,12,12,0.96)' : 'rgba(255,255,255,0.96)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
      paddingHorizontal: 24,
      paddingVertical: 28,
      alignItems: 'center',
      gap: 16,
    },
    aboutLogo: {
      width: 68,
      height: 68,
      borderRadius: 34,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,12,16,0.1)',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.06)',
    },
    aboutVersion: {
      color: theme.colors.muted,
      fontSize: 13,
      fontFamily: theme.font.family.medium,
    },
    aboutTagline: {
      color: theme.colors.text,
      fontSize: 15,
      textAlign: 'center',
      fontFamily: theme.font.family.medium,
      lineHeight: 22,
    },
    aboutLinks: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    aboutLink: {
      color: theme.colors.success,
      fontSize: 13,
      fontFamily: theme.font.family.medium,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    aboutLinkDivider: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.muted,
    },
    aboutClose: {
      marginTop: 4,
      paddingVertical: 10,
      paddingHorizontal: 18,
      borderRadius: theme.shape.radius.medium,
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
    },
    aboutCloseText: {
      color: theme.colors.text,
      fontSize: 14,
      fontFamily: theme.font.family.medium,
      letterSpacing: 0.3,
    },
  });
