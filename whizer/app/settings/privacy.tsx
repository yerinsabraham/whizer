import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import type { Theme } from '@/constants/global-theme';
import { useTheme } from '@/hooks/use-theme';

export default function PrivacySettingsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [biometricsEnabled, setBiometricsEnabled] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const handleToggleBiometrics = useCallback(async () => {
    await Haptics.selectionAsync();
    setBiometricsEnabled(prev => !prev);
  }, []);

  const handleToggleTwoFactor = useCallback(async () => {
    await Haptics.selectionAsync();
    setTwoFactorEnabled(prev => !prev);
  }, []);

  const handleClearData = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Clear App Data',
      'This removes locally cached preferences such as wake words and onboarding status from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear data',
          style: 'destructive',
          onPress: () => {
            // TODO: Wire this to a data clearing routine.
          },
        },
      ],
    );
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.headerBack} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy & Security</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Animated.View entering={FadeInRight.duration(320)} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Biometrics</Text>
              <Text style={styles.rowSubtitle}>
                Secure high-risk actions with Face ID or Touch ID.
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={handleToggleBiometrics}
              thumbColor={theme.colors.text}
              trackColor={{
                false: 'rgba(12,12,16,0.18)',
                true: 'rgba(86,229,164,0.35)',
              }}
              ios_backgroundColor="rgba(12,12,16,0.18)"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Two-Factor Authentication</Text>
              <Text style={styles.rowSubtitle}>
                Add an extra confirmation step for logins and transactions.
              </Text>
            </View>
            <Switch
              value={twoFactorEnabled}
              onValueChange={handleToggleTwoFactor}
              thumbColor={theme.colors.text}
              trackColor={{
                false: 'rgba(12,12,16,0.18)',
                true: 'rgba(86,229,164,0.35)',
              }}
              ios_backgroundColor="rgba(12,12,16,0.18)"
            />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInRight.delay(80).duration(320)} style={styles.card}>
          <TouchableOpacity
            style={styles.dangerItem}
            activeOpacity={0.85}
            onPress={handleClearData}
          >
            <View style={styles.dangerIcon}>
              <Ionicons name="trash-outline" size={18} color={theme.colors.surface} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.dangerTitle}>Clear app data</Text>
              <Text style={styles.rowSubtitle}>
                Remove local caches, voice settings, and onboarding progress.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.muted} />
          </TouchableOpacity>
        </Animated.View>
      </View>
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
      paddingHorizontal: 24,
      paddingTop: 28,
      paddingBottom: 48,
      gap: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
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
    card: {
      borderRadius: theme.shape.radius.xLarge,
      backgroundColor: theme.mode === 'dark' ? 'rgba(12,12,12,0.92)' : 'rgba(255,255,255,0.94)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
      padding: 20,
      gap: 16,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      justifyContent: 'space-between',
    },
    rowText: {
      flex: 1,
      gap: 6,
    },
    rowTitle: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.medium,
    },
    rowSubtitle: {
      color: theme.colors.muted,
      fontSize: 13,
      fontFamily: theme.font.family.regular,
      lineHeight: 19,
    },
    divider: {
      height: 1,
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,12,16,0.08)',
    },
    dangerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    dangerIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.error,
    },
    dangerTitle: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.semiBold,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
  });
