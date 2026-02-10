"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface ContactFormData {
  name: string;
  bank: string;
  accountNumber: string;
}

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contact: ContactFormData) => Promise<void>;
  prefillName?: string;
}

export default function ContactModal({ isOpen, onClose, onSave, prefillName }: ContactModalProps) {
  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    bank: "",
    accountNumber: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prefill name when modal opens
  useEffect(() => {
    if (isOpen && prefillName) {
      setFormData(prev => ({ ...prev, name: prefillName }));
    }
  }, [isOpen, prefillName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.name.trim()) {
      setError("Name is required");
      return;
    }
    if (!formData.bank.trim()) {
      setError("Bank is required");
      return;
    }
    if (!formData.accountNumber.trim()) {
      setError("Account number is required");
      return;
    }

    setLoading(true);
    try {
      await onSave(formData);
      // Reset form
      setFormData({
        name: "",
        bank: "",
        accountNumber: "",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save contact");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        name: "",
        bank: "",
        accountNumber: "",
      });
      setError(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md bg-[#0d1225] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(255,255,255,0.1)]">
            <h2 className="text-xl font-semibold text-white">Add Contact</h2>
            <button
              onClick={handleClose}
              disabled={loading}
              className="p-1 hover:bg-[rgba(255,255,255,0.05)] rounded-lg transition-colors disabled:opacity-50"
            >
              <svg className="w-5 h-5 text-[rgba(255,255,255,0.6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[rgba(245,164,182,0.1)] border border-[rgba(245,164,182,0.2)] rounded-lg px-3 py-2"
              >
                <p className="text-sm text-[#f5a4b6]">{error}</p>
              </motion.div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-[rgba(255,255,255,0.8)] mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., John Doe"
                disabled={loading}
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] rounded-xl px-4 py-3 text-white placeholder:text-[rgba(255,255,255,0.3)] focus:outline-none focus:border-[rgba(86,229,164,0.4)] disabled:opacity-50 transition-all"
              />
            </div>

            {/* Bank */}
            <div>
              <label className="block text-sm font-medium text-[rgba(255,255,255,0.8)] mb-2">
                Bank
              </label>
              <input
                type="text"
                value={formData.bank}
                onChange={(e) => setFormData(prev => ({ ...prev, bank: e.target.value }))}
                placeholder="e.g., GTBank"
                disabled={loading}
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] rounded-xl px-4 py-3 text-white placeholder:text-[rgba(255,255,255,0.3)] focus:outline-none focus:border-[rgba(86,229,164,0.4)] disabled:opacity-50 transition-all"
              />
            </div>

            {/* Account Number */}
            <div>
              <label className="block text-sm font-medium text-[rgba(255,255,255,0.8)] mb-2">
                Account Number
              </label>
              <input
                type="text"
                value={formData.accountNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                placeholder="e.g., 0123456789"
                disabled={loading}
                maxLength={10}
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] rounded-xl px-4 py-3 text-white placeholder:text-[rgba(255,255,255,0.3)] focus:outline-none focus:border-[rgba(86,229,164,0.4)] disabled:opacity-50 transition-all"
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="flex-1 px-4 py-3 rounded-xl bg-[rgba(255,255,255,0.05)] border border-[rgba(192,192,192,0.2)] text-[rgba(255,255,255,0.8)] hover:bg-[rgba(255,255,255,0.08)] disabled:opacity-50 transition-all font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-[#56E5A4] to-[#45d493] text-[#0a0e27] hover:shadow-lg hover:shadow-[rgba(86,229,164,0.3)] disabled:opacity-50 transition-all font-semibold"
              >
                {loading ? "Saving..." : "Save Contact"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
