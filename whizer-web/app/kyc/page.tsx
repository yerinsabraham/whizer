"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/layout/AppShell";
import FileUploadCard from "@/components/FileUploadCard";
import { UploadResult } from "@/services/storage";
import { initializeDemoWallet } from "@/services/wallet";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc, getDoc } from 'firebase/firestore';

type UploadStatus = "idle" | "uploading" | "completed" | "error";

type UploadState = {
  status: UploadStatus;
  fileName?: string;
  downloadURL?: string;
  errorMessage?: string;
};

type StepId = "nin" | "selfie" | "id";

interface KYCData {
  nin?: UploadResult;
  selfie?: UploadResult;
  idCard?: UploadResult;
  status: 'incomplete' | 'pending' | 'approved' | 'rejected';
  submittedAt?: string;
  updatedAt?: string;
}

const STEPS: Array<{
  id: StepId;
  title: string;
  description: string;
  iconName: "document" | "camera" | "card";
  allowCamera: boolean;
  aspectRatio: number;
}> = [
  {
    id: "nin",
    title: "NIN Document",
    description: "Upload your National Identity Number slip, card, or screenshot",
    iconName: "document",
    allowCamera: false,
    aspectRatio: 1.4
  },
  {
    id: "selfie", 
    title: "Take Selfie",
    description: "Take a clear photo of yourself for identity verification",
    iconName: "camera",
    allowCamera: true,
    aspectRatio: 1
  },
  {
    id: "id",
    title: "Government ID", 
    description: "Upload the front of your government-issued ID card",
    iconName: "card",
    allowCamera: true,
    aspectRatio: 1.6
  },
];

