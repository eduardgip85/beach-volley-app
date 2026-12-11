import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { PlayerRestrictionForm } from "../../moderation/PlayerRestrictionForm";
import { getContentReports, reviewContentReport, type ChatReport, type ReportKind } from "../../moderation/moderation.service";

const decisions = ["dismissed", "hidden"] as const;
const reportKinds = ["chat", "events"] as const;

export function AdminModerationPage() {
    const { t, i18n } = useTranslation();
    const [params] = useSearchParams();
    const playerParam = params.get("player") ?? "";
    const playerId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(playerParam) ? playerParam : undefined;
    const [reviewed, setReviewed] = useState(false);
    const [kind, setKind] = useState<ReportKind>("chat");
    const [page, setPage] = useState(0);
    const [result, setResult] = useState<Awaited<ReturnType<typeof getContentReports>> | null>(null);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<"setup" | "general" | null>(null);
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let active = true;
        void getContentReports(kind, reviewed, page, playerId)
            .then((data) => { if (active) setResult(data); })
            .catch((cause: unknown) => {
                if (!active) return;
                const missingTable = typeof cause === "object" && cause !== null
                    && "code" in cause && (cause.code === "PGRST205" || cause.code === "PGRST202" || cause.code === "42P01");
                setError(missingTable ? "setup" : "general");
            });
        return () => { active = false; };
    }, [kind, page, reviewed, refresh, playerId]);

    function showPage(nextPage: number, showReviewed = reviewed) {
        setResult(null);
        setError(null);
        setPage(nextPage);
        setReviewed(showReviewed);
        setRefresh((value) => value + 1);
    }

    async function review(report: ChatReport, decision: typeof decisions[number]) {
        if (!window.confirm(t(`moderation.confirmDecision.${decision}`))) return;
        setPending(report.id);
        setError(null);
        try {
            await reviewContentReport(kind, report.id, decision);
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
            {playerId && result?.players.some((player) => player.player_id === playerId) && (
                <div className="space-y-3 rounded-2xl bg-white p-4">
                    <h2 className="font-black text-blue-950">{result.players.find((player) => player.player_id === playerId)?.full_name}</h2>
                    <PlayerRestrictionForm key={playerId} playerId={playerId}
                        restrictions={result.restrictions.filter((restriction) => restriction.player_id === playerId)}
                        onChange={() => setRefresh((value) => value + 1)} />
                    <Link className="inline-block text-sm font-bold text-blue-800 underline" to="/admin/moderation" onClick={() => showPage(0)}>
                        {t("moderation.allReports")}
                    </Link>
                </div>
            )}
            <div className="flex flex-wrap gap-2">
                {reportKinds.map((value) => (
                    <button type="button" key={value} aria-pressed={kind === value} disabled={pending !== null}
                        onClick={() => { setKind(value); showPage(0); }}
                        className={`min-h-11 rounded-xl px-4 text-sm font-bold ${kind === value ? "bg-blue-800 text-white" : "bg-white text-blue-900"}`}>
                        {t(`moderation.reportKinds.${value}`)}
                    </button>
                ))}
            </div>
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
            {result?.reports.map((report) => {
                const author = result.players.find((player) => player.player_id === report.sender_id);
                const reporter = result.players.find((player) => player.player_id === report.reporter_id);
                return (
                <article key={report.id} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-bold text-blue-950">{t(`moderation.reasons.${report.reason}`)}</h2>
                        <time className="text-sm text-slate-600" dateTime={report.message_sent_at}>
                            {new Date(report.message_sent_at).toLocaleString(i18n.language)}
                        </time>
                    </div>
                    <blockquote className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-900">{report.message_body}</blockquote>
                    {report.decision === null && <p className="text-sm font-bold text-amber-900">{t("moderation.hiddenPending")}</p>}
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="font-bold">{t("moderation.author")}</dt>
                            <dd><Link className="text-blue-800 underline" to={`/players/${report.sender_id}`}>{author?.full_name || report.sender_id}</Link></dd>
                            {author && <dd className="text-slate-600">{t("moderation.reportCount", { total: author.total_reports, confirmed: author.confirmed_reports })}</dd>}
                        </div>
                        <div>
                            <dt className="font-bold">{t("moderation.reporter")}</dt>
                            <dd>{report.reporter_id
                                ? <Link className="text-blue-800 underline" to={`/players/${report.reporter_id}`}>{reporter?.full_name || report.reporter_id}</Link>
                                : t("moderation.unknownPlayer")}</dd>
                        </div>
                    </dl>
                    <div className="flex flex-wrap gap-4 text-sm font-bold text-blue-800">
                        {kind === "chat" && <Link to={`/events/${report.event_id}`}>{t("moderation.viewEvent")}</Link>}
                    </div>
                    {report.decision ? (
                        <p className="text-sm font-semibold text-slate-700">{t(`moderation.decisions.${report.decision}`)}</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {decisions.map((decision) => (
                                <button type="button" key={decision} disabled={pending !== null}
                                    onClick={() => void review(report, decision)}
                                    className="min-h-11 rounded-xl bg-blue-50 px-3 text-sm font-bold text-blue-900 disabled:opacity-50">
                                    {t(`moderation.actions.${decision}`)}
                                </button>
                            ))}
                        </div>
                    )}
                    {!playerId && <PlayerRestrictionForm playerId={report.sender_id}
                        restrictions={result.restrictions.filter((restriction) => restriction.player_id === report.sender_id)}
                        onChange={() => setRefresh((value) => value + 1)} />}
                </article>
                );
            })}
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
