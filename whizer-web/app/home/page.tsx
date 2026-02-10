"use client";

import { useRef, useState, useEffect } from "react";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/layout/AppShell";
import BalanceCard from "@/components/home/BalanceCard";
import ChatContainer from "@/components/chat/ChatContainer";
import ChatComposer from "@/components/chat/ChatComposer";
import PinModal from "@/components/chat/PinModal";
import ContactModal, { ContactFormData } from "@/components/chat/ContactModal";
import { VoiceRecorderHandle } from "@/components/chat/VoiceRecorder";
import { useChatStore } from "@/stores/chat-store";
import { useAuth } from "@/hooks/use-auth";
import { initializeMockContacts } from "@/services/contacts";

function HomeContent() {
  const { user } = useAuth();
  const { 
    messages, 
    loading, 
    error, 
    sendMessage, 
    clearMessages,
    isPinModalOpen,
    pinMode,
    setPinModal,
    handlePinSubmit,
    isContactModalOpen,
    contactPrefillName,
    setContactModal,
    handleSaveContact: saveContact
  } = useChatStore();

  const voiceRecorderRef = useRef<VoiceRecorderHandle>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  // Initialize mock contacts in Firestore on first load
  useEffect(() => {
    if (user?.uid) {
      initializeMockContacts(user.uid).catch(console.error);
    }
  }, [user?.uid]);

  const handleVoiceTranscript = (text: string) => {
    // Send the transcribed text as a message
    sendMessage(text);
  };

  const handleToggleRecording = () => {
    if (voiceRecorderRef.current) {
      if (isRecording) {
        voiceRecorderRef.current.stopRecording();
      } else {
        voiceRecorderRef.current.startRecording();
      }
    }
  };

  const handleSaveContact = async (contact: ContactFormData) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    await saveContact(user.uid, {
      name: contact.name,
      bank: contact.bank,
      accountNumber: contact.accountNumber,
    });
  };

  return (
    <AppShell>
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        {/* Header with balance */}
        <div className="border-b border-[rgba(192,192,192,0.1)] bg-[rgba(0,0,0,0.3)] backdrop-blur-xl px-3 py-3 md:px-6 md:py-4">
          <div className="max-w-4xl mx-auto">
            <BalanceCard />
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col min-h-0">
          <ChatContainer 
            messages={messages} 
            loading={loading || isTranscribing} 
            error={error}
            onVoiceTranscript={handleVoiceTranscript}
            onClearMessages={clearMessages}
            onRecordingChange={setIsRecording}
            onTranscribingChange={setIsTranscribing}
            recorderRef={voiceRecorderRef}
          />
          <ChatComposer 
            onSend={sendMessage} 
            loading={loading} 
            isRecording={isRecording}
            onToggleRecording={handleToggleRecording}
          />
        </div>
      </div>

      {/* PIN Modal */}
      <PinModal
        isOpen={isPinModalOpen}
        mode={pinMode}
        onClose={() => setPinModal(false, pinMode)}
        onSubmit={handlePinSubmit}
      />

      {/* Contact Modal */}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setContactModal(false)}
        onSave={handleSaveContact}
        prefillName={contactPrefillName}
      />
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <AuthGuard>
      <HomeContent />
    </AuthGuard>
  );
}
