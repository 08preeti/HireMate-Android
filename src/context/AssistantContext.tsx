import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as Speech from 'expo-speech';
import { usePathname } from 'expo-router';

import { useAuth } from './AuthContext';
import { usePlatformSettings } from './PlatformSettingsContext';
import {
  assistantService,
  type DailyBriefing,
  type WeatherData,
} from '../services/assistantService';
import type { AssistantMessage } from '../types';

export type OrbState = 'idle' | 'thinking' | 'speaking';

interface PendingAction {
  type: string;
  text: string;
  payload: Record<string, unknown>;
}

interface AssistantContextValue {
  isOpen: boolean;
  orbState: OrbState;
  messages: AssistantMessage[];
  loading: boolean;
  isMuted: boolean;
  briefing: DailyBriefing | null;
  weather: WeatherData | null;
  pendingAction: PendingAction | null;
  openAssistant: () => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
  toggleMute: () => void;
  sendMessage: (text: string) => Promise<void>;
  confirmAction: () => Promise<void>;
  cancelAction: () => void;
  loadBriefing: () => Promise<void>;
  loadWeather: () => Promise<void>;
  clearHistory: () => Promise<void>;
  stopSpeaking: () => void;
}

const AssistantContext = createContext<AssistantContextValue | undefined>(undefined);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { authenticated, token, role, user } = useAuth();
  const { jarvisEnabled, voiceEnabled } = usePlatformSettings();

  const [isOpen, setIsOpen] = useState(false);
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [briefing, setBriefing] = useState<DailyBriefing | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const stopSpeaking = useCallback(() => {
    void Speech.stop();
    setOrbState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  // Reset JARVIS state whenever user logs out or switches role.
  useEffect(() => {
    if (!authenticated || !user?._id) {
      setIsOpen(false);
      setMessages([]);
      setBriefing(null);
      setWeather(null);
      setPendingAction(null);
      stopSpeaking();
    }
  }, [authenticated, role, user?._id, stopSpeaking]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || isMuted || !text.trim()) return;
      void Speech.stop();
      setOrbState('speaking');
      Speech.speak(text, {
        onDone: () => setOrbState('idle'),
        onStopped: () => setOrbState('idle'),
        onError: () => setOrbState('idle'),
      });
    },
    [voiceEnabled, isMuted],
  );

  const openAssistant = useCallback(() => {
    if (!authenticated || !jarvisEnabled) return;
    setIsOpen(true);
    if (messages.length === 0 && token) {
      void assistantService
        .fetchGreeting(token)
        .then((res) => {
          if (res.greeting) {
            setMessages([
              {
                id: `greet-${Date.now()}`,
                role: 'assistant',
                content: res.greeting,
                timestamp: new Date().toISOString(),
                suggestedQueries: res.suggestedQueries,
              },
            ]);
          }
        })
        .catch(() => {
          const fallback =
            role === 'employer'
              ? 'Hello! I am JARVIS, your Employer assistant. Ask me about your posted jobs, applicants, or active work.'
              : 'Hello! I am JARVIS, your Worker assistant. Ask me to find jobs, check your applications, or give career tips.';
          setMessages([
            {
              id: `greet-${Date.now()}`,
              role: 'assistant',
              content: fallback,
              timestamp: new Date().toISOString(),
            },
          ]);
        });
    }
  }, [authenticated, jarvisEnabled, messages.length, token, role]);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
    stopSpeaking();
  }, [stopSpeaking]);

  const toggleAssistant = useCallback(() => {
    if (isOpen) closeAssistant();
    else openAssistant();
  }, [isOpen, closeAssistant, openAssistant]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      if (!prev) void Speech.stop();
      return !prev;
    });
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !token) return;

      const userMsg: AssistantMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      setOrbState('thinking');

      try {
        const res = await assistantService.sendMessage(token, {
          message: trimmed,
          context: {
            currentRoute: pathname,
            role,
          },
        });

        const botMsg: AssistantMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          action: res.action,
          suggestedQueries: res.suggestedQueries,
        };
        setMessages((prev) => [...prev, botMsg]);

        if (res.action?.requiresConfirmation) {
          setPendingAction({
            type: res.action.type,
            text: res.action.confirmationText || res.reply,
            payload: (res.action.payload || res.action.data || {}) as Record<string, unknown>,
          });
        }

        speak(res.reply);
      } catch (err) {
        const errText =
          err instanceof Error
            ? err.message
            : 'JARVIS could not reach the server. Please try again.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: errText,
            timestamp: new Date().toISOString(),
          },
        ]);
        setOrbState('idle');
      } finally {
        setLoading(false);
      }
    },
    [token, pathname, role, speak],
  );

  const confirmAction = useCallback(async () => {
    if (!token || !pendingAction) return;
    setLoading(true);
    try {
      await assistantService.executeAction(token, pendingAction.type, pendingAction.payload);
      setMessages((prev) => [
        ...prev,
        {
          id: `ok-${Date.now()}`,
          role: 'assistant',
          content: 'Action confirmed and completed.',
          timestamp: new Date().toISOString(),
        },
      ]);
      setPendingAction(null);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `fail-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Action failed.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [token, pendingAction]);

  const cancelAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  const loadBriefing = useCallback(async () => {
    if (!token) return;
    try {
      const res = await assistantService.fetchDailyBriefing(token);
      setBriefing(res);
      if (res.summary) {
        setMessages((prev) => [
          ...prev,
          {
            id: `brief-${Date.now()}`,
            role: 'assistant',
            content: res.summary,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      // Ignore
    }
  }, [token]);

  const loadWeather = useCallback(async () => {
    if (!token) return;
    try {
      const res = await assistantService.fetchWeather(token);
      setWeather(res);
    } catch {
      // Ignore
    }
  }, [token]);

  const clearHistory = useCallback(async () => {
    if (!token) return;
    try {
      await assistantService.clearHistory(token);
      setMessages([]);
      setPendingAction(null);
    } catch {
      // Ignore
    }
  }, [token]);

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      orbState,
      messages,
      loading,
      isMuted,
      briefing,
      weather,
      pendingAction,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      toggleMute,
      sendMessage,
      confirmAction,
      cancelAction,
      loadBriefing,
      loadWeather,
      clearHistory,
      stopSpeaking,
    }),
    [
      isOpen,
      orbState,
      messages,
      loading,
      isMuted,
      briefing,
      weather,
      pendingAction,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      toggleMute,
      sendMessage,
      confirmAction,
      cancelAction,
      loadBriefing,
      loadWeather,
      clearHistory,
      stopSpeaking,
    ],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used inside AssistantProvider.');
  }
  return ctx;
}
