import { getMessages } from "@/api";
import { AppDispatch, RootState } from "@/store";
import {
  addMessage as addMessaeToState,
  IMessage,
  setMessages,
} from "@/store/reducers/chat";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";

interface UseChatPaginationResult {
  messages: IMessage[];
  isLoading: boolean;
  hasMore: boolean;
  loadOlderMessages: () => Promise<void>;
  addMessage: (msg: IMessage) => void;
}

export const useChatPagination = (
  chatId?: string,
  limit: number = 10
): UseChatPaginationResult => {
  // const [messages, setMessages] = useState<IMessage[]>([]);
  const dispatch = useDispatch<AppDispatch>();
  const messageState = useSelector((state: RootState) => state.chatReducer);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [oldestCursor, setOldestCursor] = useState<string | null>(null);
  const activeChatIdRef = useRef<string | undefined>(chatId);
  const messagesRef = useRef<IMessage[] | null>(messageState.messages);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    activeChatIdRef.current = chatId;
  }, [chatId]);

  useEffect(() => {
    messagesRef.current = messageState.messages;
  }, [messageState.messages]);

  // Fetch initial messages
  useEffect(() => {
    const requestSeq = ++requestSeqRef.current;

    if (!chatId) {
      dispatch(setMessages([]));
      setOldestCursor(null);
      setHasMore(false);
      setIsLoading(false);
      return;
    }

    (async () => {
      setIsLoading(true);
      try {
        const { messages, nextCursor, hasMore } = await getMessages(
          chatId,
          limit
        );
        if (
          requestSeq !== requestSeqRef.current ||
          activeChatIdRef.current !== chatId
        ) {
          return;
        }
        dispatch(setMessages(messages));
        setOldestCursor(nextCursor);
        setHasMore(hasMore);
      } catch (err) {
        console.error("useChatPagination initial load error:", err);
      } finally {
        if (requestSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    })();
  }, [chatId, limit, dispatch]);

  const addMessage = (msg: IMessage) => {
    dispatch(addMessaeToState(msg));
  };

  // Fetch older messages (when scrolled to top)
  const loadOlderMessages = useCallback(async () => {
    if (!chatId || !hasMore || isLoading) return;

    const targetChatId = chatId;
    const requestSeq = ++requestSeqRef.current;
    setIsLoading(true);
    try {
      const {
        messages: olderMessages,
        nextCursor,
        hasMore: more,
      } = await getMessages(targetChatId, limit, oldestCursor || undefined);

      if (
        requestSeq !== requestSeqRef.current ||
        activeChatIdRef.current !== targetChatId
      ) {
        return;
      }

      if (olderMessages.length > 0) {
        const currentMessages = messagesRef.current || [];
        const existingIds = new Set(currentMessages.map((m) => m._id));
        const dedupedOlder = olderMessages.filter(
          (m: IMessage) => !existingIds.has(m._id)
        );
        dispatch(setMessages([...dedupedOlder, ...currentMessages]));
        setOldestCursor(nextCursor);
        setHasMore(more);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error("useChatPagination loadOlderMessages error:", err);
    } finally {
      if (requestSeq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [chatId, limit, oldestCursor, hasMore, isLoading, dispatch]);

  return {
    messages: messageState.messages!,
    isLoading,
    hasMore,
    loadOlderMessages,
    addMessage,
  };
};
