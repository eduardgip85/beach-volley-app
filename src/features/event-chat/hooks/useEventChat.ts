import { useEffect, useState } from "react";
import { supabase } from "../../../config/supabase";
import {
    getEventChatMessages,
    sendEventChatMessage,
} from "../services/eventChat.service";
import type { EventChatMessage } from "../types/eventChat.types";

interface UseEventChatOptions {
    canAccess: boolean;
    canSend: boolean;
    currentUserId?: string;
}

function mergeEventChatMessages(messages: EventChatMessage[]) {
    const uniqueMessages = new Map<string, EventChatMessage>();

    for (const message of messages) {
        uniqueMessages.set(message.id, message);
    }

    return Array.from(uniqueMessages.values()).sort((left, right) =>
        left.createdAt.localeCompare(right.createdAt)
    );
}

export function useEventChat(
    eventId?: string,
    options: UseEventChatOptions = {
        canAccess: false,
        canSend: false,
    }
) {
    const { canAccess, canSend, currentUserId } = options;

    const [messages, setMessages] = useState<EventChatMessage[]>([]);
    const [loadedEventId, setLoadedEventId] = useState<string>();
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!eventId || !canAccess) return;

        const currentEventId = eventId;
        let isActive = true;
        let latestRequest = 0;

        async function refreshMessages() {
            const request = ++latestRequest;
            try {
                if (isActive) {
                    setError("");
                }

                const data = await getEventChatMessages(currentEventId);

                if (isActive && request === latestRequest) {
                    setMessages(data);
                }
            } catch (err) {
                console.error(err);

                if (isActive && request === latestRequest) {
                    setError("Could not load event chat");
                }
            } finally {
                if (isActive && request === latestRequest) {
                    setLoadedEventId(currentEventId);
                }
            }
        }

        void Promise.resolve().then(() => { if (isActive) void refreshMessages(); });
        function refreshVisibleChat() {
            if (document.visibilityState === "visible") void refreshMessages();
        }
        const timer = window.setInterval(refreshVisibleChat, 20_000);
        document.addEventListener("visibilitychange", refreshVisibleChat);

        const channel = supabase
            .channel(`event-chat:${currentEventId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "event_chat_messages",
                    filter: `event_id=eq.${currentEventId}`,
                },
                () => {
                    void refreshMessages();
                }
            )
            .subscribe();

        return () => {
            isActive = false;
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refreshVisibleChat);
            void supabase.removeChannel(channel);
        };
    }, [canAccess, currentUserId, eventId]);

    async function submitMessage(body: string) {
        if (!eventId || !currentUserId || !canAccess || !canSend) {
            return;
        }

        try {
            setSending(true);
            setError("");
            const message = await sendEventChatMessage(eventId, currentUserId, body);
            setMessages((currentMessages) =>
                mergeEventChatMessages([...currentMessages, message])
            );
        } catch (err) {
            console.error(err);
            setError(
                typeof err === "object" && err !== null && "message" in err && err.message === "sandset_restricted_chat"
                    ? "sandset_restricted_chat"
                    : err instanceof Error && err.message
                    ? err.message
                    : "Could not send the message"
            );
            throw err;
        } finally {
            setSending(false);
        }
    }

    return {
        state: {
            messages: canAccess && loadedEventId === eventId ? messages : [],
            loading: Boolean(canAccess && eventId && loadedEventId !== eventId),
            sending,
            error,
            canAccess,
            canSend,
        },
        actions: {
            sendMessage: submitMessage,
        },
    };
}
