"use client";

import { useState, useRef, KeyboardEvent } from "react";
import { motion } from "framer-motion";

interface ChatComposerProps {
  onSend: (message: string) => void;
  loading?: boolean;
  isRecording?: boolean;
  onToggleRecording?: () => void;
}

export default function ChatComposer({ onSend, loading = false, isRecording = false, onToggleRecording }: ChatComposerProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    
    onSend(trimmed);
    setMessage('');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    
    // Auto-resize textarea
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  return (
    <div className="fixed lg:relative bottom-0 left-0 right-0 border-t border-[rgba(192,192,192,0.1)] bg-[rgba(0,0,0,0.85)] backdrop-blur-xl z-40 lg:z-auto">
      <div className="max-w-4xl mx-auto px-3 py-3 md:px-4 md:py-4">
        <div className="flex items-end gap-3">
          {/* Textarea */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Send money, pay bills, or ask a question..."
              disabled={loading}
              rows={1}
              className="w-full resize-none bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] rounded-2xl px-4 py-3 pr-12 text-white text-base placeholder:text-[rgba(255,255,255,0.4)] focus:outline-none focus:border-[rgba(86,229,164,0.4)] disabled:opacity-50 transition-all duration-200"
              style={{ maxHeight: '120px', fontSize: '16px' }}
            />
            
            {/* Character count (optional) */}
            {message.length > 200 && (
              <span className="absolute bottom-2 right-4 text-xs text-[rgba(255,255,255,0.3)]">
                {message.length}
              </span>
            )}
          </div>

          {/* Send button */}
          <motion.button
            onClick={handleSend}
            disabled={!message.trim() || loading}
            whileHover={{ scale: message.trim() && !loading ? 1.05 : 1 }}
            whileTap={{ scale: message.trim() && !loading ? 0.95 : 1 }}
            className="flex-shrink-0 w-11 h-11 rounded-full bg-gradient-to-br from-[rgba(192,192,192,0.9)] to-[rgba(86,229,164,0.8)] flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed shadow-lg transition-all duration-200"
          >
            {loading ? (
              <svg className="w-5 h-5 text-black animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </motion.button>

          {/* Mic button - synced with center recording */}
          <motion.button
            onClick={onToggleRecording}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
              isRecording
                ? 'bg-gradient-to-br from-[#f5a4b6] to-[#e53e5d] border-2 border-[#f5a4b6]'
                : 'bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] hover:border-[rgba(86,229,164,0.3)]'
            }`}
          >
            {isRecording ? (
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="1" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-[rgba(255,255,255,0.6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
              </svg>
            )}
          </motion.button>
        </div>

        {/* Hint text */}
        <p className="hidden md:block text-xs text-[rgba(255,255,255,0.3)] mt-2 text-center">
          Press Enter to send · Shift + Enter for new line
        </p>
      </div>
    </div>
  );
}
