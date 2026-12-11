import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { getChatReports, reviewChatReport, type ChatReport, type ReportDecision } from "../../moderation/moderation.service";

const decisions = ["dismissed", "hidden", "suspended"] as const;

export function AdminModerationPage() {
    const { t, i18n } = useTranslation();
    const [reviewed, setReviewed] = useState(false);
    const [page, setPage] = useState(0);
    const [result, setResult] = useState<Awaited<ReturnType<typeof getChatReports>> | null>(null);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<"setup" | "general" | null>(null);
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let active = true;
        void getChatReports(reviewed, page)
            .then((data) => { if (active) setResult(data); })
            .catch((cause: unknown) => {
                if (!active) return;
                const missingTable = typeof cause === "object" && cause !== null
                    && "code" in cause && (cause.code === "PGRST205" || cause.code === "42P01");
                setError(missingTable ? "setup" : "general");
            });
        return () => { active = false; };
    }, [page, reviewed, refresh]);

    function showPage(nextPage: number, showReviewed = reviewed) {
        setResult(null);
        setError(null);
        setPage(nextPage);
        setReviewed(showReviewed);
        setRefresh((value) => value + 1);
    }

    async function review(report: ChatReport, decision: ReportDecision) {
        if (!window.confirm(t(`moderation.confirmDecision.${decision}`))) return;
        setPending(report.id);
        setError(null);
        try {
            await reviewChatReport(report.id, decision);
            showPage(result?.reports.length === 1 ? Math.max(0, page - 1) : page);
        } catch {
            setError("general");
        } finally {
            setPending(null);
        }
    }

    return (
        <section className="mx-auto max-w-5xl space-y-4">
            <header className="sandset-dark-surface rounded-3xl p-5 text-white sm:p-8">
                <Link to="/admin" className="text-sm font-bold text-blue-200 hover:underline">{t("nav.admin")}</Link>
                <h1 className="mt-2 text-3xl font-black">{t("moderation.adminTitle")}</h1>
                <p className="mt-2 text-blue-100">{t("moderation.adminBody")}</p>
            </header>
            <div className="flex flex-wrap gap-2">
                {[false, true].map((value) => (
                    <button type="button" key={String(value)} aria-pressed={reviewed === value}
                        disabled={pending !== null} onClick={() => showPage(0, value)}
                        className={`min-h-11 rounded-xl px-4 text-sm font-bold ${reviewed === value ? "bg-blue-800 text-white" : "bg-white text-blue-900"}`}>
                        {t(value ? "moderation.reviewed" : "moderation.pending")}
                    </button>
                ))}
            </div>
            {error && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
                {t(error === "setup" ? "moderation.setupRequired" : "moderation.error")} <button type="button" onClick={() => showPage(page)} className="ml-2 min-h-11 font-bold underline">{t("moderation.retry")}</button>
            </div>}
            {!result && !error && <p role="status">{t("common.loading")}</p>}
            {result?.reports.length === 0 && <p className="rounded-xl bg-white p-4">{t("moderation.noReports")}</p>}
            {result?.reports.map((report) => (
                <article key={report.id} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-bold text-blue-950">{t(`moderation.reasons.${report.reason}`)}</h2>
                        <time className="text-sm text-slate-600" dateTime={report.message_sent_at}>
                            {new Date(report.message_sent_at).toLocaleString(i18n.language)}
                        </time>
                    </div>
                    <blockquote className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-900">{report.message_body}</blockquote>
                    <div className="flex flex-wrap gap-4 text-sm font-bold text-blue-800">
                        <Link to={`/events/${report.event_id}`}>{t("moderation.viewEvent")}</Link>
                        <Link to={`/players/${report.sender_id}`}>{t("moderation.viewAuthor")}</Link>
                    </div>
                    {report.decision ? (
                        <p className="text-sm font-semibold text-slate-700">{t(`moderation.decisions.${report.decision}`)}</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {decisions.map((decision) => (
                                <button type="button" key={decision} disabled={pending !== null}
                                    onClick={() => void review(report, decision)}
                                    className={`min-h-11 rounded-xl px-3 text-sm font-bold disabled:opacity-50 ${decision === "suspended" ? "bg-rose-50 text-rose-800" : "bg-blue-50 text-blue-900"}`}>
                                    {t(`moderation.actions.${decision}`)}
                                </button>
                            ))}
                        </div>
                    )}
                </article>
            ))}
            {(page > 0 || result?.hasNext) && (
                <div className="flex gap-2">
                    <button type="button" disabled={page === 0 || pending !== null} onClick={() => showPage(page - 1)}
                        className="min-h-11 rounded-xl bg-white px-4 font-bold disabled:opacity-40">{t("adminUsers.previous")}</button>
                    <button type="button" disabled={!result?.hasNext || pending !== null} onClick={() => showPage(page + 1)}
                        className="min-h-11 rounded-xl bg-white px-4 font-bold disabled:opacity-40">{t("adminUsers.next")}</button>
                </div>
            )}
        </section>
    );
}
