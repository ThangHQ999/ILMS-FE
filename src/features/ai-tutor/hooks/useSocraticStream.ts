'use client';

import { useState, useRef, useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { askSiteHelp } from '@/lib/site-help';
import { isLinkRequest } from '@/lib/site-question';
import { ApiError } from '@/types/common';
import { socraticKeys } from '../constants';
import { streamChat } from '../services/socratic-chat.service';
import {
  ChatMessage,
  SocraticProgressState,
  SocraticStepProgress,
  SocraticKnowledgeContext,
  SSEErrorData,
} from '../types';
import { clearLiveTurn, getLiveTurn, setLiveTurn, subscribeLiveTurns, withLiveTurn } from '../utils/live-turns';
import { adoptDraftSiteTurns, saveSiteTurn } from '../utils/site-turns';

function toProgressState(step?: SocraticStepProgress | null): SocraticProgressState | null {
  if (!step) return null;
  return {
    stepId: step.step_id,
    exerciseId: step.exercise_id,
    currentStepNumber: step.number,
    totalSteps: step.total,
    currentStepAction: step.instruction,
    isCompleted: step.completed,
  };
}

interface UseSocraticStreamOptions {
  sessionId: string | null;
  initialMessages?: ChatMessage[];
  onSessionCreated?: (newSessionId: string) => void;
  jwtToken?: string;
  provider?: 'gemini' | 'openai';
  subject?: string | null;
  teacherId?: string | null;
  /** Owner of the questions about the website that are kept in this browser. */
  userId?: string;
}

export function useSocraticStream({
  sessionId,
  initialMessages = [],
  onSessionCreated,
  jwtToken,
  provider,
  subject,
  teacherId,
  userId = '',
}: UseSocraticStreamOptions) {
  const queryClient = useQueryClient();
  const locale = useLocale();
  const tSite = useTranslations('common.siteHelp');
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(sessionId);
  const [progressState, setProgressState] = useState<SocraticProgressState | null>(null);
  const [knowledgeContext, setKnowledgeContext] = useState<SocraticKnowledgeContext | null>(null);
  const [streamError, setStreamError] = useState<SSEErrorData | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastPropSessionIdRef = useRef<string | null>(sessionId);
  const hasLoadedDetailRef = useRef<boolean>(false);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // A turn started before the page was left, or by this page: shown over the messages while it arrives.
  const liveKey = activeSessionId ?? '';
  const liveTurn = useSyncExternalStore(subscribeLiveTurns, () => getLiveTurn(liveKey), () => undefined);
  const shownMessages = useMemo(() => withLiveTurn(messages, liveTurn), [messages, liveTurn]);
  const isBusy = isStreaming || Boolean(liveTurn?.answer.isStreaming);

  const isMountedRef = useRef(false);
  useEffect(() => {
    isMountedRef.current = true;
    // Leaving the page does not stop the answer: stopping it would lose the turn on the server.
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Sync activeSessionId and messages when sessionId changes externally
  useEffect(() => {
    // If sessionId prop changed to a different session
    if (sessionId !== lastPropSessionIdRef.current) {
      const isCurrentActive = Boolean(sessionId && sessionId === activeSessionId);
      lastPropSessionIdRef.current = sessionId;

      // Only reset messages if we aren't already active in this session
      if (!isCurrentActive) {
        // The other conversation's answer goes on arriving; this page only stops following it.
        abortControllerRef.current = null;
        setIsStreaming(false);
        hasLoadedDetailRef.current = false;
        setActiveSessionId(sessionId);
        setMessages(initialMessages);
        setProgressState(null);
        setKnowledgeContext(null);
        setStreamError(null);
        return;
      }
    }

    // If initialMessages just arrived from backend for this session and we have not loaded them yet
    // A conversation with no session yet can still hold questions about the website.
    if (initialMessages.length > 0 && !hasLoadedDetailRef.current && !isStreaming) {
      hasLoadedDetailRef.current = true;
      setMessages(initialMessages);
    }
  }, [sessionId, initialMessages, isStreaming, activeSessionId]);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      clearLiveTurn(activeSessionId ?? '');
      setMessages((prev) => prev.map((m) => m.isStreaming
        ? { ...m, isStreaming: false, streamStatus: null, isIncomplete: true } : m));
    }
  }, [activeSessionId]);

  const sendMessage = useCallback(
    async (text: string, { toTutor = false }: { toTutor?: boolean } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || isBusy) return;

      // A request for a page goes to the website assistant, which knows the real links; the tutor does not.
      const isForSite = !toTutor && isLinkRequest(trimmed);
      const siteId = `site-${crypto.randomUUID()}`;
      const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const shared = { session_id: activeSessionId || undefined, timestamp: timeStr, isLocal: isForSite || undefined };

      // The server replaces the temporary ids of a tutor turn; a website turn keeps its own.
      let question: ChatMessage = {
        ...shared,
        id: isForSite ? `${siteId}-question` : `user-temp-${Date.now()}`,
        sender: 'user',
        content: trimmed,
      };
      let answer: ChatMessage = {
        ...shared,
        id: isForSite ? `${siteId}-answer` : `ai-temp-${Date.now()}`,
        sender: 'ai',
        content: '',
        isStreaming: true,
        siteQuestion: isForSite ? trimmed : undefined,
      };
      /** Under which conversation the turn is kept; unknown until the server names a new one. */
      let key: string | null = activeSessionId ?? (isForSite ? '' : null);

      // The last message the server knows: where a question about the website is put back after a reload.
      const shownBefore = withLiveTurn(messagesRef.current, getLiveTurn(activeSessionId ?? ''));
      const afterId = [...shownBefore].reverse()
        .find((m) => !m.isLocal && !m.isIncomplete && !m.id.includes('-temp-'))?.id ?? null;

      // The turn before this one moves into the messages, so keeping this one does not drop it.
      clearLiveTurn(activeSessionId ?? '');
      setMessages([...shownBefore, question, answer]);
      if (key !== null) setLiveTurn(key, { question, answer });
      setIsStreaming(true);
      setStreamError(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      /** Whether this page still shows the conversation the turn belongs to. */
      const isHere = () => isMountedRef.current && abortControllerRef.current === controller;

      const updateAnswer = (patch: Partial<ChatMessage>) => {
        const previousId = answer.id;
        answer = { ...answer, ...patch };
        const next = answer;
        setMessages((prev) => prev.map((m) => (m.id === previousId ? next : m)));
        if (key !== null) setLiveTurn(key, { question, answer: next });
      };
      const fail = () => updateAnswer({ isStreaming: false, streamStatus: null, isIncomplete: true });

      if (isForSite) {
        let content: string;
        let isAnswered = false;
        try {
          content = (await askSiteHelp({ message: trimmed, page: '/ai-tutor', locale })).answer;
          isAnswered = true;
        } catch (error) {
          const code = error instanceof ApiError ? error.errorCode : undefined;
          content = tSite(code === 'SITE_ASSISTANT_RATE_LIMITED' ? 'tooMany' : 'failed');
        }
        // Stopping already settled the messages.
        if (controller.signal.aborted) return;
        if (isAnswered) {
          saveSiteTurn({ id: siteId, userId, sessionId: activeSessionId, afterId,
            question: trimmed, answer: content, time: timeStr });
        }
        updateAnswer({ content, isStreaming: false });
        if (isHere()) {
          setIsStreaming(false);
          abortControllerRef.current = null;
        }
        return;
      }

      try {
        await streamChat(
          {
            protocol_version: 2,
            client_request_id: crypto.randomUUID(),
            session_id: activeSessionId || null,
            message: trimmed,
            subject: subject || null,
            teacher_id: teacherId || null,
          },
          {
            onSessionInit: (data) => {
              if (controller.signal.aborted) return;
              if (!activeSessionId) adoptDraftSiteTurns(userId, data.session_id);
              const previous = { question: question.id, answer: answer.id };
              question = { ...question, id: data.user_message_id, session_id: data.session_id };
              answer = {
                ...answer,
                id: data.assistant_message_id,
                session_id: data.session_id,
                step_number_at_turn: null,
                step_progress: null,
              };
              key = data.session_id;
              const next = { question, answer };
              setMessages((prev) => prev.map((m) =>
                m.id === previous.question ? next.question : m.id === previous.answer ? next.answer : m));
              setLiveTurn(data.session_id, next);

              // Someone who moved on is not pulled back; the new conversation only appears in the list.
              if (!isHere()) {
                queryClient.invalidateQueries({ queryKey: socraticKeys.all });
                return;
              }
              setActiveSessionId(data.session_id);
              lastPropSessionIdRef.current = data.session_id;
              hasLoadedDetailRef.current = true;
              onSessionCreated?.(data.session_id);
              setProgressState(toProgressState(data.step_progress));
            },
            onStepUpdate: (data) => {
              if (controller.signal.aborted || !isHere()) return;
              setProgressState(toProgressState(data.step_progress));
            },
            onContextRef: (data) => {
              if (controller.signal.aborted || !answer.isStreaming) return;
              updateAnswer({
                referenced_chunk_ids: data.referenced_chunk_ids,
                referenced_node_ids: data.referenced_node_ids,
              });
              if (!isHere()) return;
              setKnowledgeContext({
                referencedChunkIds: data.referenced_chunk_ids,
                referencedNodeIds: data.referenced_node_ids,
                matchedCanonicalCodes: data.matched_canonical_codes,
              });
            },
            onStatus: (data) => {
              if (controller.signal.aborted || !answer.isStreaming) return;
              updateAnswer({ streamStatus: data.state === 'running' ? data : null });
            },
            onContentReplace: (data) => {
              if (controller.signal.aborted) return;
              updateAnswer({ content: data.full_content });
            },
            onToken: (delta) => {
              if (controller.signal.aborted || !answer.isStreaming) return;
              updateAnswer({ content: answer.content + delta, streamStatus: null });
            },
            onDone: (data) => {
              if (controller.signal.aborted) return;
              updateAnswer({
                id: data.assistant_message_id,
                session_id: data.session_id,
                content: data.full_content,
                step_number_at_turn: data.step_number_at_turn,
                step_progress: data.step_progress ?? null,
                referenced_chunk_ids: data.referenced_chunk_ids,
                referenced_node_ids: data.referenced_node_ids,
                active_strategy: data.active_strategy,
                active_canonical_code: data.active_canonical_code,
                isStreaming: false,
                streamStatus: null,
                isIncomplete: false,
              });
              queryClient.invalidateQueries({ queryKey: socraticKeys.all });
              if (!isHere()) return;
              setProgressState(toProgressState(data.step_progress));
              setIsStreaming(false);
            },
            onError: (err) => {
              if (controller.signal.aborted) return;
              fail();
              if (!isHere()) return;
              setStreamError(err);
              setIsStreaming(false);
            },
          },
          {
            jwtToken,
            provider,
            signal: controller.signal,
          }
        );
      } catch (err: unknown) {
        if (controller.signal.aborted) {
          return;
        }
        fail();
        if (!isHere()) return;
        setStreamError({
          code: 'CLIENT_STREAM_EXCEPTION',
          message: err instanceof Error ? err.message : 'Unknown stream error',
          recoverable: true,
        });
        setIsStreaming(false);
      } finally {
        if (abortControllerRef.current === controller) abortControllerRef.current = null;
      }
    },
    [
      activeSessionId,
      isBusy,
      jwtToken,
      provider,
      subject,
      teacherId,
      onSessionCreated,
      queryClient,
      locale,
      tSite,
      userId,
    ]
  );

  return {
    messages: shownMessages,
    setMessages,
    isStreaming: isBusy,
    activeSessionId,
    progressState,
    knowledgeContext,
    streamError,
    sendMessage,
    stopStreaming,
  };
}
