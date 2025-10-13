import { useCallback, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { theme } from '@/constants/global-theme';

type UploadStatus = 'idle' | 'uploading' | 'completed' | 'error';

type UploadState = {
  status: UploadStatus;
  fileName?: string;
  errorMessage?: string;
};

const STEPS = [
  {
    id: 'nin' as const,
    title: 'NIN Upload',
    description: 'Provide your National Identity Number slip or screenshot.',
    icon: 'document-attach-outline' as const,
  },
  {
    id: 'selfie' as const,
    title: 'Selfie Capture',
    description: 'Take a clear selfie so we can verify your likeness.',
    icon: 'camera-outline' as const,
  },
  {
    id: 'id' as const,
    title: 'ID Card Upload',
    description: 'Upload the front of your government-issued ID card.',
    icon: 'card-outline' as const,
  },
] as const;

type StepId = (typeof STEPS)[number]['id'];
type ProgressWidth = `${number}%`;

export default function KycScreen() {
  const [ninUpload, setNinUpload] = useState<UploadState>({ status: 'idle' });
  const [selfieUpload, setSelfieUpload] = useState<UploadState>({ status: 'idle' });
  const [idUpload, setIdUpload] = useState<UploadState>({ status: 'idle' });
  const [, setActiveProvider] = useState<'dojah' | 'smile-id' | null>(null);

  const uploadsById: Record<StepId, UploadState> = {
    nin: ninUpload,
    selfie: selfieUpload,
    id: idUpload,
  };

  const completedCount = useMemo(
    () =>
      [ninUpload, selfieUpload, idUpload].reduce(
        (count, upload) => (upload.status === 'completed' ? count + 1 : count),
        0,
      ),
    [ninUpload, selfieUpload, idUpload],
  );

  const progress = useMemo(() => completedCount / STEPS.length, [completedCount]);
  const progressWidth = useMemo<ProgressWidth>(() => {
    const width = progress === 0 ? 0 : Math.max(progress * 100, 8);
    return `${width}%` as ProgressWidth;
  }, [progress]);

  const initializeVerificationProvider = useCallback((provider: 'dojah' | 'smile-id') => {
    setActiveProvider(provider);
    /**
     * TODO: Integrate provider SDK initialization.
     * Example:
     *   if (provider === 'dojah') {
     *     dojahSDK.initialize({ apiKey, userId });
     *   }
     * Keep the configuration here so the UI can toggle providers.
     */
  }, []);

  const handleUpload = useCallback(
    async (step: StepId) => {
      const markUploading = (setter: (state: UploadState) => void) =>
        setter({ status: 'uploading' });
      const markCompleted = (setter: (state: UploadState) => void, fileName: string) =>
        setter({ status: 'completed', fileName });
      const markError = (setter: (state: UploadState) => void, errorMessage: string) =>
        setter({ status: 'error', errorMessage });

      const uploadHandlers: Record<
        StepId,
        {
          setter: (state: UploadState) => void;
          fileNameHint: string;
          provider?: 'dojah' | 'smile-id';
        }
      > = {
        nin: { setter: setNinUpload, fileNameHint: 'nin-document.pdf' },
        selfie: { setter: setSelfieUpload, fileNameHint: 'selfie.jpg', provider: 'smile-id' },
        id: { setter: setIdUpload, fileNameHint: 'id-card.png', provider: 'dojah' },
      };

      const { setter, fileNameHint, provider } = uploadHandlers[step];
      markUploading(setter);

      if (provider) {
        initializeVerificationProvider(provider);
      }

      /**
       * TODO: Replace with real file pickers / camera capture integrations.
       * For document uploads: consider Expo DocumentPicker + API POST to backend.
       * For selfie capture: consider Expo Camera or a provider SDK.
       */
      try {
        // Placeholder API call structure
        // const response = await uploadToBackend(step, localUri);
        // markCompleted(setter, response.fileName);
        await new Promise(resolve => setTimeout(resolve, 600)); // Simulate network delay
        markCompleted(setter, fileNameHint);
      } catch {
        markError(setter, 'Upload failed. Please try again.');
      }
    },
    [initializeVerificationProvider],
  );

  const handleContinue = useCallback(() => {
    /**
     * TODO: Trigger backend verification status check.
     * Example:
     *   await verificationService.submitVerification({ ninUpload, selfieUpload, idUpload });
     *   router.replace('/next-screen');
     */
    router.replace('/home'); // Placeholder navigation. Replace with actual post-KYC route.
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const isContinueDisabled = completedCount !== STEPS.length;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Verify Your Identity</Text>
          <Text style={styles.subtitle}>Complete verification to unlock full access.</Text>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Verification Progress</Text>
            <Text style={styles.progressValue}>
              Step {completedCount} / {STEPS.length}
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </View>

        <View style={styles.stepsWrapper}>
          {STEPS.map(step => {
            const upload = uploadsById[step.id];
            const isCompleted = upload.status === 'completed';
            const isUploading = upload.status === 'uploading';
            const hasError = upload.status === 'error';

            return (
              <View key={step.id} style={styles.stepCard}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepIcon}>
                    <Ionicons name={step.icon} size={18} color="rgba(255,255,255,0.85)" />
                  </View>
                  <View style={styles.stepText}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDescription}>{step.description}</Text>
                  </View>
                  <View
                    style={[
                      styles.stepStatus,
                      isCompleted && styles.stepStatusCompleted,
                      hasError && styles.stepStatusError,
                    ]}
                  >
                    <Text style={styles.stepStatusText}>
                      {isCompleted ? 'Done' : hasError ? 'Retry' : 'Pending'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    isCompleted && styles.actionButtonCompleted,
                    hasError && styles.actionButtonError,
                  ]}
                  onPress={() => handleUpload(step.id)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={
                      step.id === 'selfie'
                        ? 'camera'
                        : isCompleted
                          ? 'checkmark-circle'
                          : 'cloud-upload'
                    }
                    size={20}
                    color={isCompleted ? theme.colors.background : theme.colors.text}
                  />
                  <Text
                    style={[
                      styles.actionButtonText,
                      isCompleted && styles.actionButtonTextCompleted,
                    ]}
                  >
                    {isUploading
                      ? 'Uploading...'
                      : isCompleted
                        ? (upload.fileName ?? 'Uploaded')
                        : step.id === 'selfie'
                          ? 'Capture Selfie'
                          : 'Upload File'}
                  </Text>
                </TouchableOpacity>

                {hasError && upload.errorMessage ? (
                  <Text style={styles.errorText}>{upload.errorMessage}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.85}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.continueButton, isContinueDisabled && styles.continueButtonDisabled]}
          onPress={handleContinue}
          activeOpacity={0.85}
          disabled={isContinueDisabled}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 120,
    gap: 24,
  },
  header: {
    gap: 12,
  },
  title: {
    color: theme.colors.text,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.semiBold,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: theme.font.family.regular,
  },
  progressCard: {
    borderRadius: theme.shape.radius.large,
    padding: 20,
    backgroundColor: 'rgba(28, 28, 28, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 14,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  progressValue: {
    color: theme.colors.text,
    fontSize: 14,
    letterSpacing: 0.3,
    fontFamily: theme.font.family.medium,
  },
  progressBar: {
    height: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: theme.colors.success,
  },
  stepsWrapper: {
    gap: 20,
  },
  stepCard: {
    borderRadius: theme.shape.radius.large,
    padding: 20,
    backgroundColor: 'rgba(24, 24, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 16,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(86, 229, 164, 0.16)',
  },
  stepText: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: theme.font.family.medium,
  },
  stepDescription: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.font.family.regular,
  },
  stepStatus: {
    alignSelf: 'flex-start',
    borderRadius: theme.shape.radius.medium,
    paddingVertical: Platform.OS === 'ios' ? 5 : 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  stepStatusCompleted: {
    backgroundColor: 'rgba(86, 229, 164, 0.24)',
  },
  stepStatusError: {
    backgroundColor: 'rgba(231, 63, 39, 0.2)',
  },
  stepStatusText: {
    color: theme.colors.text,
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    fontFamily: theme.font.family.semiBold,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  actionButtonCompleted: {
    backgroundColor: theme.colors.success,
    borderColor: 'rgba(86,229,164,0.6)',
  },
  actionButtonError: {
    borderColor: 'rgba(231,63,39,0.5)',
  },
  actionButtonText: {
    color: theme.colors.text,
    fontSize: 15,
    letterSpacing: 0.3,
    fontFamily: theme.font.family.medium,
  },
  actionButtonTextCompleted: {
    color: theme.colors.background,
  },
  errorText: {
    marginTop: 6,
    color: theme.colors.error,
    fontSize: 13,
    fontFamily: theme.font.family.medium,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 18,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'rgba(5,5,5,0.92)',
  },
  backButton: {
    flex: 1,
    borderRadius: theme.shape.radius.large,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  backButtonText: {
    color: theme.colors.text,
    fontSize: 15,
    letterSpacing: 0.4,
    fontFamily: theme.font.family.medium,
  },
  continueButton: {
    flex: 1,
    borderRadius: theme.shape.radius.large,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: theme.colors.success,
    shadowColor: 'rgba(86, 229, 164, 0.4)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  continueButtonDisabled: {
    backgroundColor: 'rgba(86,229,164,0.35)',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueButtonText: {
    color: theme.colors.background,
    fontSize: 16,
    letterSpacing: 0.5,
    fontFamily: theme.font.family.bold,
  },
});
