import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { theme } from '@/constants/global-theme';

const LOGO = require('@/assets/images/icon.png');

const QUICK_ACTIONS = [
  { id: 'send', label: 'Send', icon: 'arrow-up-circle' as const },
  { id: 'bills', label: 'Bills', icon: 'flash' as const },
  { id: 'card', label: 'Cards', icon: 'card' as const },
  { id: 'insights', label: 'Insights', icon: 'pie-chart' as const },
  { id: 'history', label: 'History', icon: 'time' as const },
] as const;

export default function HomeScreen() {
  const [command, setCommand] = useState('');
  const arrowScale = useRef(new Animated.Value(1)).current;

  const hints = useMemo(
    () => ['Send ₦5,000 to Tobi.', 'Pay my airtime ₦1,000.', 'Show my spending insights.'],
    [],
  );

  const isCommandEmpty = useMemo(() => command.trim().length === 0, [command]);

  const handleSubmitCommand = useCallback(() => {
    const trimmed = command.trim();
    if (!trimmed) {
      return;
    }
    /**
     * TODO: Wire this to the conversational AI command handler.
     * Example:
     *   await assistant.executeCommand(trimmed);
     */
    setCommand('');
  }, [command]);

  const handleArrowPressIn = useCallback(() => {
    Animated.timing(arrowScale, {
      toValue: 0.92,
      duration: 110,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [arrowScale]);

  const handleArrowPressOut = useCallback(() => {
    Animated.spring(arrowScale, {
      toValue: 1,
      tension: 160,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [arrowScale]);

  const handleNavigateTransactions = useCallback(() => {
    router.push('/transactions');
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <LinearGradient
          colors={['rgba(255,255,255,0.04)', 'rgba(86,229,164,0.05)', 'rgba(5,5,5,0.9)']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.9, y: 1 }}
        />

        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.brandLogo}>
              <Image source={LOGO} style={styles.brandImage} contentFit="contain" />
            </View>
            <Text style={styles.brandName}>whizer</Text>
          </View>
          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Pressable
                onPressIn={handleArrowPressIn}
                onPressOut={handleArrowPressOut}
                onPress={handleNavigateTransactions}
                hitSlop={10}
              >
                <Animated.View
                  style={[styles.balanceArrowWrapper, { transform: [{ scale: arrowScale }] }]}
                >
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.text} />
                </Animated.View>
              </Pressable>
            </View>
            <Text style={styles.balanceValue}>₦125,500.00</Text>
          </View>
        </View>

        <View style={styles.chatArea}>
          <View style={styles.chatGlass}>
            <LinearGradient
              colors={['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.chatPlaceholder}>
              Ask Whizer anything — send money, check balance, or pay bills.
            </Text>
          </View>
        </View>

        <View style={styles.hintsWrapper}>
          {hints.map(hint => (
            <View key={hint} style={styles.hintChip}>
              <Ionicons name="sparkles" size={16} color={theme.colors.success} />
              <Text style={styles.hintText}>{hint}</Text>
            </View>
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActions}
        >
          {QUICK_ACTIONS.map(action => (
            <TouchableOpacity key={action.id} style={styles.actionCard} activeOpacity={0.85}>
              <LinearGradient
                colors={['rgba(86,229,164,0.18)', 'rgba(255,255,255,0.04)']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
              />
              <Ionicons name={action.icon} size={20} color="rgba(255,255,255,0.9)" />
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <KeyboardAvoidingView
          style={styles.inputWrapper}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Type or say a command…"
              placeholderTextColor="rgba(255,255,255,0.45)"
              selectionColor={theme.colors.success}
              cursorColor={theme.colors.success}
              value={command}
              onChangeText={setCommand}
              onSubmitEditing={handleSubmitCommand}
              returnKeyType="send"
              blurOnSubmit
            />
            <View style={styles.inputActions}>
              <TouchableOpacity
                style={[
                  styles.iconButton,
                  styles.sendButton,
                  isCommandEmpty && styles.sendButtonDisabled,
                ]}
                activeOpacity={0.85}
                onPress={handleSubmitCommand}
                disabled={isCommandEmpty}
              >
                <LinearGradient
                  colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)']}
                  style={[StyleSheet.absoluteFill, { opacity: isCommandEmpty ? 0.4 : 1 }]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                />
                <Ionicons
                  name="arrow-up"
                  size={18}
                  color={isCommandEmpty ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.9)'}
                />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconButton, styles.micButton]} activeOpacity={0.9}>
                <LinearGradient
                  colors={['rgba(86,229,164,0.9)', 'rgba(86,229,164,0.65)']}
                  style={StyleSheet.absoluteFill}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                />
                <Ionicons name="mic" size={22} color={theme.colors.background} />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.micHint}>Tap to speak. Whizer listens in real-time.</Text>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 24,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandLogo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(28,28,28,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  brandImage: {
    width: '70%',
    height: '70%',
  },
  brandName: {
    color: theme.colors.text,
    fontSize: 20,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontFamily: theme.font.family.semiBold,
  },
  balanceCard: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: theme.shape.radius.large,
    backgroundColor: 'rgba(24, 24, 24, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 6,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  balanceArrowWrapper: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceValue: {
    color: theme.colors.text,
    fontSize: 20,
    letterSpacing: 0.5,
    fontFamily: theme.font.family.bold,
  },
  chatArea: {
    flex: 1,
  },
  chatGlass: {
    flex: 1,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(12,12,12,0.62)',
    padding: 28,
    justifyContent: 'center',
  },
  chatPlaceholder: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 18,
    lineHeight: 28,
    letterSpacing: 0.3,
    fontFamily: theme.font.family.regular,
  },
  hintsWrapper: {
    gap: 10,
  },
  hintChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: theme.shape.radius.large,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  hintText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 14,
    fontFamily: theme.font.family.medium,
  },
  quickActions: {
    gap: 12,
    paddingVertical: 6,
  },
  actionCard: {
    width: 110,
    height: 90,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(20,20,20,0.86)',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  actionLabel: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 13,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  inputWrapper: {
    gap: 12,
  },
  inputContainer: {
    position: 'relative',
    borderRadius: 28,
    backgroundColor: 'rgba(16,16,16,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 4,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  textInput: {
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: theme.font.family.regular,
    paddingRight: 120,
    minHeight: 54,
  },
  inputActions: {
    position: 'absolute',
    right: 12,
    top: 8,
    flexDirection: 'row',
    gap: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sendButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sendButtonDisabled: {
    borderColor: 'rgba(255,255,255,0.04)',
  },
  micButton: {
    shadowColor: 'rgba(86, 229, 164, 0.6)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  micHint: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    letterSpacing: 0.4,
    textAlign: 'center',
    fontFamily: theme.font.family.medium,
  },
});
