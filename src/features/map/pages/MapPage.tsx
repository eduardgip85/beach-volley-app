import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CountrySetupNotice } from "../../../shared/components/CountrySetupNotice";
import { EventFilters } from "../../../shared/components/EventFilters";
import { buildSeoTitle } from "../../../shared/seo/seo";
import { usePageSeo } from "../../../shared/seo/usePageSeo";
import { useAuth } from "../../auth/context/AuthContext";
import { getCountryCenter } from "../../events/services/eventCountry.service";
import { getAccessibleEventsForUser } from "../../events/services/events.service";
import type { Event } from "../../events/types/event.types";
import { useEventFilters } from "../../events/hooks/useEventFilters";
import { isFinishedEvent, isPastEvent } from "../../events/utils/event-display.utils";
import { IdeasInlineCta } from "../../feature-requests/components/IdeasInlineCta";
import { EventsMap } from "../components/EventsMap";
import { createDemoMapEvents, demoMapCenter } from "../demoMapEvents";

export function MapPage() {
  const { t, i18n } = useTranslation();
  const isSpanish = i18n.language.startsWith("es");
  const [events, setEvents] = useState<Event[]>([]);
  const [myEventIds, setMyEventIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [defaultCenter, setDefaultCenter] = useState<[number, number]>([20, 0]);
  const [defaultZoom, setDefaultZoom] = useState(2);
  const { profile } = useAuth();
  const [showExamples, setShowExamples] = useState(import.meta.env.DEV);
  const examples = useMemo(
    () => showExamples ? createDemoMapEvents(isSpanish) : [],
    [showExamples, isSpanish]
  );

  usePageSeo({
    title: buildSeoTitle(t("nav.map")),
    description: t("mapPage.seoDescription"),
    canonicalPath: "/map",
  });

  const visibleEvents = useMemo(
    () =>
      [...events, ...examples].filter((event) => !isFinishedEvent(event) && !isPastEvent(event)),
    [events, examples]
  );

  const {
    filteredEvents,
    filters,
    locations,
    updateFilter,
    clearFilters,
  } = useEventFilters(visibleEvents, {
    isMyEvent: (event) => myEventIds.includes(event.id),
  });

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      try {
        setLoading(true);
        setError("");

        const result = await getAccessibleEventsForUser(profile?.id);
        if (!active) return;
        setEvents(result.events);
        setMyEventIds(result.myEventIds);
      } catch (err) {
        if (!active) return;
        console.error(err);
        setError(t("mapPage.loadError"));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvents();
    return () => { active = false; };
  }, [profile?.id, t]);

  useEffect(() => {
    let isCancelled = false;

    async function loadCountryCenter() {
      if (!profile?.country?.trim()) {
        setDefaultCenter([20, 0]);
        setDefaultZoom(2);
        return;
      }

      try {
        const center = await getCountryCenter(profile.country);

        if (!isCancelled && center) {
          setDefaultCenter(center);
          setDefaultZoom(6);
        }
      } catch (centerError) {
        console.error("Could not load country center for map", centerError);
      }
    }

    void loadCountryCenter();

    return () => {
      isCancelled = true;
    };
  }, [profile?.country]);

  const isPageLoading = loading;

  return (
    <section>

      <EventFilters
        filters={filters}
        locations={locations}
        showMyEventsFilter={Boolean(profile)}
        onFilterChange={updateFilter}
        onClearFilters={clearFilters}
      />

      <CountrySetupNotice visible={Boolean(profile && !profile.country?.trim())} />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-slate-500">
          {isPageLoading ? t("mapPage.loading") : ""}
        </p>
        {import.meta.env.DEV && (
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={showExamples}
              onChange={(event) => setShowExamples(event.target.checked)}
              className="accent-blue-700"
            />
            {isSpanish ? "Mostrar eventos de ejemplo" : "Show demo events"}
          </label>
        )}
      </div>

      {error && (
        <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 h-[72vh] min-h-[480px] overflow-hidden rounded-[2rem] bg-white p-2 shadow-sm md:h-[calc(100dvh-220px)] md:min-h-[650px]">
        <EventsMap
          events={filteredEvents}
          defaultCenter={showExamples ? demoMapCenter : defaultCenter}
          defaultZoom={showExamples ? 13 : defaultZoom}
        />
      </div>

      <div className="mt-6">
        <IdeasInlineCta context="map" tone="sand" />
      </div>
    </section>
  );
}
