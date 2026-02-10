"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatMessage, IntentResponse, Action } from '@/types';
import { Contact } from '@/types/transaction';
import { intentsService, pinService, databaseService } from '@/services/api';
import { initiateTransfer } from '@/services/transfer';

interface ChatStore {
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  isPinModalOpen: boolean;
  pinMode: 'setup' | 'verify';
  pendingTransaction: Action | null;
  isContactModalOpen: boolean;
  contactPrefillName: string;
  lastUserMessage: string;
  
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => void;
  clearError: () => void;
  setPinModal: (isOpen: boolean, mode: 'setup' | 'verify') => void;
  handlePinSubmit: (pin: string) => Promise<void>;
  executeTransaction: (action: Action) => Promise<void>;
  setContactModal: (isOpen: boolean, prefillName?: string) => void;
  handleSaveContact: (userId: string, contact: Omit<Contact, 'id'>) => Promise<void>;
}

export const useChatStore = create<ChatStore>()(
  persist(
    (set, get) => ({
      messages: [],
      loading: false,
      error: null,
      isPinModalOpen: false,
      pinMode: 'verify',
      pendingTransaction: null,
      isContactModalOpen: false,
      contactPrefillName: '',
      lastUserMessage: '',

      sendMessage: async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        // Store the last user message for potential retry after contact addition
        set({ lastUserMessage: trimmed });

        // Add user message
        const userMessage: ChatMessage = {
          id: `user-${Date.now()}`,
          role: 'user',
          content: trimmed,
          timestamp: new Date(),
        };

        set((state) => ({
          messages: [...state.messages, userMessage],
          loading: true,
          error: null,
        }));

        try {
          // Call backend intent API
          const intentResponse = await intentsService.parseIntent(trimmed);

          // Add assistant response
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: formatIntentResponse(intentResponse),
            timestamp: new Date(),
            intent: intentResponse,
          };

          set((state) => ({
            messages: [...state.messages, assistantMessage],
            loading: false,
          }));

          // Check if contact needs to be added (when bank or account_number is missing for a transfer)
          const needsContactAction = intentResponse.actions.find(
            (action: Action) =>
              action.type === 'transfer' &&
              action.missing_fields &&
              action.missing_fields.length > 0 &&
              (action.missing_fields.includes('bank') ||
                action.missing_fields.includes('account_number'))
          );

          console.log('🔍 Checking for missing contact...', {
            needsContactAction: !!needsContactAction,
            action: needsContactAction,
            allActions: intentResponse.actions,
          });

          if (needsContactAction) {
            // Extract name from beneficiary if available
            const prefillName = needsContactAction.beneficiary?.name || '';
            
            console.log('✅ Opening contact modal with prefill:', prefillName);
            
            set({
              isContactModalOpen: true,
              contactPrefillName: prefillName,
            });
            return; // Don't proceed to PIN modal
          }

          // Check if transaction is ready for PIN confirmation
          const transactionAction = intentResponse.actions.find(
            (action: Action) => 
              (action.type === 'transfer' || action.type === 'airtime' || action.type === 'bill') &&
              (!action.missing_fields || action.missing_fields.length === 0) &&
              action.validation?.status !== 'failed'
          );

          if (transactionAction) {
            // Check if user has PIN set up
            const hasPin = await pinService.hasPin();
            
            set({
              pendingTransaction: transactionAction,
              isPinModalOpen: true,
              pinMode: hasPin ? 'verify' : 'setup',
            });
          }
        } catch (err) {
          const error = err as Error;
          set({
            error: error.message || 'Failed to process your request',
            loading: false,
          });
        }
      },

      setPinModal: (isOpen: boolean, mode: 'setup' | 'verify') => {
        set({ isPinModalOpen: isOpen, pinMode: mode });
      },

      handlePinSubmit: async (pin: string) => {
        const { pinMode, pendingTransaction } = get();

        try {
          if (pinMode === 'setup') {
            // Setup PIN
            await pinService.setupPin(pin);
            
            // After setup, verify the same PIN
            await pinService.verifyPin(pin);
            
            // Execute transaction
            if (pendingTransaction) {
              await get().executeTransaction(pendingTransaction);
            }
          } else {
            // Verify PIN
            await pinService.verifyPin(pin);
            
            // Execute transaction
            if (pendingTransaction) {
              await get().executeTransaction(pendingTransaction);
            }
          }

          // Close modal
          set({ isPinModalOpen: false, pendingTransaction: null });
        } catch (err) {
          const error = err as Error;
          throw new Error(error.message || 'PIN verification failed');
        }
      },

      executeTransaction: async (action: Action) => {
        try {
          // Only handle transfer transactions for now
          if (action.type !== 'transfer') {
            throw new Error(`Transaction type "${action.type}" is not yet supported`);
          }

          // Validate required fields
          if (!action.amount || !action.beneficiary?.name || !action.beneficiary?.account_number || !action.beneficiary?.bank) {
            throw new Error('Missing required transaction details');
          }

          // Call transfer API
          const transferResult = await initiateTransfer({
            amount: action.amount,
            beneficiary: {
              name: action.beneficiary.name,
              accountNumber: action.beneficiary.account_number,
              bank: action.beneficiary.bank,
              contactId: action.beneficiary.contact_id || undefined,
            },
            description: `Transfer to ${action.beneficiary.name}`,
          });

          if (!transferResult.success) {
            throw new Error(transferResult.error || 'Transfer failed');
          }

          // Show success message
          const successMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: `✅ Transfer successful!\n\n💸 Amount: ${action.currency} ${action.amount?.toLocaleString()}\n👤 Recipient: ${action.beneficiary.name}\n🏦 Bank: ${action.beneficiary.bank}\n💳 Account: ••••${action.beneficiary.account_number.slice(-4)}\n\n📊 Previous Balance: ₦${transferResult.data?.previousBalance.toLocaleString()}\n📊 New Balance: ₦${transferResult.data?.newBalance.toLocaleString()}\n\n✅ Your money has been sent successfully!`,
            timestamp: new Date(),
          };

          set((state) => ({
            messages: [...state.messages, successMessage],
          }));

          // Trigger balance refresh in the UI
          window.dispatchEvent(new CustomEvent('balanceUpdate', { 
            detail: { newBalance: transferResult.data?.newBalance } 
          }));

        } catch (err) {
          const error = err as Error;
          const errorMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: `❌ Transaction failed: ${error.message}`,
            timestamp: new Date(),
          };

          set((state) => ({
            messages: [...state.messages, errorMessage],
          }));
        }
      },

      clearMessages: () => set({ messages: [], error: null }),
      
      clearError: () => set({ error: null }),

      setContactModal: (isOpen: boolean, prefillName?: string) => {
        set({ 
          isContactModalOpen: isOpen, 
          contactPrefillName: prefillName || '' 
        });
      },

      handleSaveContact: async (userId: string, contact: Omit<Contact, 'id'>) => {
        try {
          // Save contact to database
          await databaseService.addContact(userId, contact);

          // Close contact modal
          set({ isContactModalOpen: false, contactPrefillName: '' });

          // Retry the original message
          const { lastUserMessage } = get();
          if (lastUserMessage) {
            await get().sendMessage(lastUserMessage);
          }
        } catch (err) {
          const error = err as Error;
          throw new Error(error.message || 'Failed to save contact');
        }
      },
    }),
    {
      name: 'whizer-chat-storage',
      partialize: (state) => ({ messages: state.messages }),
    }
  )
);

