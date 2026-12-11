import { Ellipsis } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PlayerBlockButton } from "./PlayerBlockButton";
import { reportChatMessage, reportReasons, type ReportReason } from "./moderation.service";

export function ChatMessageActions({ messageId, senderId, onBlocked, onReported }: {
    messageId: string;
    senderId: string;
    onBlocked: (playerId: string) => void;
    onReported?: (messageId: string) => void;
}) {
    const { t } = useTranslation();
    const [reason, setReason] = useState<ReportReason>("harassment");
    const [status, setStatus] = useState<"idle" | "working" | "sent" | "error">("idle");

    async function report() {
        setStatus("working");
        try {
            await reportChatMessage(messageId, reason);
            setStatus("sent");
            onReported?.(messageId);
        } catch {
            setStatus("error");
        }
    }

    return (
        <details className="mt-1">
            <summary aria-label={t("moderation.messageActions")} className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl hover:bg-slate-100">
                <Ellipsis size={20} aria-hidden="true" />
            </summary>
            <div className="space-y-2 border-t border-slate-200 pt-2">
                {status === "sent" ? <p role="status" className="text-sm text-emerald-800">{t("moderation.reportSent")}</p> : (
                    <form onSubmit={(event) => { event.preventDefault(); void report(); }} className="grid gap-2">
                        <label className="grid gap-1 text-sm font-semibold">
                            {t("moderation.reason")}
                            <select className="min-h-11 max-w-full rounded-lg border border-slate-300 px-2"
                                value={reason} onChange={(event) => setReason(event.target.value as ReportReason)}>
                                {reportReasons.map((value) => <option key={value} value={value}>{t(`moderation.reasons.${value}`)}</option>)}
                            </select>
                        </label>
                        <button disabled={status === "working"} className="min-h-11 rounded-lg bg-blue-50 px-2 text-sm font-bold text-blue-900">
                            {t("moderation.report")}
                        </button>
                        {status === "error" && <p role="alert" className="text-sm text-rose-800">{t("moderation.error")}</p>}
                    </form>
                )}
                <PlayerBlockButton playerId={senderId} onBlocked={onBlocked} />
            </div>
        </details>
    );
}
