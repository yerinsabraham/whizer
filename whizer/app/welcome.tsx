import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TextInputProps } from 'react-native';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { theme } from '@/constants/global-theme';

type FloatingLabelInputProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoComplete?: TextInputProps['autoComplete'];
};

const FloatingLabelInput = ({
  label,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType = 'default',
  autoComplete,
}: FloatingLabelInputProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const labelAnim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const glowAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  const animateLabelTo = useCallback(
    (target: number) => {
      Animated.timing(labelAnim, {
        toValue: target,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();
    },
    [labelAnim],
  );

  const animateGlowTo = useCallback(
    (target: number) => {
      Animated.timing(glowAnim, {
        toValue: target,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();
    },
    [glowAnim],
  );

  const handleFocus = () => {
    setIsFocused(true);
    animateLabelTo(1);
    animateGlowTo(1);
  };

  const handleBlur = () => {
    setIsFocused(false);
    animateGlowTo(0);
    animateLabelTo(value ? 1 : 0);
  };

  useEffect(() => {
    if (isFocused) {
      return;
    }
    animateLabelTo(value ? 1 : 0);
  }, [value, isFocused, animateLabelTo]);

  if (!isFocused && !value) {
    labelAnim.setValue(0);
    glowAnim.setValue(0);
  } else if (value && !isFocused) {
    labelAnim.setValue(1);
  }

  const labelStyle = {
    transform: [
      {
        translateY: labelAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [14, -14],
        }),
      },
    ],
    fontSize: labelAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [16, 12],
    }),
    color: labelAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['rgba(255,255,255,0.68)', 'rgba(255,255,255,0.9)'],
    }),
  };

  const glowStyle = {
    opacity: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.06, 0.22],
    }),
    borderColor: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['rgba(158,158,158,0.3)', 'rgba(86,229,164,0.9)'],
    }),
  };

  return (
    <View style={styles.inputContainer}>
      <Animated.View
        style={[
          styles.inputGlow,
          glowStyle,
          isFocused && { shadowColor: 'rgba(86, 229, 164, 0.8)' },
        ]}
      />
      <View style={styles.inputInner}>
        <Animated.Text style={[styles.inputLabel, labelStyle]}>{label}</Animated.Text>
        <TextInput
          style={styles.textInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoComplete={autoComplete}
          selectionColor={theme.colors.accent}
          placeholder=""
          cursorColor={theme.colors.accent}
        />
      </View>
    </View>
  );
};

export default function WelcomeScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('');

  const metallicGradient = useMemo(() => ['#C5C5C5', '#8E8F96', '#B7B8BD'] as const, []);

  const handleContinueWithBiometrics = useCallback(() => {
    router.push('/kyc');
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <LinearGradient
        colors={['#050505', '#0B0B0B', '#15181C'] as const}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
      />
      <Animated.View style={styles.backgroundGlow}>
        <LinearGradient
          colors={
            ['rgba(255,255,255,0.08)', 'rgba(158,158,158,0.05)', 'rgba(11,11,11,0.7)'] as const
          }
          style={styles.backgroundGlowInner}
          start={{ x: 0.2, y: 0.1 }}
          end={{ x: 0.8, y: 0.9 }}
        />
      </Animated.View>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.header}>
            <Text style={styles.welcomeTitle}>Welcome to Whizer – Payments, Redefined.</Text>
            <Text style={styles.subtitle}>
              Set the pace for seamless transfers with a quick sign-up.
            </Text>
          </View>

          <View style={styles.primaryActions}>
            <TouchableOpacity activeOpacity={0.9} style={styles.primaryButton}>
              <LinearGradient colors={metallicGradient} style={styles.primaryGradient}>
                <Text style={styles.primaryButtonText}>Create Account</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.9} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Log In</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <Text style={styles.formTitle}>Sign Up</Text>
            <FloatingLabelInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
            />
            <FloatingLabelInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />
            <FloatingLabelInput
              label="Country"
              value={country}
              onChangeText={setCountry}
              autoComplete="postal-address-country"
            />

            <TouchableOpacity
              style={styles.biometricsButton}
              activeOpacity={0.85}
              onPress={handleContinueWithBiometrics}
            >
              <View pointerEvents="none" style={styles.biometricsGlow} />
              <Ionicons name="finger-print" size={22} color="rgba(255,255,255,0.9)" />
              <Text style={styles.biometricsText}>Continue with biometrics</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <Text style={styles.termsText}>By continuing, you agree to our Terms.</Text>
      </KeyboardAvoidingView>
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
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
  },
  backgroundGlow: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundGlowInner: {
    width: '80%',
    height: '60%',
    borderRadius: 320,
    opacity: 0.6,
  },
  header: {
    gap: 12,
    marginBottom: 32,
  },
  welcomeTitle: {
    color: theme.colors.text,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.semiBold,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: theme.font.family.regular,
  },
  primaryActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 36,
  },
  primaryButton: {
    flex: 1,
    borderRadius: theme.shape.radius.large,
    overflow: 'hidden',
  },
  primaryGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: theme.shape.radius.large,
  },
  primaryButtonText: {
    color: '#060606',
    fontSize: 16,
    letterSpacing: 0.6,
    fontFamily: theme.font.family.bold,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  secondaryButtonText: {
    color: theme.colors.text,
    fontSize: 16,
    letterSpacing: 0.6,
    fontFamily: theme.font.family.semiBold,
  },
  form: {
    gap: 18,
    marginBottom: 24,
  },
  formTitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: theme.font.family.medium,
  },
  inputContainer: {
    position: 'relative',
  },
  inputGlow: {
    position: 'absolute',
    inset: 0,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    shadowColor: 'rgba(255, 255, 255, 0.45)',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 26,
    elevation: 12,
  },
  inputInner: {
    borderRadius: theme.shape.radius.large,
    backgroundColor: 'rgba(28, 28, 28, 0.92)',
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 12,
  },
  inputLabel: {
    position: 'absolute',
    left: 18,
    top: 18,
    fontFamily: theme.font.family.medium,
  },
  textInput: {
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: theme.font.family.regular,
    padding: 0,
    margin: 0,
  },
  biometricsButton: {
    marginTop: 10,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  biometricsGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(86, 229, 164, 0.12)',
    opacity: 0.32,
  },
  biometricsText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.semiBold,
  },
  termsText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    letterSpacing: 0.3,
    textAlign: 'center',
    fontFamily: theme.font.family.regular,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
});
