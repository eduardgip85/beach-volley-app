import { useEffect, useState } from "react";
import { supabase } from "../../../config/supabase";
import {
    deleteAllNotifications,
    deleteNotification,
    getNotificationPreferences,
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    NOTIFICATIONS_UPDATED_EVENT,
    saveNotificationPreferences,
} from "../services/notifications.service";
import type {
    AppNotification,
    NotificationPreferences,
} from "../types/notification.types";
import {
    notifyPushDeviceUpdated,
    registerForPushNotifications,
    unregisterFromPushNotifications,
} from "../services/pushDevices.service";

export function useNotifications(userId?: string) {
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
    const [loading, setLoading] = useState(true);
    const [savingPreferences, setSavingPreferences] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [clearing, setClearing] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!userId) return;
        const currentUserId = userId;
        let active = true;

        async function refresh() {
            try {
                const [page, nextPreferences] = await Promise.all([
                    getNotifications(currentUserId),
                    getNotificationPreferences(currentUserId),
                ]);
                if (!active) return;
                setNotifications(page.items);
                setHasMore(page.hasMore);
                setPreferences(nextPreferences);
                setError("");
            } catch (loadError) {
                console.error(loadError);
                if (active) setError("load");
            } finally {
                if (active) setLoading(false);
            }
        }

        void refresh();
        window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, refresh);

        const channel = supabase
            .channel(`notifications-page:${currentUserId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "notifications",
                    filter: `recipient_id=eq.${currentUserId}`,
                },
                refresh
            )
            .subscribe();

        return () => {
            active = false;
            window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, refresh);
            void supabase.removeChannel(channel);
        };
    }, [userId]);

    async function markRead(notificationId: string) {
        setNotifications((items) =>
            items.map((item) =>
                item.id === notificationId
                    ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
                    : item
            )
        );
        await markNotificationRead(notificationId);
    }

    async function markAllRead() {
        if (!userId) return;
        setNotifications((items) =>
            items.map((item) => ({
                ...item,
                readAt: item.readAt ?? new Date().toISOString(),
            }))
        );
        await markAllNotificationsRead(userId);
    }

    async function loadMore() {
        if (!userId || loadingMore || !hasMore) return;
        setLoadingMore(true);
        try {
            const page = await getNotifications(userId, notifications.length);
            setNotifications((items) => [
                ...items,
                ...page.items.filter(
                    (notification) => !items.some((item) => item.id === notification.id)
                ),
            ]);
            setHasMore(page.hasMore);
            setError("");
        } catch (loadError) {
            console.error(loadError);
            setError("load");
        } finally {
            setLoadingMore(false);
        }
    }

    async function remove(notificationId: string) {
        setDeletingId(notificationId);
        try {
            await deleteNotification(notificationId);
            setNotifications((items) => items.filter((item) => item.id !== notificationId));
            setError("");
        } catch (deleteError) {
            console.error(deleteError);
            setError("delete");
        } finally {
            setDeletingId(null);
        }
    }

    async function clearAll() {
        if (!userId) return;
        setClearing(true);
        try {
            await deleteAllNotifications(userId);
            setNotifications([]);
            setHasMore(false);
            setError("");
        } catch (deleteError) {
            console.error(deleteError);
            setError("delete");
        } finally {
            setClearing(false);
        }
    }

    async function savePreferences(nextPreferences: NotificationPreferences) {
        if (!userId) return;
        setSavingPreferences(true);
        try {
            if (nextPreferences.pushEnabled) {
                const granted = await registerForPushNotifications();
                nextPreferences = { ...nextPreferences, pushEnabled: granted };
            } else {
                await unregisterFromPushNotifications();
            }
            await saveNotificationPreferences(userId, nextPreferences);
            setPreferences(nextPreferences);
            notifyPushDeviceUpdated();
            setError("");
        } catch (saveError) {
            console.error(saveError);
            setError("save");
        } finally {
            setSavingPreferences(false);
        }
    }

    return {
        notifications,
        preferences,
        loading,
        loadingMore,
        deletingId,
        clearing,
        hasMore,
        savingPreferences,
        error,
        actions: { markRead, markAllRead, loadMore, remove, clearAll, savePreferences },
    };
}
