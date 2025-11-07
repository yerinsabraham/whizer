import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';

export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  meta?: Record<string, unknown>;
};

export type ChatSession = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
};

type ChatState = {
  sessions: ChatSession[];
  activeSessionId: string | null;
  hydrated: boolean;
  setActiveSession: (sessionId: string) => void;
  startNewSession: (title?: string) => ChatSession;
  appendMessage: (
    message: ChatMessage,
    options?: { sessionId?: string; updateTitle?: boolean },
  ) => void;
  renameSession: (sessionId: string, title: string) => void;
  markHydrated: () => void;
};

const createNoopStorage = (): StateStorage => ({
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
});

const storage = createJSONStorage(() => {
  if (typeof window === 'undefined') {
    return createNoopStorage();
  }
  return AsyncStorage;
});

const createEmptySession = (): ChatSession => {
  const now = new Date().toISOString();
  return {
    id: `session-${now}`,
    title: 'New Conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
};

export const useChatStore = create<ChatState>()(
  persist(
    set => ({
      sessions: [createEmptySession()],
      activeSessionId: null,
      hydrated: false,
      setActiveSession: sessionId =>
        set(state => {
          const exists = state.sessions.some(session => session.id === sessionId);
          if (!exists) {
            return state;
          }
          return {
            ...state,
            activeSessionId: sessionId,
          };
        }),
      startNewSession: (title?: string) => {
        const session = createEmptySession();
        if (title) {
          session.title = title;
        }
        set(state => ({
          sessions: [session, ...state.sessions],
          activeSessionId: session.id,
          hydrated: state.hydrated,
        }));
        return session;
      },
      appendMessage: (message, options) =>
        set(state => {
          const targetSessionId =
            options?.sessionId ?? state.activeSessionId ?? state.sessions[0]?.id;
          if (!targetSessionId) {
            return state;
          }

          const sessions = state.sessions.map(session => {
            if (session.id !== targetSessionId) {
              return session;
            }
            const messages = [...session.messages, message];
            const titleNeedsUpdate = options?.updateTitle && session.title === 'New Conversation';
            return {
              ...session,
              messages,
              updatedAt: message.createdAt,
              title: titleNeedsUpdate ? deriveTitleFromMessages(messages) : session.title,
            };
          });

          return {
            ...state,
            sessions,
            activeSessionId: targetSessionId,
          };
        }),
      renameSession: (sessionId, title) =>
        set(state => ({
          sessions: state.sessions.map(session =>
            session.id === sessionId ? { ...session, title } : session,
          ),
        })),
      markHydrated: () =>
        set(state => {
          const fallbackSessionId = state.sessions[0]?.id ?? null;
          return {
            ...state,
            hydrated: true,
            activeSessionId: state.activeSessionId ?? fallbackSessionId,
          };
        }),
    }),
    {
      name: 'whizer-chat-history',
      storage,
      partialize: state => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
      }),
      onRehydrateStorage: () => state => {
        state?.markHydrated();
      },
    },
  ),
);

function deriveTitleFromMessages(messages: ChatMessage[]): string {
  const firstUserMessage = messages.find(message => message.role === 'user');
  if (!firstUserMessage) {
    return 'New Conversation';
  }
  const trimmed = firstUserMessage.content.trim();
  if (!trimmed) {
    return 'New Conversation';
  }
  if (trimmed.length <= 40) {
    return trimmed;
  }
  return `${trimmed.slice(0, 37)}...`;
}