/**
 * Format IntentResponse into a readable assistant message
 */
function formatIntentResponse(intent: IntentResponse): string {
  const { actions, follow_up_question } = intent;

  if (actions.length === 0) {
    return "I couldn't understand that request. Could you try rephrasing?";
  }

  const parts: string[] = [];

  actions.forEach((action) => {
    const { type, amount, currency, beneficiary, missing_fields, validation } = action;

    if (type === 'unknown') {
      parts.push("I'm not sure what you'd like me to do.");
      return;
    }

    // Build confirmation message
    let msg = '';
    
    if (type === 'transfer' && beneficiary.name && amount) {
      msg = `Sending ${currency} ${amount.toLocaleString()} to ${beneficiary.name}`;
      if (beneficiary.bank) msg += ` at ${beneficiary.bank}`;
    } else if (type === 'airtime' && amount) {
      msg = `Purchasing ${currency} ${amount.toLocaleString()} airtime`;
      if (beneficiary.contact_id) msg += ` for ${beneficiary.contact_id}`;
    } else if (type === 'bill' && amount) {
      msg = `Paying ${currency} ${amount.toLocaleString()} for ${beneficiary.name || 'bill'}`;
    }

    if (msg) parts.push(msg);

    // Add validation status
    if (validation?.status === 'passed' && validation.verified_name) {
      parts.push(`✓ Account verified: ${validation.verified_name}`);
    } else if (validation?.status === 'failed' && validation.reason) {
      parts.push(`⚠️ ${validation.reason}`);
    }

    // Add missing fields
    if (missing_fields.length > 0) {
      parts.push(`Missing: ${missing_fields.join(', ')}`);
    }
  });

  // Add follow-up question
  if (follow_up_question) {
    parts.push(`\n${follow_up_question}`);
  }

  return parts.join('\n') || 'Ready to proceed?';
}