function KycContent() {
  const router = useRouter();
  const [ninUpload, setNinUpload] = useState<UploadState>({ status: "idle" });
  const [selfieUpload, setSelfieUpload] = useState<UploadState>({ status: "idle" });
  const [idUpload, setIdUpload] = useState<UploadState>({ status: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // const uploadsById: Record<StepId, UploadState> = {
  //   nin: ninUpload,
  //   selfie: selfieUpload,
  //   id: idUpload,
  // };

  // Get current user
  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      setUserId(user.uid);
      loadExistingKYC(user.uid);
    }
  }, []);

  // Load existing KYC data
  const loadExistingKYC = async (uid: string) => {
    try {
      const kycDoc = await getDoc(doc(db, 'users', uid, 'kyc', 'data'));
      if (kycDoc.exists()) {
        const data = kycDoc.data() as KYCData;
        
        if (data.nin) {
          setNinUpload({
            status: 'completed',
            fileName: data.nin.fileName,
            downloadURL: data.nin.downloadURL
          });
        }
        
        if (data.selfie) {
          setSelfieUpload({
            status: 'completed', 
            fileName: data.selfie.fileName,
            downloadURL: data.selfie.downloadURL
          });
        }
        
        if (data.idCard) {
          setIdUpload({
            status: 'completed',
            fileName: data.idCard.fileName, 
            downloadURL: data.idCard.downloadURL
          });
        }
      }
    } catch (error) {
      console.error('Failed to load existing KYC data:', error);
    }
  };

  const completedCount = useMemo(
    () =>
      [ninUpload, selfieUpload, idUpload].reduce(
        (count, upload) => (upload.status === "completed" ? count + 1 : count),
        0
      ),
    [ninUpload, selfieUpload, idUpload]
  );

  const progress = useMemo(() => completedCount / STEPS.length, [completedCount]);
  const progressWidth = useMemo(() => {
    const width = progress === 0 ? 0 : Math.max(progress * 100, 8);
    return `${width}%`;
  }, [progress]);

  const handleUploadSuccess = useCallback(async (step: StepId, result: UploadResult) => {
    const setters = {
      nin: setNinUpload,
      selfie: setSelfieUpload,
      id: setIdUpload
    };

    setters[step]({
      status: 'completed',
      fileName: result.fileName,
      downloadURL: result.downloadURL
    });

    // Save to Firestore
    if (userId) {
      try {
        const kycRef = doc(db, 'users', userId, 'kyc', 'data');
        const updateData: Partial<KYCData> = {
          [step === 'id' ? 'idCard' : step]: result,
          updatedAt: new Date().toISOString()
        };

        await setDoc(kycRef, updateData, { merge: true });
      } catch (error) {
        console.error('Failed to save KYC data:', error);
      }
    }
  }, [userId]);

  const handleUploadError = useCallback((step: StepId, error: string) => {
    const setters = {
      nin: setNinUpload,
      selfie: setSelfieUpload, 
      id: setIdUpload
    };

    setters[step]({
      status: 'error',
      errorMessage: error
    });
  }, []);

  const handleSubmitKYC = useCallback(async () => {
    if (!userId || completedCount !== 3) return;

    setIsSubmitting(true);
    
    try {
      const kycRef = doc(db, 'users', userId, 'kyc', 'data');
      await setDoc(kycRef, {
        status: 'pending',
        submittedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Initialize demo wallet with ₦24,869 balance
      await initializeDemoWallet(userId);

      router.push("/home/");
    } catch (error) {
      console.error('Failed to submit KYC:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [userId, completedCount, router]);

  if (!userId) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-white">Loading...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-8 md:px-6 md:py-12">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-[rgba(255,255,255,0.6)] hover:text-white transition-colors mb-6"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="text-sm">Back</span>
            </button>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Complete Your KYC
            </h1>
            <p className="text-[rgba(255,255,255,0.6)] text-base md:text-lg">
              Verify your identity to unlock full access to Whizer payments with your ₦24,869 demo balance.
            </p>
          </div>

          {/* Verification Progress */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-[rgba(192,192,192,0.1)] rounded-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-[rgba(255,255,255,0.7)]">
                Verification Progress
              </span>
              <span className="text-sm font-medium text-[rgba(255,255,255,0.5)]">
                {completedCount}/3 Complete
              </span>
            </div>
            <div className="h-3 bg-[rgba(255,255,255,0.1)] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#56E5A4] to-[#3BC47D] rounded-full"
                initial={{ width: "0%" }}
                animate={{ width: progressWidth }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className="flex justify-between text-xs text-[rgba(255,255,255,0.5)] mt-2">
              <span>Started</span>
              <span>{Math.round(progress * 100)}% Complete</span>
              <span>Ready to Submit</span>
            </div>
          </motion.div>

          {/* Upload Cards Grid */}
          <div className="grid gap-6 mb-8 md:grid-cols-3">
            {STEPS.map((step, index) => {
              
              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <FileUploadCard
                    title={step.title}
                    description={step.description}
                    icon={
                      step.iconName === "document" ? (
                        <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      ) : step.iconName === "camera" ? (
                        <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      ) : (
                        <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                      )
                    }
                    acceptedTypes={step.allowCamera ? "JPEG, PNG, WebP" : "JPEG, PNG, WebP, PDF"}
                    maxSize="10MB"
                    userId={userId}
                    folder="kyc"
                    onUploadSuccess={(result) => handleUploadSuccess(step.id, result)}
                    onUploadError={(error) => handleUploadError(step.id, error)}
                    allowCamera={step.allowCamera}
                    aspectRatio={step.aspectRatio}
                    isRequired={true}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Action Buttons */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex gap-4"
          >
            <button
              onClick={() => router.back()}
              className="flex-1 py-4 bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(192,192,192,0.1)] text-white rounded-2xl font-medium text-base transition-all"
            >
              Go Back
            </button>
            <button
              onClick={handleSubmitKYC}
              disabled={completedCount !== 3 || isSubmitting}
              className="flex-2 py-4 px-8 bg-gradient-to-r from-[#56E5A4] to-[#3BC47D] hover:from-[#3BC47D] hover:to-[#2BA968] text-[#0C0C10] rounded-2xl font-semibold text-base transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:from-[#56E5A4] disabled:hover:to-[#3BC47D] flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#0C0C10] border-t-transparent rounded-full animate-spin"></div>
                  Submitting...
                </>
              ) : completedCount === 3 ? (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Submit for Verification
                </>
              ) : (
                `Complete ${3 - completedCount} more step${3 - completedCount > 1 ? 's' : ''}`
              )}
            </button>
          </motion.div>
        </div>
      </div>
    </AppShell>
  );
}

export default function KycPage() {
  return (
    <AuthGuard>
      <KycContent />
    </AuthGuard>
  );
}
