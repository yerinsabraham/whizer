"use client";

import { motion } from "framer-motion";
import { ChatMessage } from "@/types";

interface ChatBubbleProps {
  message: ChatMessage;
}

export default function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3 md:mb-4`}
    >
      <div
        className={`max-w-[85%] md:max-w-[75%] lg:max-w-[65%] ${
          isUser
            ? 'bg-gradient-to-br from-[rgba(192,192,192,0.15)] to-[rgba(86,229,164,0.12)] border border-[rgba(86,229,164,0.2)] rounded-2xl rounded-br-md'
            : 'bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-2xl rounded-bl-md'
        } px-3 py-2 md:px-4 md:py-2.5 shadow-sm`}
      >
        {/* Message content */}
        <p
          className={`text-sm ${
            isUser ? 'text-white' : 'text-[rgba(255,255,255,0.9)]'
          } leading-relaxed whitespace-pre-wrap`}
        >
          {message.content}
        </p>

        {/* Timestamp */}
        <p className="text-xs text-[rgba(255,255,255,0.4)] mt-1.5">
          {formatTime(message.timestamp)}
        </p>

        {/* Intent actions (assistant only) */}
        {!isUser && message.intent && (
          <div className="mt-3 space-y-2">
            {message.intent.actions.map((action, index) => (
              <div
                key={index}
                className="bg-[rgba(86,229,164,0.08)] border border-[rgba(86,229,164,0.15)] rounded-lg px-3 py-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#56E5A4] uppercase">
                    {action.type}
                  </span>
                  {action.amount && (
                    <span className="text-sm font-bold text-white">
                      {action.currency} {action.amount.toLocaleString()}
                    </span>
                  )}
                </div>
                {action.beneficiary.name && (
                  <p className="text-xs text-[rgba(255,255,255,0.7)] mt-1">
                    To: {action.beneficiary.name}
                    {action.beneficiary.bank && ` • ${action.beneficiary.bank}`}
                  </p>
                )}
                {action.validation?.status === 'passed' && (
                  <div className="flex items-center gap-1 mt-2">
                    <svg className="w-3 h-3 text-[#56E5A4]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs text-[#56E5A4]">Verified</span>
                  </div>
                )}
                {action.missing_fields.length > 0 && (
                  <p className="text-xs text-[rgba(255,255,255,0.5)] mt-2">
                    Missing: {action.missing_fields.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  return new Date(date).toLocaleDateString();
}
