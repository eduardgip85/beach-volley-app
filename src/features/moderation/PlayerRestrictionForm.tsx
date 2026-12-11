import { useState } from "react";
import { useTranslation } from "react-i18next";
import { setPlayerRestriction, type PlayerRestriction, type RestrictionScope } from "./moderation.service";

export function PlayerRestrictionForm({ playerId, restrictions, onChange }: {
    playerId: string;
    restrictions: PlayerRestriction[];
    onChange: () => void;
}) {
    const { t, i18n } = useTranslation();
    const [scope, setScope] = useState<RestrictionScope>("events");
    const [duration, setDuration] = useState("7");
    const [permanent, setPermanent] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);
    const active = restrictions;
    const current = active.find((restriction) => restriction.scope === scope);

    async function save(lift: boolean) {
        const days = Number(duration);
        if (!lift && !permanent && (!Number.isInteger(days) || days < 1 || days > 3650)) return;
        if (!window.confirm(t(lift ? "moderation.confirmLift" : "moderation.confirmRestriction"))) return;
        setPending(true);
        setError(false);
        try {
            await setPlayerRestriction(playerId, scope, lift || permanent ? null : days, lift);
            onChange();
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <details className="rounded-xl border border-slate-200 p-3">
            <summary className="cursor-pointer font-bold">{t("moderation.restrictions")}</summary>
            <div className="my-3 space-y-1 text-sm text-slate-700">
                {active.length === 0 && <p>{t("moderation.noRestrictions")}</p>}
                {active.map(({ scope: activeScope, expires_at }) => (
                    <p key={activeScope}>
                        {t(`moderation.scopes.${activeScope}`)} · {expires_at
                            ? t("moderation.expires", { date: new Date(expires_at).toLocaleString(i18n.language) })
                            : t("moderation.permanent")}
                    </p>
                ))}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void save(false); }} className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm font-bold">
                    {t("moderation.scope")}
                    <select className="min-h-11 rounded-lg border border-slate-300 px-2" value={scope}
                        onChange={(event) => setScope(event.target.value as RestrictionScope)}>
                        <option value="events">{t("moderation.scopes.events")}</option>
                        <option value="chat">{t("moderation.scopes.chat")}</option>
                    </select>
                </label>
                {!permanent && <label className="grid gap-1 text-sm font-bold">
                    {t("moderation.durationDays")}
                    <input type="number" min={1} max={3650} step={1} required value={duration}
                        onChange={(event) => setDuration(event.target.value)}
                        className="h-11 w-24 rounded-lg border border-slate-300 px-2" />
                </label>}
                <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={permanent} onChange={(event) => setPermanent(event.target.checked)} />
                    {t("moderation.permanent")}
                </label>
                <button disabled={pending} className="min-h-11 rounded-xl bg-rose-50 px-3 text-sm font-bold text-rose-800 disabled:opacity-50">
                    {t("moderation.applyRestriction")}
                </button>
                {current && <button type="button" disabled={pending} onClick={() => void save(true)}
                    className="min-h-11 rounded-xl bg-blue-50 px-3 text-sm font-bold text-blue-900 disabled:opacity-50">
                    {t("moderation.liftRestriction")}
                </button>}
            </form>
            {error && <p role="alert" className="mt-2 text-sm text-rose-800">{t("moderation.error")}</p>}
        </details>
    );
}
