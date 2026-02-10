'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { createContact, NIGERIAN_BANKS } from '@/services/contacts';

export default function AddContactPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    accountNumber: '',
    bank: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [showBankDropdown, setShowBankDropdown] = useState(false);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      setError('Please sign in to add contacts');
      return;
    }

    if (!formData.name.trim()) {
      setError('Please enter a contact name');
      return;
    }

    if (!formData.accountNumber.trim()) {
      setError('Please enter an account number');
      return;
    }

    if (!/^\d{10}$/.test(formData.accountNumber)) {
      setError('Account number must be exactly 10 digits');
      return;
    }

    if (!formData.bank) {
      setError('Please select a bank');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      await createContact({
        name: formData.name.trim(),
        accountNumber: formData.accountNumber,
        bank: formData.bank,
      });
      
      // Navigate back to contacts list
      router.push('/contacts');
    } catch (err) {
      console.error('Failed to create contact:', err);
      setError('Failed to create contact. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  // Handle bank selection
  const handleBankSelect = (bank: string) => {
    handleInputChange('bank', bank);
    setShowBankDropdown(false);
  };

  // Filter banks based on search
  const [bankSearch, setBankSearch] = useState('');
  const filteredBanks = NIGERIAN_BANKS.filter(bank =>
    bank.toLowerCase().includes(bankSearch.toLowerCase())
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0C0C10] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#56E5A4] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-[#0C0C10] text-white">
      {/* Header */}
      <div className="sticky top-0 bg-[#0C0C10] border-b border-[rgba(255,255,255,0.1)] px-4 py-4 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            disabled={loading}
            className="w-10 h-10 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center hover:bg-[rgba(255,255,255,0.15)] transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold">Add Contact</h1>
        </div>
      </div>

      <div className="p-6 max-w-md mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Contact Name */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <label className="block text-sm font-medium text-white mb-3">
              Contact Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="Enter full name"
              disabled={loading}
              className="w-full px-4 py-3 bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] rounded-xl text-white placeholder-[rgba(255,255,255,0.4)] focus:border-[#56E5A4] focus:outline-none disabled:opacity-50"
              maxLength={50}
            />
          </motion.div>

          {/* Account Number */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <label className="block text-sm font-medium text-white mb-3">
              Account Number
            </label>
            <input
              type="text"
              value={formData.accountNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, ''); // Only digits
                if (value.length <= 10) {
                  handleInputChange('accountNumber', value);
                }
              }}
              placeholder="Enter 10-digit account number"
              disabled={loading}
              className="w-full px-4 py-3 bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] rounded-xl text-white placeholder-[rgba(255,255,255,0.4)] focus:border-[#56E5A4] focus:outline-none disabled:opacity-50"
              maxLength={10}
            />
            <p className="text-xs text-[rgba(255,255,255,0.4)] mt-2">
              {formData.accountNumber.length}/10 digits
            </p>
          </motion.div>

          {/* Bank Selection */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="relative"
          >
            <label className="block text-sm font-medium text-white mb-3">
              Bank
            </label>
            
            <button
              type="button"
              onClick={() => setShowBankDropdown(!showBankDropdown)}
              disabled={loading}
              className="w-full px-4 py-3 bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] rounded-xl text-left focus:border-[#56E5A4] focus:outline-none disabled:opacity-50 flex items-center justify-between"
            >
              <span className={formData.bank ? 'text-white' : 'text-[rgba(255,255,255,0.4)]'}>
                {formData.bank || 'Select a bank'}
              </span>
              <svg 
                className={`w-5 h-5 text-[rgba(255,255,255,0.4)] transition-transform ${showBankDropdown ? 'rotate-180' : ''}`}
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Bank Dropdown */}
            {showBankDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-full left-0 right-0 mt-2 bg-[#0C0C10] border border-[rgba(255,255,255,0.1)] rounded-xl shadow-2xl z-20 max-h-60 overflow-hidden"
              >
                {/* Search */}
                <div className="p-3 border-b border-[rgba(255,255,255,0.05)]">
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    placeholder="Search banks..."
                    className="w-full px-3 py-2 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-lg text-white text-sm placeholder-[rgba(255,255,255,0.4)] focus:outline-none"
                  />
                </div>

                {/* Bank List */}
                <div className="max-h-48 overflow-y-auto">
                  {filteredBanks.map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => handleBankSelect(bank)}
                      className="w-full px-4 py-3 text-left hover:bg-[rgba(255,255,255,0.05)] transition-colors border-b border-[rgba(255,255,255,0.02)] last:border-b-0"
                    >
                      <span className="text-white">{bank}</span>
                    </button>
                  ))}
                  
                  {filteredBanks.length === 0 && (
                    <div className="px-4 py-6 text-center text-[rgba(255,255,255,0.4)]">
                      No banks found
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl"
            >
              <p className="text-red-400 text-sm">{error}</p>
            </motion.div>
          )}

          {/* Submit Button */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            type="submit"
            disabled={loading || !formData.name || !formData.accountNumber || !formData.bank}
            className="w-full py-4 bg-gradient-to-r from-[#56E5A4] to-[#3BC47D] text-[#0C0C10] font-bold text-lg rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:from-[#3BC47D] hover:to-[#2BA968] transition-all flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-[#0C0C10] border-t-transparent rounded-full animate-spin"></div>
                Adding Contact...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Contact
              </>
            )}
          </motion.button>

          {/* Info */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="p-4 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-xl"
          >
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-[#56E5A4] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h4 className="text-sm font-medium text-white mb-1">Contact Information</h4>
                <p className="text-xs text-[rgba(255,255,255,0.6)] leading-relaxed">
                  Add contacts to make sending money faster. Whizer&apos;s AI will be able to send money to these contacts when you mention their names.
                </p>
              </div>
            </div>
          </motion.div>
        </form>
      </div>

      {/* Overlay to close bank dropdown */}
      {showBankDropdown && (
        <div 
          className="fixed inset-0 z-10"
          onClick={() => setShowBankDropdown(false)}
        />
      )}
    </div>
  );
}