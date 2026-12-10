import { useEffect, useState } from "react";
import i18n from "../../../i18n";
import { getAccessibleEventsForUser } from "../services/events.service";
import type { Event } from "../types/event.types";
import { isFinishedEvent, isPastEvent } from "../utils/event-display.utils";

export function useEventsPage(userId?: string) {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        async function loadEvents() {
        try {
            setLoading(true);
            setError("");
            setEvents([]);
            
            const { events: data } = await getAccessibleEventsForUser(userId);

            const upcoming = data.filter(
            (event) =>
                !isPastEvent(event) && !isFinishedEvent(event)
            );

            if (active) setEvents(upcoming);
        } catch (err) {
            if (!active) return;
            console.error(err);
            setError(i18n.t("eventsPage.loadError"));
        } finally {
            if (active) setLoading(false);
        }
        }

        loadEvents();
        return () => { active = false; };
    }, [userId]);

    return {
        events,
        loading,
        error,
    };
}
