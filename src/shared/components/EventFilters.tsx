import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  EventFiltersState,
  EventModeFilter,
  EventPriceFilter,
  EventTypeFilter,
} from "../../features/events/hooks/useEventFilters";

interface EventFiltersProps {
  filters: EventFiltersState;
  locations: string[];
  showLocationFilter?: boolean;
  showMyEventsFilter?: boolean;
  onFilterChange: <K extends keyof EventFiltersState>(
    key: K,
    value: EventFiltersState[K]
  ) => void;
  onClearFilters: () => void;
}

export function EventFilters({
  filters,
  locations,
  showLocationFilter = true,
  showMyEventsFilter = false,
  onFilterChange,
  onClearFilters,
}: EventFiltersProps) {
  const { t } = useTranslation();
  const controlsId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const hasFilters =
    filters.search.trim() !== "" ||
    filters.type !== "all" ||
    filters.mode !== "all" ||
    filters.price !== "all" ||
    filters.location !== "all" ||
    filters.date !== "" ||
    filters.myEventsOnly;

  return (
    <div className="@container rounded-3xl bg-white p-3 shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-50 px-3">
          <Search size={18} className="shrink-0 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            aria-label={t("filters.searchEvents")}
            value={filters.search}
            onChange={(event) => onFilterChange("search", event.target.value)}
            placeholder={t("filters.searchEvents")}
            className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent text-base text-slate-900 sm:text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={controlsId}
          className={`inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-sm font-bold @3xl:hidden ${
            hasFilters ? "bg-blue-100 text-blue-900" : "bg-slate-100 text-slate-800"
          }`}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {t("filters.heading")}
          <ChevronDown size={14} aria-hidden="true" className={isOpen ? "rotate-180" : ""} />
        </button>
      </div>
      <div
        id={controlsId}
        className={`mt-3 gap-2.5 @3xl:grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] ${
          isOpen ? "grid" : "hidden"
        }`}
      >
        <FiltersContent
          filters={filters}
          locations={locations}
          showLocationFilter={showLocationFilter}
          showMyEventsFilter={showMyEventsFilter}
          onFilterChange={onFilterChange}
          onClearFilters={onClearFilters}
          hasFilters={hasFilters}
          t={t}
        />
      </div>
    </div>
  );
}

function FiltersContent({
  filters,
  locations,
  showLocationFilter = true,
  showMyEventsFilter = false,
  onFilterChange,
  onClearFilters,
  hasFilters,
  t,
}: EventFiltersProps & { hasFilters: boolean; t: (key: string) => string }) {
  return (
    <>
      <select
        aria-label={t("filters.allTypes")}
        value={filters.type}
        onChange={(event) =>
          onFilterChange("type", event.target.value as EventTypeFilter)
        }
        className="min-h-12 w-full min-w-0 rounded-2xl bg-slate-50 px-3 text-base text-slate-900 sm:text-sm"
      >
        <option value="all">{t("filters.allTypes")}</option>
        <option value="match">{t("eventTypes.match")}</option>
        <option value="open_play">{t("eventTypes.open_play")}</option>
        <option value="tournament">{t("eventTypes.tournament")}</option>
      </select>

      <select
        aria-label={t("filters.allFormats")}
        value={filters.mode}
        onChange={(event) =>
          onFilterChange("mode", event.target.value as EventModeFilter)
        }
        className="min-h-12 w-full min-w-0 rounded-2xl bg-slate-50 px-3 text-base text-slate-900 sm:text-sm"
      >
        <option value="all">{t("filters.allFormats")}</option>
        <option value="casual">{t("eventModes.casual")}</option>
        <option value="competitive">{t("eventModes.competitive")}</option>
      </select>

      <select
        aria-label={t("filters.allPrices")}
        value={filters.price}
        onChange={(event) =>
          onFilterChange("price", event.target.value as EventPriceFilter)
        }
        className="min-h-12 w-full min-w-0 rounded-2xl bg-slate-50 px-3 text-base text-slate-900 sm:text-sm"
      >
        <option value="all">{t("filters.allPrices")}</option>
        <option value="free">{t("filters.freeOnly")}</option>
        <option value="paid">{t("filters.paidOnly")}</option>
        <option value="under_10">{t("filters.underTen")}</option>
        <option value="between_10_25">{t("filters.tenToTwentyFive")}</option>
        <option value="above_25">{t("filters.aboveTwentyFive")}</option>
      </select>

      {showLocationFilter ? (
        <select
          aria-label={t("filters.allLocations")}
          value={filters.location}
          onChange={(event) => onFilterChange("location", event.target.value)}
          className="min-h-12 w-full min-w-0 rounded-2xl bg-slate-50 px-3 text-base text-slate-900 sm:text-sm"
        >
          <option value="all">{t("filters.allLocations")}</option>

          {locations.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>
      ) : null}

      <div className="min-w-0 rounded-2xl bg-slate-50 px-3">
        <input
          type="date"
          aria-label={t("filters.date")}
          value={filters.date}
          onChange={(event) => onFilterChange("date", event.target.value)}
          className="min-h-12 w-full min-w-0 bg-transparent text-base text-slate-900 sm:text-sm"
        />
      </div>

      {showMyEventsFilter ? (
        <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={filters.myEventsOnly}
            onChange={(event) =>
              onFilterChange("myEventsOnly", event.target.checked)
            }
            className="h-4 w-4 shrink-0 accent-blue-700"
          />
          {t("filters.myEvents")}
        </label>
      ) : null}

      <button
        type="button"
        onClick={onClearFilters}
        disabled={!hasFilters}
        className="w-full rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
      >
        {t("common.clear")}
      </button>
    </>
  );
}
