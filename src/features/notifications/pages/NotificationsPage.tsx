import {
    Bell,
    CalendarDays,
    CheckCheck,
    ChevronRight,
    Lightbulb,
    Medal,
    Settings2,
    Trash2,
    Trophy,
    Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/context/AuthContext";
import { isNativePlatform } from "../../../shared/mobile/capacitor";
import { useNotifications } from "../hooks/useNotifications";
import type {
    NotificationCategory,
    NotificationPreferences,
} from "../types/notification.types";

const categoryIcons = {
    friends: Users,
    events: CalendarDays,
    results: Medal,
    tournaments: Trophy,
    product: Lightbulb,
};

const categoryClasses = {
    friends: "bg-blue-100 text-blue-700",
    events: "bg-cyan-100 text-cyan-700",
    results: "bg-amber-100 text-amber-800",
    tournaments: "bg-emerald-100 text-emerald-700",
    product: "bg-rose-100 text-rose-700",
};

function formatNotificationDate(value: string, language: string) {
    const date = new Date(value);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    return new Intl.DateTimeFormat(language, {
        ...(isToday ? {} : { day: "numeric", month: "short" }),
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

export function NotificationsPage() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { profile } = useAuth();
    const {
        notifications,
        preferences,
        loading,
        loadingMore,
        deletingId,
        clearing,
        hasMore,
        savingPreferences,
        error,
        actions,
    } = useNotifications(profile?.id);
    const [filter, setFilter] = useState<"all" | "unread">("all");
    const [showPreferences, setShowPreferences] = useState(false);

    const visibleNotifications =
        filter === "unread"
            ? notifications.filter((notification) => !notification.readAt)
            : notifications;
    const unreadCount = notifications.filter((notification) => !notification.readAt).length;

    async function openNotification(notificationId: string, deepLink: string | null) {
        await actions.markRead(notificationId);
        if (deepLink) navigate(deepLink);
    }

    function removeNotification(notificationId: string) {
        if (window.confirm(t("notifications.deleteConfirm"))) {
            void actions.remove(notificationId);
        }
    }

    function clearNotifications() {
        if (window.confirm(t("notifications.clearAllConfirm"))) {
            void actions.clearAll();
        }
    }

    const errorKey =
        error === "save"
            ? "notifications.saveError"
            : error === "delete"
              ? "notifications.deleteError"
              : "notifications.loadError";

    return (
        <section className="space-y-3 sm:space-y-5">
            <div className="overflow-hidden rounded-[1.6rem] bg-slate-950 p-4 text-white shadow-xl sm:rounded-[2rem] sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 sm:gap-5">
                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-yellow-300 text-slate-950 sm:h-14 sm:w-14 sm:rounded-[1.4rem]">
                            <Bell size={24} />
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-[0.22em] text-blue-300">
                                {t("notifications.eyebrow")}
                            </p>
                            <h1 className="mt-1 flex items-center gap-2 text-2xl font-black sm:mt-2 sm:text-4xl">
                                <span>{t("notifications.title")}</span>
                                {unreadCount > 0 ? (
                                    <span className="rounded-full bg-blue-500 px-2 py-1 text-[0.65rem] font-black leading-none text-white sm:text-xs">
                                        {unreadCount}
                                    </span>
                                ) : null}
                            </h1>
                            <p className="mt-2 hidden max-w-2xl text-sm leading-6 text-slate-300 sm:block">
                                {t("notifications.body")}
                            </p>
                        </div>
                    </div>

                    <div className="flex w-full gap-2 sm:w-auto">
                        <button
                            type="button"
                            onClick={() => setShowPreferences((current) => !current)}
                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white/10 px-2 text-[0.68rem] font-bold transition hover:bg-white/15 sm:h-11 sm:flex-none sm:gap-2 sm:rounded-2xl sm:px-4 sm:text-sm"
                        >
                            <Settings2 size={17} />
                            <span>{t("notifications.preferences")}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => void actions.markAllRead()}
                            disabled={unreadCount === 0}
                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-2 text-[0.68rem] font-bold text-slate-950 transition disabled:opacity-40 sm:h-11 sm:flex-none sm:gap-2 sm:rounded-2xl sm:px-4 sm:text-sm"
                        >
                            <CheckCheck size={17} />
                            <span>{t("notifications.markAllRead")}</span>
                        </button>
                    </div>
                </div>
            </div>

            {showPreferences && preferences ? (
                <NotificationPreferencesPanel
                    preferences={preferences}
                    saving={savingPreferences}
                    onSave={actions.savePreferences}
                />
            ) : null}

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                    {(["all", "unread"] as const).map((option) => (
                        <button
                            key={option}
                            type="button"
                            onClick={() => setFilter(option)}
                            className={`flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition sm:flex-none ${
                                filter === option
                                    ? "bg-slate-950 text-white"
                                    : "text-slate-500 hover:bg-slate-100"
                            }`}
                        >
                            {t(`notifications.filters.${option}`)}
                            {option === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={clearNotifications}
                    disabled={notifications.length === 0 || clearing}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-35 sm:px-4 sm:text-sm"
                >
                    <Trash2 size={16} />
                    <span className="hidden sm:inline">
                        {clearing ? t("notifications.clearing") : t("notifications.clearAll")}
                    </span>
                </button>
            </div>

            {error ? (
                <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {t(errorKey)}
                </p>
            ) : null}

            {loading ? (
                <p className="rounded-[1.75rem] bg-white p-6 text-sm text-slate-500 shadow-sm">
                    {t("notifications.loading")}
                </p>
            ) : visibleNotifications.length === 0 ? (
                <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
                    <Bell className="mx-auto text-slate-300" size={36} />
                    <h2 className="mt-4 text-lg font-black text-slate-950">
                        {t(filter === "unread" ? "notifications.emptyUnreadTitle" : "notifications.emptyTitle")}
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                        {t(filter === "unread" ? "notifications.emptyUnreadBody" : "notifications.emptyBody")}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white shadow-sm sm:rounded-[2rem]">
                    {visibleNotifications.map((notification) => {
                        const Icon = categoryIcons[notification.category];
                        const translationData = notification.data.status
                            ? {
                                  ...notification.data,
                                  status: t(`notifications.statuses.${notification.data.status}`),
                              }
                            : notification.data;
                        return (
                            <div
                                key={notification.id}
                                className={`group relative flex w-full items-start gap-3 border-b border-slate-100 p-3.5 text-left transition last:border-b-0 hover:bg-slate-50 sm:gap-4 sm:p-5 ${
                                    notification.readAt
                                        ? "bg-white"
                                        : "bg-blue-50/60"
                                }`}
                            >
                                {!notification.readAt ? (
                                    <span className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-blue-600" />
                                ) : null}
                                <button
                                    type="button"
                                    onClick={() =>
                                        void openNotification(notification.id, notification.deepLink)
                                    }
                                    className="flex min-w-0 flex-1 items-start gap-3 text-left sm:gap-4"
                                >
                                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl ${categoryClasses[notification.category]}`}>
                                        <Icon size={19} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-start justify-between gap-2">
                                            <span className="min-w-0 truncate text-sm font-black text-slate-950 sm:text-base">
                                                {t(notification.titleKey, translationData)}
                                            </span>
                                            <span className="shrink-0 pt-0.5 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-slate-400 sm:text-xs">
                                                {formatNotificationDate(notification.createdAt, i18n.language)}
                                            </span>
                                        </span>
                                        <span className="mt-1 block text-sm leading-5 text-slate-600 sm:leading-6">
                                            {t(notification.bodyKey, translationData)}
                                        </span>
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    aria-label={t("notifications.deleteOne")}
                                    title={t("notifications.deleteOne")}
                                    disabled={deletingId === notification.id}
                                    onClick={() => removeNotification(notification.id)}
                                    className="mt-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 sm:mt-4"
                                >
                                    <Trash2 size={16} />
                                </button>
                                <ChevronRight className="mt-5 hidden shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 lg:block" size={18} />
                            </div>
                        );
                    })}
                </div>
            )}

            {!loading && hasMore ? (
                <button
                    type="button"
                    onClick={() => void actions.loadMore()}
                    disabled={loadingMore}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-black text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700 disabled:opacity-50"
                >
                    {loadingMore ? t("notifications.loadingMore") : t("notifications.loadMore")}
                </button>
            ) : null}
        </section>
    );
}

function NotificationPreferencesPanel({
    preferences,
    saving,
    onSave,
}: {
    preferences: NotificationPreferences;
    saving: boolean;
    onSave: (preferences: NotificationPreferences) => Promise<void>;
}) {
    const { t } = useTranslation();
    const nativePushAvailable = isNativePlatform();
    const [draft, setDraft] = useState(preferences);
    const categories: Array<{ key: NotificationCategory; field: keyof NotificationPreferences }> = [
        { key: "friends", field: "friendsEnabled" },
        { key: "events", field: "eventsEnabled" },
        { key: "results", field: "resultsEnabled" },
        { key: "tournaments", field: "tournamentsEnabled" },
        { key: "product", field: "productEnabled" },
    ];

    return (
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-xl font-black text-slate-950">
                        {t("notifications.preferencesTitle")}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {t("notifications.preferencesBody")}
                    </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-amber-800">
                    {t("notifications.pushSoon")}
                </span>
            </div>

            {nativePushAvailable ? (
              <label className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-slate-950 px-4 py-4 text-white">
                <span>
                    <span className="block text-sm font-black">
                        {t("notifications.pushToggle")}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-300">
                        {t("notifications.pushToggleBody")}
                    </span>
                </span>
                <input
                    type="checkbox"
                    checked={draft.pushEnabled}
                    onChange={(event) =>
                        setDraft((current) => ({
                            ...current,
                            pushEnabled: event.target.checked,
                        }))
                    }
                    className="h-5 w-5 shrink-0 accent-yellow-300"
                />
              </label>
            ) : null}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {categories.map(({ key, field }) => (
                    <label key={key} className="flex items-center justify-between gap-4 rounded-2xl bg-slate-100 px-4 py-3">
                        <span className="text-sm font-bold text-slate-800">
                            {t(`notifications.categories.${key}`)}
                        </span>
                        <input
                            type="checkbox"
                            checked={Boolean(draft[field])}
                            onChange={(event) =>
                                setDraft((current) => ({
                                    ...current,
                                    [field]: event.target.checked,
                                }))
                            }
                            className="h-5 w-5 accent-blue-600"
                        />
                    </label>
                ))}
            </div>

            <button
                type="button"
                disabled={saving}
                onClick={() => void onSave(draft)}
                className="mt-5 w-full rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-bold text-white disabled:opacity-50 sm:w-auto"
            >
                {saving ? t("notifications.saving") : t("notifications.savePreferences")}
            </button>
        </div>
    );
}
