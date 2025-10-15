import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import type { Theme } from '@/constants/global-theme';
import { useTheme } from '@/hooks/use-theme';

const LOGO = require('@/assets/icon.png');
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
type VoiceModule = typeof import('@react-native-voice/voice');
type SpeechResultsEvent = import('@react-native-voice/voice').SpeechResultsEvent;
type SpeechPartialResultsEvent = import('@react-native-voice/voice').SpeechPartialResultsEvent;
type SpeechErrorEvent = import('@react-native-voice/voice').SpeechErrorEvent;
type IntentResponse = {
  intent: string;
  amount?: number;
  recipient?: string;
  bank?: string;
  confirmationMessage?: string;
};
const VOICE_UNAVAILABLE_MESSAGE = VOICE_UNAVAILABLE_MESSAGE;

const QUICK_ACTIONS = [
  { id: 'send', label: 'Send', icon: 'arrow-up-circle' as const },
  { id: 'bills', label: 'Bills', icon: 'flash' as const },
  { id: 'card', label: 'Cards', icon: 'card' as const },
  { id: 'insights', label: 'Insights', icon: 'pie-chart' as const },
  { id: 'history', label: 'History', icon: 'time' as const },
] as const;

export default function HomeScreen() {
  const [command, setCommand] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);
  const [intentData, setIntentData] = useState<IntentResponse | null>(null);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const arrowScale = useRef(new Animated.Value(1)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;
  const commandInFlightRef = useRef<string | null>(null);
  const voiceModuleRef = useRef<VoiceModule | null>(null);
  const [isVoiceModuleAvailable, setIsVoiceModuleAvailable] = useState(false);
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const hints = useMemo(
    () => ['Send NGN 5,000 to Tobi.', 'Pay my airtime NGN 1,000.', 'Show my spending insights.'],
    [],
  );

  const isCommandEmpty = useMemo(() => command.trim().length === 0, [command]);
  const isSendDisabled = isCommandEmpty || isProcessingCommand;
  const backgroundGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? ['rgba(255,255,255,0.04)', 'rgba(86,229,164,0.05)', 'rgba(5,5,5,0.9)']
        : ['rgba(0,0,0,0.04)', 'rgba(86,229,164,0.1)', 'rgba(255,255,255,0.95)'],
    [theme.mode],
  );
  const quickActionGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? ['rgba(86,229,164,0.18)', 'rgba(255,255,255,0.04)']
        : ['rgba(46,204,143,0.2)', 'rgba(0,0,0,0.04)'],
    [theme.mode],
  );
  const sendButtonGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)']
        : ['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.02)'],
    [theme.mode],
  );
  const micGradient = useMemo(
    () =>
      isRecording
        ? ['rgba(86,229,164,1)', 'rgba(86,229,164,0.8)']
        : theme.mode === 'dark'
          ? ['rgba(86,229,164,0.9)', 'rgba(86,229,164,0.65)']
          : ['rgba(46,204,143,0.92)', 'rgba(46,204,143,0.68)'],
    [isRecording, theme.mode],
  );
  const chatGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']
        : ['rgba(0,0,0,0.04)', 'rgba(0,0,0,0.02)'],
    [theme.mode],
  );
  const placeholderColor = theme.mode === 'dark' ? 'rgba(255,255,255,0.45)' : 'rgba(16,16,24,0.45)';
  const secondaryIconColor = theme.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(16,16,24,0.9)';
  const secondaryIconMuted = theme.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(16,16,24,0.4)';
  const waveStyle = {
    opacity: waveAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.45, 0],
    }),
    transform: [
      {
        scale: waveAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.6],
        }),
      },
    ],
  };
  const micHintText =
    voiceError ??
    (isRecording
      ? 'Listening...'
      : isProcessingCommand
        ? 'Analyzing your command...'
        : 'Tap to speak or type your instruction.');
  const startListening = useCallback(async () => {
    const voiceModule = voiceModuleRef.current;
    if (!voiceModule) {
      setVoiceError(VOICE_UNAVAILABLE_MESSAGE);
      return;
    }
    try {
      setVoiceError(null);
      setRecognizedText('');
      await voiceModule.default.start('en-NG');
      setIsRecording(true);
    } catch (error) {
      setVoiceError('Unable to access microphone.');
      console.error('Voice start error:', error);
    }
  }, []);

  const stopListening = useCallback(async () => {
    const voiceModule = voiceModuleRef.current;
    try {
      if (voiceModule) {
        await voiceModule.default.stop();
      }
    } catch (error) {
      console.error('Voice stop error:', error);
    } finally {
      setIsRecording(false);
    }
  }, []);

  const handleToggleRecording = useCallback(() => {
    if (isProcessingCommand) {
      return;
    }
    if (!voiceModuleRef.current) {
      setVoiceError(VOICE_UNAVAILABLE_MESSAGE);
      return;
    }
    if (isRecording) {
      stopListening().catch(() => undefined);
    } else {
      startListening().catch(() => undefined);
    }
  }, [isProcessingCommand, isRecording, startListening, stopListening]);

  const processCommand = useCallback(
    async (rawCommand: string, origin: 'voice' | 'text' = 'text') => {
      const trimmed = rawCommand.trim();
      if (!trimmed || isProcessingCommand) {
        return;
      }
      setVoiceError(null);
      setIsProcessingCommand(true);
      commandInFlightRef.current = trimmed;
      try {
        const response = await fetch(`${API_BASE_URL}/ai/intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: trimmed }),
        });
        if (!response.ok) {
          throw new Error(`Intent request failed with status ${response.status}`);
        }
        const data: IntentResponse = await response.json();
        setIntentData(data);
        setConfirmationVisible(true);
      } catch (error) {
        console.error('Intent processing error:', error);
        const fallbackMessage =
          origin === 'voice'
            ? 'We could not understand that. Please try again.'
            : 'Unable to process your request. Please try again.';
        setVoiceError(fallbackMessage);
        Alert.alert('Unable to process command', fallbackMessage);
      } finally {
        if (commandInFlightRef.current === trimmed) {
          commandInFlightRef.current = null;
        }
        setIsProcessingCommand(false);
      }
    },
    [isProcessingCommand],
  );

  const handleSubmitCommand = useCallback(() => {
    const trimmed = command.trim();
    if (!trimmed) {
      return;
    }
    setRecognizedText(trimmed);
    processCommand(trimmed, 'text').catch(() => undefined);
  }, [command, processCommand]);

  const handleChangeCommand = useCallback(
    (text: string) => {
      setCommand(text);
      if (voiceError && voiceError !== VOICE_UNAVAILABLE_MESSAGE) {
        setVoiceError(null);
      }
      if (!isRecording) {
        setRecognizedText(text);
      }
    },
    [isRecording, voiceError],
  );

  const handleSpeechResults = useCallback(
    (event: SpeechResultsEvent) => {
      const text = event.value?.[0];
      if (!text) {
        return;
      }
      setRecognizedText(text);
      setCommand(text);
      if (commandInFlightRef.current || isProcessingCommand) {
        return;
      }
      stopListening().catch(() => undefined);
      processCommand(text, 'voice').catch(() => undefined);
    },
    [isProcessingCommand, processCommand, stopListening],
  );

  const handleSpeechPartialResults = useCallback((event: SpeechPartialResultsEvent) => {
    const partial = event.value?.[0];
    if (partial) {
      setRecognizedText(partial);
      setCommand(partial);
    }
  }, []);

  const handleSpeechError = useCallback((event: SpeechErrorEvent) => {
    console.error('Voice error:', event);
    setVoiceError(event.error?.message ?? 'Voice recognition failed. Please try again.');
    setIsRecording(false);
  }, []);

  const formatCurrency = useCallback((value?: number) => {
    if (typeof value !== 'number') {
      return 'N/A';
    }
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(value);
  }, []);

  const handleConfirmTransaction = useCallback(() => {
    if (!intentData) {
      return;
    }
    const amountLabel = formatCurrency(intentData.amount);
    setConfirmationVisible(false);
    setVoiceError(null);
    Alert.alert(
      'Transaction initiated',
      intentData.confirmationMessage ??
        `${intentData.bank ?? 'Bank'} - ${intentData.recipient ?? 'Recipient'} - ${amountLabel}`,
    );
    setIntentData(null);
    setCommand('');
    setRecognizedText('');
  }, [formatCurrency, intentData]);

  const handleCancelConfirmation = useCallback(() => {
    setConfirmationVisible(false);
    setIntentData(null);
    setVoiceError(null);
  }, []);

  useEffect(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const voice = require('@react-native-voice/voice') as VoiceModule;
      voiceModuleRef.current = voice;
      setIsVoiceModuleAvailable(true);
    } catch (error) {
      console.warn(
        'Voice module unavailable in this environment. Build a development client to enable voice commands.',
        error,
      );
      setIsVoiceModuleAvailable(false);
      setVoiceError(prev => prev ?? VOICE_UNAVAILABLE_MESSAGE);
    }
  }, []);

  useEffect(() => {
    const voice = voiceModuleRef.current;
    if (!voice) {
      return;
    }

    voice.default.onSpeechStart = () => {
      setVoiceError(null);
    };
    voice.default.onSpeechResults = handleSpeechResults;
    voice.default.onSpeechPartialResults = handleSpeechPartialResults;
    voice.default.onSpeechError = handleSpeechError;
    voice.default.onSpeechEnd = () => setIsRecording(false);

    return () => {
      voice.default.destroy().catch(() => undefined);
      if (typeof voice.default.removeAllListeners === 'function') {
        voice.default.removeAllListeners();
      }
    };
  }, [handleSpeechError, handleSpeechPartialResults, handleSpeechResults, isVoiceModuleAvailable]);

  useEffect(() => {
    if (!isRecording) {
      waveAnim.stopAnimation(() => waveAnim.setValue(0));
      return;
    }
    waveAnim.setValue(0);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [isRecording, waveAnim]);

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
          colors={backgroundGradient}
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
            <LinearGradient colors={chatGradient} style={StyleSheet.absoluteFill} />
            {isProcessingCommand ? (
              <Text style={styles.processingText}>Analyzing your command...</Text>
            ) : recognizedText ? (
              <View style={styles.recognizedWrapper}>
                <Text style={styles.recognizedLabel}>Command preview</Text>
                <Text style={styles.recognizedCommand}>{recognizedText}</Text>
              </View>
            ) : voiceError ? (
              <Text style={styles.errorText}>{voiceError}</Text>
            ) : (
              <Text style={styles.chatPlaceholder}>
                Ask Whizer anything - send money, check balance, or pay bills.
              </Text>
            )}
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
                colors={quickActionGradient}
                style={StyleSheet.absoluteFill}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
              />
              <Ionicons name={action.icon} size={20} color={secondaryIconColor} />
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
              placeholder="Type or say a command..."
              placeholderTextColor={placeholderColor}
              selectionColor={theme.colors.success}
              cursorColor={theme.colors.success}
              value={command}
              onChangeText={handleChangeCommand}
              onSubmitEditing={handleSubmitCommand}
              returnKeyType="send"
              blurOnSubmit
            />
            <View style={styles.inputActions}>
              <TouchableOpacity
                style={[
                  styles.iconButton,
                  styles.sendButton,
                  isSendDisabled && styles.sendButtonDisabled,
                ]}
                activeOpacity={0.85}
                onPress={handleSubmitCommand}
                disabled={isSendDisabled}
              >
                <LinearGradient
                  colors={sendButtonGradient}
                  style={[StyleSheet.absoluteFill, { opacity: isSendDisabled ? 0.4 : 1 }]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                />
                <Ionicons
                  name="arrow-up"
                  size={18}
                  color={isSendDisabled ? secondaryIconMuted : secondaryIconColor}
                />
              </TouchableOpacity>
              <View style={styles.micWrapper}>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.micRipple, isRecording ? waveStyle : styles.micRippleHidden]}
                />
                <TouchableOpacity
                  style={[
                    styles.iconButton,
                    styles.micButton,
                    isRecording && styles.micButtonActive,
                    (!isVoiceModuleAvailable || isProcessingCommand) && styles.micButtonDisabled,
                  ]}
                  activeOpacity={0.9}
                  onPress={handleToggleRecording}
                  disabled={isProcessingCommand || !isVoiceModuleAvailable}
                >
                  <LinearGradient
                    colors={micGradient}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0.2, y: 0 }}
                    end={{ x: 0.8, y: 1 }}
                  />
                  <Ionicons
                    name={isRecording ? 'stop' : 'mic'}
                    size={isRecording ? 18 : 22}
                    color={theme.colors.background}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          <Text style={styles.micHint}>{micHintText}</Text>
        </KeyboardAvoidingView>

        {intentData && (
          <Modal
            transparent
            animationType="fade"
            visible={confirmationVisible}
            onRequestClose={handleCancelConfirmation}
          >
            <View style={styles.confirmationBackdrop}>
              <View style={styles.confirmationCard}>
                <Text style={styles.confirmationTitle}>Confirm Transfer</Text>
                <Text style={styles.confirmationSummary}>
                  Please confirm the details detected from your command.
                </Text>

                <View style={styles.confirmationLine}>
                  <Text style={styles.confirmationLabel}>Intent</Text>
                  <Text style={styles.confirmationValue}>{intentData.intent ?? 'Unknown'}</Text>
                </View>
                <View style={styles.confirmationLine}>
                  <Text style={styles.confirmationLabel}>Amount</Text>
                  <Text style={styles.confirmationValue}>{formatCurrency(intentData.amount)}</Text>
                </View>
                <View style={styles.confirmationLine}>
                  <Text style={styles.confirmationLabel}>Recipient</Text>
                  <Text style={styles.confirmationValue}>
                    {intentData.recipient ?? 'Not provided'}
                  </Text>
                </View>
                <View style={styles.confirmationLine}>
                  <Text style={styles.confirmationLabel}>Bank</Text>
                  <Text style={styles.confirmationValue}>{intentData.bank ?? 'Not provided'}</Text>
                </View>

                <View style={styles.confirmationActions}>
                  <TouchableOpacity
                    style={[styles.confirmationButton, styles.confirmationButtonSecondary]}
                    onPress={handleCancelConfirmation}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.confirmationButtonText,
                        styles.confirmationButtonTextSecondary,
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.confirmationButton, styles.confirmationButtonPrimary]}
                    onPress={handleConfirmTransaction}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[styles.confirmationButtonText, styles.confirmationButtonTextPrimary]}
                    >
                      Confirm
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}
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
      paddingTop: 20,
      paddingBottom: 24,
      gap: 24,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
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
      backgroundColor: theme.mode === 'dark' ? 'rgba(28,28,28,0.9)' : 'rgba(255,255,255,0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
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
      backgroundColor: theme.mode === 'dark' ? 'rgba(24, 24, 24, 0.92)' : 'rgba(255,255,255,0.92)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
      gap: 6,
    },
    balanceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    balanceLabel: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(16,16,24,0.55)',
      fontSize: 12,
      letterSpacing: 0.4,
      fontFamily: theme.font.family.medium,
    },
    balanceArrowWrapper: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(12,12,16,0.12)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(12,12,16,0.04)',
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
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,12,16,0.08)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(12,12,12,0.62)' : 'rgba(255,255,255,0.8)',
      padding: 28,
      justifyContent: 'center',
    },
    chatPlaceholder: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(16,16,24,0.6)',
      fontSize: 18,
      lineHeight: 28,
      letterSpacing: 0.3,
      fontFamily: theme.font.family.regular,
    },
    processingText: {
      color: theme.colors.success,
      fontSize: 16,
      fontFamily: theme.font.family.medium,
    },
    recognizedWrapper: {
      gap: 6,
    },
    recognizedLabel: {
      color: 'rgba(255,255,255,0.6)',
      fontSize: 13,
      letterSpacing: 0.4,
      fontFamily: theme.font.family.medium,
    },
    recognizedCommand: {
      color: theme.colors.text,
      fontSize: 18,
      lineHeight: 26,
      letterSpacing: 0.3,
      fontFamily: theme.font.family.semiBold,
    },
    errorText: {
      color: theme.colors.error,
      fontSize: 16,
      fontFamily: theme.font.family.medium,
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
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,12,16,0.05)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
    },
    hintText: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.74)' : 'rgba(16,16,24,0.7)',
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
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(20,20,20,0.86)' : 'rgba(255,255,255,0.86)',
      marginRight: 12,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      overflow: 'hidden',
    },
    actionLabel: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.84)' : 'rgba(16,16,24,0.82)',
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
      backgroundColor: theme.mode === 'dark' ? 'rgba(16,16,16,0.94)' : 'rgba(255,255,255,0.94)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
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
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.08)',
    },
    sendButtonDisabled: {
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(12,12,16,0.06)',
    },
    micWrapper: {
      position: 'relative',
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    micRipple: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: 22,
      backgroundColor: 'rgba(86,229,164,0.25)',
    },
    micRippleHidden: {
      opacity: 0,
    },
    micButton: {
      shadowColor: 'rgba(86, 229, 164, 0.6)',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.25,
      shadowRadius: 24,
      elevation: 12,
    },
    micButtonActive: {
      shadowOpacity: 0.4,
    },
    micButtonDisabled: {
      opacity: 0.55,
    },
    micHint: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(16,16,24,0.45)',
      fontSize: 12,
      letterSpacing: 0.4,
      textAlign: 'center',
      fontFamily: theme.font.family.medium,
    },
    confirmationBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    confirmationCard: {
      width: '100%',
      borderRadius: theme.shape.radius.xLarge,
      backgroundColor: theme.mode === 'dark' ? 'rgba(16,16,16,0.96)' : 'rgba(255,255,255,0.96)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,12,16,0.1)',
      paddingVertical: 28,
      paddingHorizontal: 22,
      gap: 16,
    },
    confirmationTitle: {
      color: theme.colors.text,
      fontSize: 18,
      fontFamily: theme.font.family.semiBold,
      letterSpacing: 0.4,
      textAlign: 'center',
    },
    confirmationSummary: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.65)' : 'rgba(16,16,24,0.7)',
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      fontFamily: theme.font.family.regular,
    },
    confirmationLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(16,16,24,0.06)',
      borderRadius: theme.shape.radius.medium,
      paddingVertical: 10,
      paddingHorizontal: 14,
      gap: 12,
    },
    confirmationLabel: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(16,16,24,0.6)',
      fontSize: 13,
      fontFamily: theme.font.family.medium,
    },
    confirmationValue: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.semiBold,
    },
    confirmationActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 6,
    },
    confirmationButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: theme.shape.radius.large,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    confirmationButtonPrimary: {
      backgroundColor: theme.colors.success,
      borderColor: 'rgba(86,229,164,0.6)',
    },
    confirmationButtonSecondary: {
      backgroundColor: 'transparent',
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(16,16,24,0.2)',
    },
    confirmationButtonText: {
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: theme.font.family.medium,
      letterSpacing: 0.4,
    },
    confirmationButtonTextPrimary: {
      color: '#050505',
    },
    confirmationButtonTextSecondary: {
      color: theme.colors.text,
    },
  });
