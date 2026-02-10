"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import VoiceRecorder, { VoiceRecorderHandle } from "./VoiceRecorder";
import { ChatMessage } from "@/types";

interface ChatContainerProps {
  messages: ChatMessage[];
  loading?: boolean;
  error?: string | null;
  onVoiceTranscript?: (text: string) => void;
  onClearMessages?: () => void;
  onRecordingChange?: (isRecording: boolean) => void;
  onTranscribingChange?: (isTranscribing: boolean) => void;
  recorderRef?: React.RefObject<VoiceRecorderHandle | null>;
}

export default function ChatContainer({ 
  messages, 
  loading = false, 
  error, 
  onVoiceTranscript,
  onClearMessages,
  onRecordingChange,
  onTranscribingChange,
  recorderRef
}: ChatContainerProps) {
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showAllMessages, setShowAllMessages] = useState(false);
  const internalRecorderRef = useRef<VoiceRecorderHandle>(null);
  
  // Use provided ref or internal ref
  const voiceRecorderRef = recorderRef || internalRecorderRef;

  const handleTranscript = (text: string) => {
    setVoiceError(null);
    if (onVoiceTranscript) {
      onVoiceTranscript(text);
    }
  };

  const handleVoiceError = (errorMessage: string) => {
    setVoiceError(errorMessage);
  };

  const handleClear = () => {
    if (onClearMessages) {
      onClearMessages();
      setShowAllMessages(false);
    }
  };

  // Get the last 2 messages for spotlight display
  const latestMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const previousMessage = messages.length > 1 ? messages[messages.length - 2] : null;
  const hasOlderMessages = messages.length > 2;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-3 py-6 md:px-4 md:py-8 relative">
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[500px]">
        
        {/* Clear button - top right */}
        {messages.length > 0 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={handleClear}
            className="absolute top-4 right-4 p-2 rounded-full bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.06)] transition-colors"
            title="Clear messages"
          >
            <svg className="w-5 h-5 text-[rgba(255,255,255,0.6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </motion.button>
        )}

        {/* Expand to see all messages */}
        {hasOlderMessages && !showAllMessages && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setShowAllMessages(true)}
            className="absolute top-4 left-4 flex items-center gap-2 px-3 py-2 rounded-full bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.06)] transition-colors"
          >
            <svg className="w-4 h-4 text-[rgba(255,255,255,0.6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            <span className="text-xs text-[rgba(255,255,255,0.6)]">
              {messages.length - 2} older
            </span>
          </motion.button>
        )}

        {/* All messages view (scrollable) */}
        {showAllMessages && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full mb-6 max-h-[300px] overflow-y-auto space-y-3 p-4 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.06)] rounded-2xl"
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs text-[rgba(255,255,255,0.5)]">Message history</span>
              <button
                onClick={() => setShowAllMessages(false)}
                className="text-xs text-[#56E5A4] hover:text-[#45d493]"
              >
                Hide
              </button>
            </div>
            {messages.slice(0, -2).map((msg) => (
              <div
                key={msg.id}
                className={`text-sm p-3 rounded-xl ${
                  msg.role === "user"
                    ? "bg-[#56E5A4] text-[#0a0e27] ml-8"
                    : "bg-[rgba(255,255,255,0.04)] text-[rgba(255,255,255,0.9)] mr-8"
                }`}
              >
                {msg.content}
              </div>
            ))}
          </motion.div>
        )}

        {/* Voice error message */}
        {voiceError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-[rgba(245,164,182,0.1)] border border-[rgba(245,164,182,0.2)] rounded-xl px-4 py-3 mb-4"
          >
            <p className="text-sm text-[#f5a4b6] text-center">{voiceError}</p>
          </motion.div>
        )}

        {/* Error message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-[rgba(245,164,182,0.1)] border border-[rgba(245,164,182,0.2)] rounded-xl px-4 py-3 mb-4"
          >
            <p className="text-sm text-[#f5a4b6] text-center">{error}</p>
          </motion.div>
        )}

        {/* Message Spotlight - Latest message (centered, bold, large) */}
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 w-full">
          <AnimatePresence mode="wait">
            {latestMessage && (
              <motion.div
                key={latestMessage.id}
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className={`text-center px-6 py-4 rounded-2xl max-w-md ${
                  latestMessage.role === "user"
                    ? "bg-[#56E5A4] text-[#0a0e27]"
                    : "bg-[rgba(255,255,255,0.06)] text-[rgba(255,255,255,0.95)] border border-[rgba(255,255,255,0.08)]"
                }`}
              >
                <p className="text-lg md:text-xl font-semibold leading-relaxed">
                  {latestMessage.content}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Previous message (smaller, below latest) */}
          <AnimatePresence mode="wait">
            {previousMessage && (
              <motion.div
                key={previousMessage.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ delay: 0.1 }}
                className={`text-center px-4 py-2 rounded-xl max-w-sm ${
                  previousMessage.role === "user"
                    ? "bg-[rgba(86,229,164,0.2)] text-[rgba(86,229,164,0.9)]"
                    : "bg-[rgba(255,255,255,0.03)] text-[rgba(255,255,255,0.6)] border border-[rgba(255,255,255,0.04)]"
                }`}
              >
                <p className="text-sm md:text-base font-normal">
                  {previousMessage.content}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 px-4 py-3 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-2xl"
            >
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-[rgba(255,255,255,0.4)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-[rgba(255,255,255,0.4)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-[rgba(255,255,255,0.4)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs text-[rgba(255,255,255,0.5)]">
                Analyzing...
              </span>
            </motion.div>
          )}
        </div>

        {/* Voice Recorder - Always visible at center */}
        <div className="mt-8">
          <VoiceRecorder 
            ref={voiceRecorderRef}
            onTranscript={handleTranscript}
            onError={handleVoiceError}
            onRecordingChange={onRecordingChange}
            onTranscribingChange={onTranscribingChange}
          />
        </div>

      </div>
    </div>
  );
}
