import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import {
  useAudioRecorder,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
  getRecordingPermissionsAsync,
  AudioQuality,
  IOSOutputFormat,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import type { Theme } from '@/constants/global-theme';
import { useTheme } from '@/hooks/use-theme';
import {
  type ChatMessage,
  type ChatSession,
  useChatStore,
} from '@/stores/chat-store';
import { useShallow } from 'zustand/react/shallow';
import type { PermissionResponse, RecordingOptions } from 'expo-audio';

const LOGO = require('@/assets/icon.png');
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
const VOICE_UNAVAILABLE_MESSAGE =
  'Microphone access is unavailable. Please enable it in settings to use voice commands.';

const RECORDING_OPTIONS: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 96000,
  android: {
    extension: '.m4a',
    outputFormat: 'mpeg4',
    audioEncoder: 'aac',
  },
  ios: {
    extension: '.m4a',
    audioQuality: AudioQuality.HIGH,
    outputFormat: IOSOutputFormat.MPEG4AAC,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 128000,
  },
};

type IntentAction = {
  type: 'transfer' | 'airtime' | 'bill' | 'unknown';
  amount?: number | null;
  currency: string;
  beneficiary: {
    name?: string | null;
    bank?: string | null;
    account_number?: string | null;
    contact_id?: string | null;
  };
  missing_fields: string[];
  validation?: {
    status: 'passed' | 'failed' | 'unverified';
    verified_name?: string | null;
    match_score?: number | null;
    reason?: string | null;
    follow_up_question?: string | null;
  } | null;
};

type IntentResponse = {
  text: string;
  actions: IntentAction[];
  follow_up_question?: string | null;
  confidence: number;
};

const QUICK_ACTIONS = [
  { id: 'send-tobi', label: 'Send 5K to Tobi', text: 'Send NGN 5,000 to Tobi Adeyemi at GTBank.' },
  { id: 'airtime', label: 'Buy Airtime', text: 'Buy NGN 1,000 MTN airtime for my line.' },
  { id: 'insights', label: 'Insights', text: 'Show my spending insights for October.' },
] as const;

const historyFormatter = new Intl.DateTimeFormat('en-NG', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const amountFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
});

type ChatStyles = ReturnType<typeof createStyles>;

const ChatMessageBubble = ({
  message,
  theme,
  styles,
}: {
  message: ChatMessage;
  theme: Theme;
  styles: ChatStyles;
}) => {
  const isUser = message.role === 'user';
  const bubbleStyles = [
    styles.messageBubble,
    isUser ? styles.messageBubbleUser : styles.messageBubbleAssistant,
  ];

  return (
    <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAssistant]}>
      {!isUser ? (
        <View style={styles.assistantAvatar}>
          <Image source={LOGO} style={styles.assistantAvatarImage} contentFit="contain" />
        </View>
      ) : null}
      <View style={bubbleStyles}>
        <Text
          style={[
            styles.messageText,
            isUser ? styles.messageTextUser : styles.messageTextAssistant,
            { fontFamily: theme.font.family.regular },
          ]}
        >
          {message.content}
        </Text>
        <Text style={styles.messageTimestamp}>
          {historyFormatter.format(new Date(message.createdAt))}
        </Text>
      </View>
    </View>
  );
};

