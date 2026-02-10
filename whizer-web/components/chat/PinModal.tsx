"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface PinModalProps {
  isOpen: boolean;
  mode: "setup" | "verify";
  onClose: () => void;
  onSubmit: (pin: string) => Promise<void>;
  error?: string | null;
}

export default function PinModal({ isOpen, mode, onClose, onSubmit, error }: PinModalProps) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState(["", "", "", ""]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen && inputRefs.current[0]) {
      inputRefs.current[0]?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setPin(["", "", "", ""]);
      setConfirmPin(["", "", "", ""]);
      setShowConfirm(false);
      setLocalError(null);
    }
  }, [isOpen]);

  const handlePinChange = (index: number, value: string, isConfirm: boolean = false) => {
    if (!/^\d*$/.test(value)) return;

    const newPin = isConfirm ? [...confirmPin] : [...pin];
    newPin[index] = value.slice(-1);
    
    if (isConfirm) {
      setConfirmPin(newPin);
    } else {
      setPin(newPin);
    }

    // Auto-focus next input
    if (value && index < 3) {
      const nextIndex = isConfirm ? index + 4 : index;
      inputRefs.current[nextIndex + 1]?.focus();
    }

    // Auto-submit when all 4 digits entered
    if (index === 3 && value) {
      const fullPin = newPin.join("");
      if (mode === "setup" && !isConfirm && !showConfirm) {
        setShowConfirm(true);
        setTimeout(() => inputRefs.current[4]?.focus(), 100);
      } else if (mode === "setup" && isConfirm) {
        handleSetupSubmit(pin.join(""), fullPin);
      } else if (mode === "verify") {
        handleVerifySubmit(fullPin);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent, isConfirm: boolean = false) => {
    if (e.key === "Backspace") {
      const currentPin = isConfirm ? confirmPin : pin;
      if (!currentPin[index] && index > 0) {
        const prevIndex = isConfirm ? index + 4 : index;
        inputRefs.current[prevIndex - 1]?.focus();
      }
    }
  };

  const handleSetupSubmit = async (pinValue: string, confirmValue: string) => {
    setLocalError(null);
    
    if (pinValue !== confirmValue) {
      setLocalError("PINs do not match");
      setConfirmPin(["", "", "", ""]);
      setTimeout(() => inputRefs.current[4]?.focus(), 100);
      return;
    }

    setLoading(true);
    try {
      await onSubmit(pinValue);
      onClose();
    } catch {
      setLocalError("Failed to setup PIN");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (pinValue: string) => {
    setLoading(true);
    setLocalError(null);
    try {
      await onSubmit(pinValue);
      onClose();
    } catch {
      setLocalError("Incorrect PIN");
      setPin(["", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[rgba(15,15,30,0.95)] border border-[rgba(255,255,255,0.1)] rounded-3xl p-6 md:p-8 max-w-md w-full"
        >
          <h2 className="text-2xl font-bold text-white mb-2 text-center">
            {mode === "setup" ? "Create Transaction PIN" : "Enter Your PIN"}
          </h2>
          <p className="text-sm text-[rgba(255,255,255,0.6)] mb-6 text-center">
            {mode === "setup" 
              ? "Create a 4-digit PIN to secure your transactions"
              : "Enter your 4-digit PIN to confirm this transaction"}
          </p>

          {/* PIN Input */}
          <div className="mb-6">
            {!showConfirm && (
              <>
                <label className="text-xs text-[rgba(255,255,255,0.5)] mb-2 block">
                  {mode === "setup" ? "Enter PIN" : "PIN"}
                </label>
                <div className="flex gap-3 justify-center mb-4">
                  {pin.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => { inputRefs.current[index] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(index, e.target.value, false)}
                      onKeyDown={(e) => handleKeyDown(index, e, false)}
                      className="w-14 h-14 text-center text-2xl font-bold bg-[rgba(255,255,255,0.05)] border-2 border-[rgba(255,255,255,0.1)] focus:border-[#56E5A4] rounded-xl text-white outline-none transition-all"
                      disabled={loading}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Confirm PIN (setup mode only) */}
            {mode === "setup" && showConfirm && (
              <>
                <label className="text-xs text-[rgba(255,255,255,0.5)] mb-2 block">
                  Confirm PIN
                </label>
                <div className="flex gap-3 justify-center mb-4">
                  {confirmPin.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => { inputRefs.current[index + 4] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(index, e.target.value, true)}
                      onKeyDown={(e) => handleKeyDown(index, e, true)}
                      className="w-14 h-14 text-center text-2xl font-bold bg-[rgba(255,255,255,0.05)] border-2 border-[rgba(255,255,255,0.1)] focus:border-[#56E5A4] rounded-xl text-white outline-none transition-all"
                      disabled={loading}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Error message */}
          {(localError || error) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 bg-[rgba(245,164,182,0.1)] border border-[rgba(245,164,182,0.2)] rounded-xl"
            >
              <p className="text-sm text-[#f5a4b6] text-center">{localError || error}</p>
            </motion.div>
          )}

          {/* Loading indicator */}
          {loading && (
            <div className="flex justify-center mb-4">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-[#56E5A4] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          {/* Cancel button */}
          <button
            onClick={onClose}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] text-white transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
