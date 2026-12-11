import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useEventCover } from "../../events/hooks/useEventCover";
import type { Event } from "../../events/types/event.types";
import {
    getEventBadgeClasses,
    getEventFallbackImage,
    getEventModeLabel,
    getEventModeBadgeClasses,
    getEventModeSurfaceClasses,
    getEventTypeLabel,
} from "../../events/utils/event-display.utils";

export function UpcomingEventItem({ event }: { event: Event }) {
    const { t, i18n } = useTranslation();
    const image = useEventCover(event.imageUrl, getEventFallbackImage(event));
    const modeLabel = event.type === "match" ? getEventModeLabel(event.mode) : null;

    return (
        <Link
        to={`/events/${event.id}`}
        className="@container group block min-w-0 rounded-3xl transition-shadow hover:shadow-md"
        >
            <article
                className={`grid min-w-0 gap-3 rounded-3xl p-3 shadow-sm @xs:grid-cols-[5.5rem_minmax(0,1fr)] @sm:grid-cols-[7rem_minmax(0,1fr)] @sm:p-4 ${getEventModeSurfaceClasses(
                    event
                )}`}
            >
                    <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="h-28 min-w-0 w-full rounded-2xl object-cover @xs:h-full @xs:min-h-24"
                    />

                    <div className="min-w-0">
                        <div className="flex flex-wrap gap-2">
                            <span
                            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${getEventBadgeClasses(
                                event
                            )}`}
                            >
                                {getEventTypeLabel(event.type)}
                            </span>

                            {modeLabel && (
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold ${getEventModeBadgeClasses(
                                        event.mode
                                    )}`}
                                >
                                    {modeLabel}
                                </span>
                            )}
                        </div>

                        <h3 className="mt-1 break-words text-base font-bold text-slate-950 @sm:text-lg">
                            {event.title}
                        </h3>

                        <div className="mt-2 grid gap-1.5 text-sm text-slate-600">
                            <span className="flex min-w-0 items-start gap-2">
                                <CalendarDays size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <time dateTime={event.startDate}>
                                    {new Date(event.startDate).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" })}
                                </time>
                            </span>

                            <span className="flex min-w-0 items-start gap-2">
                                <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <span className="min-w-0 break-words">{event.locationName}</span>
                            </span>
                        </div>
                        <span className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-blue-800 group-hover:underline">
                            {t("common.viewDetails")}
                            <ChevronRight size={16} aria-hidden="true" />
                        </span>
                    </div>
            </article>
        </Link>
    );
}
