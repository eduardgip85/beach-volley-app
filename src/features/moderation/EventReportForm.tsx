import { Flag } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { reportEvent, reportReasons, type ReportReason } from "./moderation.service";

export function EventReportForm({ eventId, onReported }: { eventId: string; onReported: () => void }) {
    const { t } = useTranslation();
    const [reason, setReason] = useState<ReportReason>("harassment");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);

    async function submit() {
        if (!window.confirm(t("moderation.confirmEventReport"))) return;
        setPending(true);
        setError(false);
        try {
            await reportEvent(eventId, reason);
            onReported();
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <details className="rounded-2xl border border-slate-200 bg-white p-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-bold text-slate-700">
                <Flag size={16} aria-hidden="true" /> {t("moderation.reportEvent")}
            </summary>
            <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="grid gap-2 pt-2">
                <label className="grid gap-1 text-sm font-semibold">
                    {t("moderation.reason")}
                    <select className="min-h-11 min-w-0 rounded-lg border border-slate-300 px-2"
                        value={reason} onChange={(event) => setReason(event.target.value as ReportReason)}>
                        {reportReasons.map((value) => <option key={value} value={value}>{t(`moderation.reasons.${value}`)}</option>)}
                    </select>
                </label>
                <button disabled={pending} className="min-h-11 rounded-xl bg-rose-50 px-3 text-sm font-bold text-rose-800 disabled:opacity-50">
                    {t("moderation.sendReport")}
                </button>
                {error && <p role="alert" className="text-sm text-rose-800">{t("moderation.error")}</p>}
            </form>
        </details>
    );
}