export default function HomeScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const backgroundGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? (['rgba(0,0,0,1)', 'rgba(10,10,10,0.94)', 'rgba(0,0,0,1)'] as const)
        : (['rgba(255,255,255,1)', 'rgba(240,255,250,0.85)', 'rgba(255,255,255,1)'] as const),
    [theme.mode],
  );
  const quickActionGradient = useMemo(
    () =>
      theme.mode === 'dark'
        ? (['rgba(86,229,164,0.2)', 'rgba(86,229,164,0.05)'] as const)
        : (['rgba(46,204,143,0.2)', 'rgba(255,255,255,0.05)'] as const),
    [theme.mode],
  );
  const accountBalance = useMemo(() => amountFormatter.format(125500), []);

  const {
    sessions,
    activeSessionId,
    hydrated,
    appendMessage,
    startNewSession,
    setActiveSession,
  } = useChatStore(
    useShallow(state => ({
      sessions: state.sessions,
      activeSessionId: state.activeSessionId,
      hydrated: state.hydrated,
      appendMessage: state.appendMessage,
      startNewSession: state.startNewSession,
      setActiveSession: state.setActiveSession,
    })),
  );

  const activeSession: ChatSession | undefined = useMemo(() => {
    if (!sessions.length) {
      return undefined;
    }
    if (activeSessionId) {
      return sessions.find(session => session.id === activeSessionId) ?? sessions[0];
    }
    return sessions[0];
  }, [activeSessionId, sessions]);

  const [command, setCommand] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [isVoiceSupported, setIsVoiceSupported] = useState(Platform.OS !== 'web');
  const [permissionResponse, setPermissionResponse] = useState<PermissionResponse | null>(null);

  const arrowScale = useRef(new Animated.Value(1)).current;
  const audioRecorder = useAudioRecorder(RECORDING_OPTIONS);
  const scrollRef = useRef<ScrollView | null>(null);
  const waveAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getRecordingPermissionsAsync()
      .then(response => setPermissionResponse(response))
      .catch(error => console.warn('Microphone permission check failed:', error));
  }, []);

  const requestPermission = useCallback(async () => {
    const response = await requestRecordingPermissionsAsync();
    setPermissionResponse(response);
    return response;
  }, []);

  const messages = activeSession?.messages ?? [];
  const isSendDisabled = command.trim().length === 0 || isProcessingCommand || isUploading;

  const micHintText = useMemo(() => {
    if (voiceError) {
      return voiceError;
    }
    if (isUploading) {
      return 'Processing voice command...';
    }
    if (isRecording) {
      return 'Listening...';
    }
    if (isProcessingCommand) {
      return 'Analyzing your request...';
    }
    return 'Tap the mic or type to chat with Whizer.';
  }, [isProcessingCommand, isRecording, isUploading, voiceError]);

  useEffect(() => {
    if (hydrated && sessions.length > 0 && !activeSession) {
      setActiveSession(sessions[0].id);
    }
  }, [activeSession, hydrated, sessions, setActiveSession]);

  useEffect(() => {
    if (permissionResponse?.status === 'granted') {
      setIsVoiceSupported(true);
      if (voiceError === VOICE_UNAVAILABLE_MESSAGE) {
        setVoiceError(null);
      }
    }
  }, [permissionResponse, voiceError]);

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

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  useEffect(
    () => () => {
      if (audioRecorder.isRecording) {
        void audioRecorder.stop().catch(() => undefined);
      }
      setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    },
    [audioRecorder],
  );

  const ensureMicrophonePermission = useCallback(async () => {
    if (Platform.OS === 'web') {
      setVoiceError('Voice commands are not supported in the web preview yet.');
      setIsVoiceSupported(false);
      return false;
    }

    try {
      const currentStatus =
        permissionResponse?.status ?? (await getRecordingPermissionsAsync()).status;
      if (currentStatus === 'granted') {
        setIsVoiceSupported(true);
        return true;
      }
      const result = await requestPermission();
      const granted = result?.status === 'granted';
      setIsVoiceSupported(granted);
      if (!granted) {
        setVoiceError(VOICE_UNAVAILABLE_MESSAGE);
        Alert.alert(
          'Microphone permission needed',
          'Please enable microphone access in your device settings to chat by voice.',
        );
      } else {
        setVoiceError(null);
      }
      return granted;
    } catch (error) {
      console.error('Microphone permission error:', error);
      setVoiceError('Unable to access the microphone. Please try again.');
      setIsVoiceSupported(false);
      return false;
    }
  }, [permissionResponse, requestPermission]);

  const appendUserMessage = useCallback(
    (content: string, meta?: Record<string, unknown>) => {
      if (!activeSession) {
        return;
      }
      const message: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content,
        createdAt: new Date().toISOString(),
        meta,
      };
      appendMessage(message, { sessionId: activeSession.id, updateTitle: true });
    },
    [activeSession, appendMessage],
  );

  const appendAssistantMessage = useCallback(
    (content: string, meta?: Record<string, unknown>) => {
      if (!activeSession) {
        return;
      }
      const message: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content,
        createdAt: new Date().toISOString(),
        meta,
      };
      appendMessage(message, { sessionId: activeSession.id });
    },
    [activeSession, appendMessage],
  );

  const startRecording = useCallback(async () => {
    if (isRecording || isProcessingCommand || isUploading) {
      return;
    }
    const hasPermission = await ensureMicrophonePermission();
    if (!hasPermission) {
      return;
    }
    try {
      setVoiceError(null);
      setCommand('Listening...');
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
        interruptionModeAndroid: 'duckOthers',
      });
      await audioRecorder.prepareToRecordAsync(RECORDING_OPTIONS);
      audioRecorder.record();
      setIsRecording(true);
    } catch (error) {
      console.error('Voice start error:', error);
      setVoiceError('Unable to start recording. Please try again.');
      setIsRecording(false);
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }, [
    audioRecorder,
    ensureMicrophonePermission,
    isProcessingCommand,
    isRecording,
    isUploading,
  ]);
  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!audioRecorder.isRecording) {
      setIsRecording(false);
      return null;
    }
    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      return uri ?? null;
    } catch (error) {
      console.error('Voice stop error:', error);
      setVoiceError('Unable to capture audio. Please try again.');
      return null;
    } finally {
      setIsRecording(false);
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }, [audioRecorder]);

  const formatIntentSummary = useCallback((intent: IntentResponse): string => {
    const lines: string[] = ['Here is what I understood:'];
    intent.actions.forEach((action, index) => {
      const amount =
        typeof action.amount === 'number' && !Number.isNaN(action.amount)
          ? amountFormatter.format(action.amount)
          : 'Amount pending';
      const bankLine = action.beneficiary.bank
        ? `${action.beneficiary.bank}${action.beneficiary.account_number ? ` (${action.beneficiary.account_number})` : ''}`
        : 'Bank pending';
      const recipient = action.beneficiary.name ?? action.beneficiary.contact_id ?? 'Recipient pending';
      const bullet = `${index + 1}. ${action.type === 'transfer' ? 'Transfer' : action.type === 'airtime' ? 'Airtime top up' : 'Payment'} of ${amount} to ${recipient} - ${bankLine}`;
      lines.push(bullet);
      if (action.missing_fields.length) {
        lines.push(`   - Missing details: ${action.missing_fields.join(', ')}`);
      }
      if (action.validation?.status === 'failed') {
        lines.push(
          `   - Validation issue: ${action.validation.follow_up_question ?? action.validation.reason ?? 'Needs attention.'}`,
        );
      }
    });
    if (intent.follow_up_question) {
      lines.push(`Follow-up question: ${intent.follow_up_question}`);
    } else {
      lines.push("Looks good! I'm ready to proceed when you are.");
    }
    return lines.join('\n');
  }, []);

  const handleIntentResponse = useCallback(
    (intent: IntentResponse) => {
      appendAssistantMessage(formatIntentSummary(intent), { intent });
      if (intent.follow_up_question) {
        appendAssistantMessage(intent.follow_up_question, { intent, type: 'follow-up' });
      }
    },
    [appendAssistantMessage, formatIntentSummary],
  );

  const invokeTextIntent = useCallback(
    async (text: string) => {
      try {
        setIsProcessingCommand(true);
        const response = await fetch(`${API_BASE_URL}/ai/intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: text }),
        });
        if (!response.ok) {
          throw new Error(`Intent request failed with status ${response.status}`);
        }
        const data: IntentResponse = await response.json();
        handleIntentResponse(data);
      } catch (error) {
        console.error('Intent processing error:', error);
        appendAssistantMessage(
          'I ran into an issue understanding that. Please try again or rephrase your request.',
          { error: true },
        );
      } finally {
        setIsProcessingCommand(false);
      }
    },
    [appendAssistantMessage, handleIntentResponse],
  );

  const processVoiceRecording = useCallback(
    async (uri: string | null) => {
      if (!uri) {
        return;
      }
      setVoiceError(null);
      setIsUploading(true);
      setIsProcessingCommand(true);
      try {
        const info = await FileSystem.getInfoAsync(uri);
        if (info.exists && typeof info.size === 'number' && info.size > 10 * 1024 * 1024) {
          throw new Error('Recording exceeds the 10 MB upload limit.');
        }
        const audioBase64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const response = await fetch(`${API_BASE_URL}/ai/voice-intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audio_base64: audioBase64,
            file_extension: Platform.OS === 'web' ? 'webm' : 'm4a',
          }),
        });
        if (!response.ok) {
          throw new Error(`Intent request failed with status ${response.status}`);
        }
        const data: IntentResponse = await response.json();
        appendUserMessage(data.text, { origin: 'voice' });
        setCommand(data.text);
        handleIntentResponse(data);
      } catch (error) {
        console.error('Voice intent error:', error);
        appendAssistantMessage(
          'I could not process that audio. Please try again or speak a little slower.',
          { error: true },
        );
      } finally {
        setIsUploading(false);
        setIsProcessingCommand(false);
        await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
      }
    },
    [appendAssistantMessage, appendUserMessage, handleIntentResponse],
  );

  const handleToggleRecording = useCallback(() => {
    if (isProcessingCommand || isUploading) {
      return;
    }
    if (isRecording) {
      stopRecording()
        .then(processVoiceRecording)
        .catch(error => {
          console.error('Voice toggle stop error:', error);
          setVoiceError('Something went wrong while finishing the recording.');
        });
    } else {
      startRecording().catch(error => {
        console.error('Voice toggle start error:', error);
        setVoiceError('Unable to start recording. Please try again.');
      });
    }
  }, [isProcessingCommand, isRecording, isUploading, processVoiceRecording, startRecording, stopRecording]);

  const handleSubmitCommand = useCallback(() => {
    const trimmed = command.trim();
    if (!trimmed || isProcessingCommand || isUploading) {
      return;
    }
    appendUserMessage(trimmed, { origin: 'text' });
    setCommand('');
    invokeTextIntent(trimmed).catch(() => undefined);
  }, [appendUserMessage, command, invokeTextIntent, isProcessingCommand, isUploading]);

  const handleSelectQuickAction = useCallback(
    (text: string) => {
      setCommand(text);
      appendUserMessage(text, { origin: 'quick-action' });
      invokeTextIntent(text).catch(() => undefined);
    },
    [appendUserMessage, invokeTextIntent],
  );
  const micGradient = useMemo(() => {
    if (isUploading) {
      return ['rgba(128,128,128,0.85)', 'rgba(128,128,128,0.65)'] as const;
    }
    return isRecording
      ? (['rgba(86,229,164,1)', 'rgba(86,229,164,0.85)'] as const)
      : theme.mode === 'dark'
        ? (['rgba(86,229,164,0.9)', 'rgba(86,229,164,0.65)'] as const)
        : (['rgba(46,204,143,0.92)', 'rgba(46,204,143,0.68)'] as const);
  }, [isRecording, isUploading, theme.mode]);

  const waveStyle = useMemo(
    () => ({
      opacity: waveAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.4, 0],
      }),
      transform: [
        {
          scale: waveAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.7],
          }),
        },
      ],
    }),
    [waveAnim],
  );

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

  const renderHistorySession = useCallback(
    (session: ChatSession) => {
      const isActive = session.id === activeSession?.id;
      return (
        <Pressable
          key={session.id}
          style={[
            styles.historyItem,
            isActive ? styles.historyItemActive : styles.historyItemIdle,
          ]}
          onPress={() => {
            setActiveSession(session.id);
            setHistoryVisible(false);
          }}
        >
          <View style={styles.historyItemHeader}>
            <Text style={styles.historyItemTitle}>{session.title}</Text>
            <Text style={styles.historyItemTimestamp}>
              {historyFormatter.format(new Date(session.updatedAt))}
            </Text>
          </View>
          <Text style={styles.historyItemPreview}>
            {session.messages.at(-1)?.content ?? 'No messages yet.'}
          </Text>
        </Pressable>
      );
    },
    [activeSession?.id, setActiveSession, styles],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient style={StyleSheet.absoluteFill} colors={backgroundGradient} />
      <View style={styles.container}>
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <Image source={LOGO} style={styles.brandIcon} contentFit="contain" />
            <View>
              <Text style={styles.brandTitle}>Whizer</Text>
              <Text style={styles.brandSubtitle}>Payments with personality</Text>
            </View>
          </View>
          <View style={styles.topBarActions}>
            <TouchableOpacity
              onPress={() => setHistoryVisible(true)}
              style={styles.historyButton}
              activeOpacity={0.85}
            >
              <Ionicons name="time-outline" size={20} color={theme.colors.text} />
              <Text style={styles.historyButtonText}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleNavigateTransactions}
              style={styles.transactionsButton}
              activeOpacity={0.85}
            >
              <Ionicons name="pie-chart-outline" size={18} color="#56E5A4" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceValue}>{accountBalance}</Text>
            </View>
            <Pressable
              onPressIn={handleArrowPressIn}
              onPressOut={handleArrowPressOut}
              onPress={handleNavigateTransactions}
              hitSlop={10}
            >
              <Animated.View style={[styles.balanceArrowWrapper, { transform: [{ scale: arrowScale }] }]}>
                <Ionicons name="chevron-forward" size={18} color={theme.colors.text} />
              </Animated.View>
            </Pressable>
          </View>
          <Text style={styles.balanceMeta}>Updated moments ago</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickActions}>
          {QUICK_ACTIONS.map(action => (
            <TouchableOpacity
              key={action.id}
              style={styles.quickAction}
              onPress={() => handleSelectQuickAction(action.text)}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={quickActionGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.quickActionText}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.chatContainer}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.chatScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map(message => (
              <ChatMessageBubble key={message.id} message={message} theme={theme} styles={styles} />
            ))}
          </ScrollView>
        </View>

        <KeyboardAvoidingView
          style={styles.composerWrapper}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder="Say or type what you need..."
              placeholderTextColor={
                theme.mode === 'dark'
                  ? 'rgba(255,255,255,0.45)'
                  : 'rgba(16,16,24,0.45)'
              }
              selectionColor={theme.colors.success}
              cursorColor={theme.colors.success}
              value={command}
              onChangeText={setCommand}
              onSubmitEditing={handleSubmitCommand}
              multiline
            />
            <View style={styles.composerActions}>
              <TouchableOpacity
                style={[styles.iconButton, isSendDisabled && styles.iconButtonDisabled]}
                onPress={handleSubmitCommand}
                disabled={isSendDisabled}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="send"
                  size={18}
                  color={isSendDisabled ? 'rgba(255,255,255,0.35)' : theme.colors.text}
                />
              </TouchableOpacity>
              <View style={styles.micWrapper}>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.micRipple, isRecording ? waveStyle : styles.micRippleHidden]}
                />
                <TouchableOpacity
                  style={[
                    styles.micButton,
                    (!isVoiceSupported || isProcessingCommand || isUploading) &&
                      styles.iconButtonDisabled,
                  ]}
                  onPress={handleToggleRecording}
                  disabled={isProcessingCommand || isUploading || !isVoiceSupported}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={micGradient}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0.2, y: 0 }}
                    end={{ x: 0.8, y: 1 }}
                  />
                  {isUploading ? (
                    <ActivityIndicator color={theme.colors.background} size="small" />
                  ) : (
                    <Ionicons
                      name={isRecording ? 'stop' : 'mic'}
                      size={isRecording ? 18 : 22}
                      color={theme.colors.background}
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
          <Text style={styles.micHint}>{micHintText}</Text>
        </KeyboardAvoidingView>
      </View>

      <Modal
        transparent
        visible={historyVisible}
        animationType="fade"
        onRequestClose={() => setHistoryVisible(false)}
      >
        <View style={styles.historyBackdrop}>
          <View style={styles.historySheet}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyTitle}>Conversation history</Text>
              <TouchableOpacity
                style={styles.newConversationButton}
                onPress={() => {
                  const session = startNewSession();
                  setActiveSession(session.id);
                  setHistoryVisible(false);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={18} color={theme.colors.background} />
                <Text style={styles.newConversationText}>New</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historyList}>
              {sessions.map(renderHistorySession)}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setHistoryVisible(false)}
              style={styles.historyCloseButton}
              activeOpacity={0.85}
            >
              <Text style={styles.historyCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 12,
      gap: 18,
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
    brandIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
    },
    brandTitle: {
      fontSize: 18,
      fontFamily: theme.font.family.semiBold,
      color: theme.colors.text,
    },
    brandSubtitle: {
      fontSize: 12,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(16,16,24,0.55)',
      fontFamily: theme.font.family.regular,
    },
    balanceCard: {
      borderRadius: 22,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.25)' : 'rgba(46,204,143,0.25)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(16,16,24,0.02)',
      paddingVertical: 18,
      paddingHorizontal: 20,
      gap: 10,
      shadowColor: '#000',
      shadowOpacity: theme.mode === 'dark' ? 0.25 : 0.1,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    balanceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    balanceLabel: {
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(16,16,24,0.6)',
      fontSize: 12,
      letterSpacing: 0.4,
      fontFamily: theme.font.family.medium,
    },
    balanceValue: {
      color: theme.colors.text,
      fontSize: 22,
      fontFamily: theme.font.family.semiBold,
      letterSpacing: 0.4,
      marginTop: 4,
    },
    balanceMeta: {
      fontSize: 11,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.45)' : 'rgba(16,16,24,0.45)',
      fontFamily: theme.font.family.regular,
    },
    balanceArrowWrapper: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.18)' : 'rgba(46,204,143,0.12)',
    },
    topBarActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    historyButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,12,16,0.08)',
    },
    historyButtonText: {
      color: theme.colors.text,
      fontSize: 13,
      fontFamily: theme.font.family.medium,
    },
    transactionsButton: {
      width: 36,
      height: 36,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.35)' : 'rgba(46,204,143,0.35)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickActions: {
      flexGrow: 0,
      maxHeight: 44,
    },
    quickAction: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 16,
      marginRight: 12,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.25)' : 'rgba(46,204,143,0.25)',
    },
    quickActionText: {
      fontSize: 13,
      color: theme.colors.text,
      fontFamily: theme.font.family.medium,
      letterSpacing: 0.2,
    },
    chatContainer: {
      flex: 1,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(16,16,24,0.08)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(16,16,16,0.92)' : 'rgba(255,255,255,0.95)',
      overflow: 'hidden',
    },
    chatScrollContent: {
      padding: 20,
      gap: 16,
    },
    messageRow: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'flex-end',
    },
    messageRowUser: {
      justifyContent: 'flex-end',
    },
    messageRowAssistant: {
      justifyContent: 'flex-start',
    },
    assistantAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.18)' : 'rgba(46,204,143,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    assistantAvatarImage: {
      width: 20,
      height: 20,
    },
    messageBubble: {
      maxWidth: '82%',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 18,
      borderWidth: 1,
      gap: 8,
    },
    messageBubbleUser: {
      backgroundColor: theme.colors.success,
      borderColor: 'rgba(255,255,255,0.2)',
    },
    messageBubbleAssistant: {
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(16,16,24,0.05)',
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(16,16,24,0.08)',
    },
    messageText: {
      fontSize: 14,
      lineHeight: 20,
    },
    messageTextUser: {
      color: '#050505',
    },
    messageTextAssistant: {
      color: theme.colors.text,
    },
    messageTimestamp: {
      fontSize: 11,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(16,16,24,0.45)',
      fontFamily: theme.font.family.medium,
    },
    composerWrapper: {
      gap: 12,
    },
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      backgroundColor: theme.mode === 'dark' ? 'rgba(16,16,16,0.96)' : 'rgba(255,255,255,0.96)',
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(16,16,24,0.08)',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
    },
    input: {
      flex: 1,
      maxHeight: 120,
      fontSize: 15,
      lineHeight: 20,
      color: theme.colors.text,
      fontFamily: theme.font.family.regular,
    },
    composerActions: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
    },
    iconButton: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(16,16,24,0.06)',
    },
    iconButtonDisabled: {
      opacity: 0.55,
    },
    micWrapper: {
      position: 'relative',
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    micButton: {
      width: '100%',
      height: '100%',
      borderRadius: 22,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: 'rgba(86, 229, 164, 0.6)',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 18,
      elevation: 12,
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
    micHint: {
      fontSize: 12,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(16,16,24,0.5)',
      fontFamily: theme.font.family.medium,
      letterSpacing: 0.3,
      textAlign: 'center',
    },
    historyBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    historySheet: {
      borderRadius: 24,
      backgroundColor: theme.mode === 'dark' ? 'rgba(10,10,10,0.96)' : 'rgba(255,255,255,0.98)',
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(16,16,24,0.08)',
      padding: 20,
      gap: 16,
      maxHeight: '80%',
    },
    historyHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    historyTitle: {
      fontSize: 16,
      color: theme.colors.text,
      fontFamily: theme.font.family.semiBold,
    },
    newConversationButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.colors.success,
      borderRadius: 999,
      paddingVertical: 8,
      paddingHorizontal: 14,
    },
    newConversationText: {
      color: '#050505',
      fontSize: 13,
      fontFamily: theme.font.family.medium,
    },
    historyList: {
      flexGrow: 0,
    },
    historyItem: {
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      marginBottom: 12,
      gap: 6,
    },
    historyItemActive: {
      borderColor: theme.colors.success,
      backgroundColor: theme.mode === 'dark' ? 'rgba(86,229,164,0.08)' : 'rgba(46,204,143,0.12)',
    },
    historyItemIdle: {
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(16,16,24,0.06)',
      backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(16,16,24,0.03)',
    },
    historyItemHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    historyItemTitle: {
      fontFamily: theme.font.family.medium,
      color: theme.colors.text,
      fontSize: 14,
    },
    historyItemTimestamp: {
      fontSize: 11,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.45)' : 'rgba(16,16,24,0.45)',
    },
    historyItemPreview: {
      fontSize: 12,
      color: theme.mode === 'dark' ? 'rgba(255,255,255,0.65)' : 'rgba(16,16,24,0.65)',
      lineHeight: 16,
    },
    historyCloseButton: {
      alignSelf: 'center',
      paddingVertical: 10,
      paddingHorizontal: 22,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(16,16,24,0.12)',
    },
    historyCloseText: {
      fontSize: 13,
      color: theme.colors.text,
      fontFamily: theme.font.family.medium,
    },
  });
