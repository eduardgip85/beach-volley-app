import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, ImagePlus, MapPin, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/context/AuthContext";
import { EventForm } from "../components/EventForm";
import { useEventForm } from "../hooks/useEventForm";
import { createEvent } from "../services/events.service";
import { isEventCoverFileValid, uploadEventCover } from "../services/eventCover.service";
import type { CreateEventPayload, EventType } from "../types/event.types";

function getInitialEventType(value: string | null): EventType | undefined {
  return value === "match" || value === "open_play" || value === "tournament"
    ? value
    : undefined;
}

export function CreateEventPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const [cover, setCover] = useState<{ file: File; url: string } | null>(null);
  const [coverError, setCoverError] = useState(false);
  const [durationHours, setDurationHours] = useState("2");

  useEffect(() => () => { if (cover) URL.revokeObjectURL(cover.url); }, [cover]);
  const hasCompetitiveRanking = Boolean(profile?.ratingPlacementCompletedAt);
  const initialType = getInitialEventType(searchParams.get("type"));

  async function handleCreateEvent(payload: CreateEventPayload) {
    if (!profile) {
      throw new Error(t("createEventPage.authRequired"));
    }

    if (
      payload.type === "match" &&
      payload.mode === "competitive" &&
      !profile.ratingPlacementCompletedAt
    ) {
      throw new Error(t("createEventPage.competitiveRatingRequired"));
    }

    let eventPayload = payload;
    if (cover) {
      const duration = Number(durationHours);
      if (!Number.isInteger(duration) || duration < 1 || duration > 168) {
        throw new Error(t("eventCover.invalidDuration"));
      }
      let imageUrl: string;
      try {
        imageUrl = await uploadEventCover(cover.file, profile.id);
      } catch {
        throw new Error(t("eventCover.uploadError"));
      }
      eventPayload = {
        ...payload,
        imageUrl,
        endDate: new Date(Date.parse(payload.startDate) + duration * 3_600_000).toISOString(),
      };
    }

    const createdEvent = await createEvent(eventPayload, profile.id);
    navigate(`/events/${createdEvent.id}`);
  }

  const form = useEventForm({
    initialType,
    onSubmit: handleCreateEvent,
  });
  const { title, date, time, locationName, type, imageUrl } = form.values;
  const scheduledStart = date && time ? new Date(`${date}T${time}`) : null;
  const previewDate = scheduledStart && Number.isFinite(scheduledStart.getTime())
    ? scheduledStart.toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" })
    : t("eventDetail.datePending");

  return (
    <section className="@container mx-auto max-w-6xl">
      <header className="sandset-dark-surface mb-5 rounded-3xl px-5 py-5 text-white sm:px-8 sm:py-7">
        <Link to="/events" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-blue-200 hover:text-white">
          <ArrowLeft size={17} aria-hidden="true" /> {t("nav.events")}
        </Link>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
          {t("createEventPage.title")}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
          {t("createEventPage.body")}
        </p>
      </header>

      <div className="grid min-w-0 items-start gap-5 @5xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
          {form.values.type === "match" &&
          form.values.mode === "competitive" &&
          !hasCompetitiveRanking ? (
            <div className="mb-6 overflow-hidden rounded-[1.75rem] bg-[linear-gradient(135deg,#fef3c7_0%,#fee2e2_100%)] p-5 shadow-sm ring-1 ring-amber-200">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-700">
                {t("createEventPage.rankingGateEyebrow")}
              </p>
              <h2 className="mt-2 text-xl font-black text-slate-950">
                {t("createEventPage.rankingGateTitle")}
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {t("createEventPage.rankingGateBody")}
              </p>
              <Link
                to="/onboarding/competitive-rating?mode=rating&redirect=%2Fevents%2Fcreate"
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white transition hover:bg-slate-800"
              >
                {t("createEventPage.rankingGateCta")}
              </Link>
            </div>
          ) : null}

          <EventForm
            {...form.values}
            {...form.setters}
            imageUrl={cover ? null : form.values.imageUrl}
            setImageUrl={(value) => {
              setCover(null);
              setCoverError(false);
              form.setters.setImageUrl(value);
            }}
            customCover={
              <div className="mt-4 min-w-0 space-y-3 rounded-2xl border border-dashed border-blue-200 bg-white/85 p-4">
                <label className="grid min-w-0 gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2 text-blue-950">
                    <ImagePlus size={19} className="shrink-0 text-blue-700" aria-hidden="true" />
                    {t("eventCover.upload")}
                  </span>
                  <span className="text-sm font-normal leading-5 text-slate-600">{t("eventCover.hint")}</span>
                  <input aria-describedby={coverError ? "event-cover-error" : undefined}
                    type="file" accept="image/jpeg,image/png,image/webp" disabled={form.state.submitting}
                    className="w-full min-w-0 text-sm text-slate-600 file:mr-2 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-blue-100 file:px-3 file:font-bold file:text-blue-950"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (!file) return;
                      const valid = isEventCoverFileValid(file);
                      setCoverError(!valid);
                      if (valid) setCover({ file, url: URL.createObjectURL(file) });
                    }} />
                </label>
                {coverError && <p id="event-cover-error" role="alert" className="text-sm text-rose-800">{t("eventCover.invalidFile")}</p>}
                {cover && (
                  <>
                    <img src={cover.url} alt={t("eventCover.preview")} className="aspect-video w-full rounded-xl object-cover" />
                    <p className="break-all text-xs font-medium text-slate-600">{cover.file.name}</p>
                    <label className="grid gap-1 text-sm font-bold">
                      {t("eventCover.duration")}
                      <input type="number" min={1} max={168} step={1} required value={durationHours}
                        onChange={(event) => setDurationHours(event.target.value)} className="min-h-11 w-24 rounded-lg border border-slate-300 px-2" />
                    </label>
                    <button type="button" disabled={form.state.submitting} onClick={() => setCover(null)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-bold text-blue-800">
                      <X size={15} aria-hidden="true" /> {t("eventCover.remove")}
                    </button>
                  </>
                )}
              </div>
            }
            error={form.state.error}
            submitting={form.state.submitting}
            searchingLocation={form.state.searchingLocation}
            onDismissError={() => form.actions.setError("")}
            onSubmit={form.actions.handleSubmit}
            onSearchLocation={form.actions.handleSearchLocation}
            onMapLocationChange={form.actions.handleMapLocationChange}
            onCancel={() => navigate("/events")}
            submitLabel={t("createEventPage.submit")}
            submittingLabel={t("createEventPage.submitting")}
          />
        </div>

        <aside className="sticky top-6 hidden overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm @5xl:block">
          <h2 className="px-4 py-3 text-sm font-bold text-blue-950">{t("createEventPage.previewTitle")}</h2>
          {(cover || imageUrl) && <img src={cover?.url ?? imageUrl ?? ""} alt="" className="aspect-video w-full object-cover" />}
          <div className="space-y-3 p-4">
            <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">{t(`eventTypes.${type}`)}</span>
            <p className="break-words text-xl font-black text-slate-950">{title.trim() || t("eventForm.titlePlaceholder")}</p>
            <p className="flex items-start gap-2 text-sm text-slate-600">
              <CalendarDays size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-blue-700" /> {previewDate}
            </p>
            <p className="flex items-start gap-2 text-sm text-slate-600">
              <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-blue-700" />
              <span className="min-w-0 break-words">{locationName || t("eventDetail.locationPending")}</span>
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
