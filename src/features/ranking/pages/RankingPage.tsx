import { Globe2, HelpCircle, ShieldCheck, Swords, Trophy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { buildSeoTitle } from "../../../shared/seo/seo";
import { usePageSeo } from "../../../shared/seo/usePageSeo";
import { useAuth } from "../../auth/context/AuthContext";
import { RankingLegendModal } from "../components/RankingLegendModal";
import { RankingPlayerCard } from "../components/RankingPlayerCard";
import { RankingTabs } from "../components/RankingTabs";
import { useRanking } from "../hooks/useRanking";

export function RankingPage() {
    const { t } = useTranslation();
    const [showLegend, setShowLegend] = useState(false);
    const { isAuthenticated, profile } = useAuth();
    const { 
        scope,
        setScope,
        scopeLabel,
        players,
        loading,
        error,
        emptyMessage,
        hasCountryScope,
        hasFriendsScope,
    } = useRanking({
        isAuthenticated,
        country: profile?.country ?? null,
    });

    usePageSeo({
        title: buildSeoTitle(t("ranking.title")),
        description: t("ranking.body"),
        canonicalPath: "/ranking",
    });

    return (
        <section className="space-y-6 md:space-y-8">
            <div className="overflow-hidden rounded-[2rem] bg-slate-950 shadow-sm">
                <div className="sandset-dark-surface @container px-4 py-5 sm:px-6 md:px-8 md:py-8">
                    <div className="grid gap-5 @5xl:grid-cols-[minmax(0,1fr)_21rem] @5xl:items-end @5xl:gap-8">
                        <div className="min-w-0 max-w-3xl">
                            <p className="text-xs font-bold uppercase tracking-[0.28em] text-blue-300">
                                {t("ranking.eyebrow")}
                            </p>
                            <div className="mt-3 flex items-start justify-between gap-3">
                                <h1 className="min-w-0 text-2xl font-black leading-tight text-balance text-white @lg:text-3xl @3xl:text-4xl">
                                    {t("ranking.title")}
                                </h1>
                                <button
                                    type="button"
                                    onClick={() => setShowLegend((current) => !current)}
                                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/15"
                                    data-tour-target="ranking"
                                    aria-label={t("ranking.showLegend")}
                                >
                                    <HelpCircle size={18} />
                                </button>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                                {t("ranking.body")}
                            </p>
                        </div>

                        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.75rem),1fr))] gap-1.5 @lg:gap-3">
                            <div className="min-w-0 rounded-2xl bg-white/10 px-1.5 py-3 text-center text-white">
                                <Trophy className="mx-auto text-blue-300" size={18} />
                                <p className="mt-2 break-words text-[11px] font-bold text-slate-200">
                                    {t("ranking.scope")}
                                </p>
                                <p className="mt-1 break-words text-sm font-black">{scopeLabel}</p>
                            </div>

                            <div className="min-w-0 rounded-2xl bg-white/10 px-1.5 py-3 text-center text-white">
                                <Swords className="mx-auto text-blue-300" size={18} />
                                <p className="mt-2 break-words text-[11px] font-bold text-slate-200">
                                    {t("ranking.players")}
                                </p>
                                <p className="mt-1 text-sm font-black">{players.length}</p>
                            </div>

                            <div className="min-w-0 rounded-2xl bg-white/10 px-1.5 py-3 text-center text-white">
                                <ShieldCheck className="mx-auto text-blue-300" size={18} />
                                <p className="mt-2 break-words text-[11px] font-bold text-slate-200">
                                    {t("ranking.rules")}
                                </p>
                                <p className="mt-1 whitespace-nowrap text-xs font-black tabular-nums">0.00–10.00</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <RankingTabs
                activeScope={scope}
                onScopeChange={setScope}
                hasCountryScope={hasCountryScope}
                hasFriendsScope={hasFriendsScope}
            />

            <div className="rounded-[2rem] bg-white p-5 shadow-sm sm:p-6">
                {scope === "friends" && !isAuthenticated ? (
                    <div className="flex justify-start sm:justify-end">
                        <Link
                            to="/login"
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-bold text-white"
                        >
                            {t("ranking.loginForFriends")}
                        </Link>
                    </div>
                ) : null}

                {scope === "country" && !hasCountryScope ? (
                    <div className="inline-flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
                        <Globe2 size={16} />
                        {t("ranking.addCountry")}
                    </div>
                ) : null}

                {loading ? (
                    <div className="mt-6 grid gap-4">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-40 animate-pulse rounded-[1.75rem] bg-slate-100"
                            />
                        ))}
                    </div>
                ) : null}

                {error ? (
                    <p className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
                        {error}
                    </p>
                ) : null}

                {!loading && !error && players.length === 0 ? (
                    <div className="mt-6 rounded-[1.75rem] bg-slate-50 px-5 py-8 text-center sm:px-8">
                        <p className="text-lg font-black text-slate-900">
                            {t("ranking.loadingTitle")}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            {emptyMessage}
                        </p>
                    </div>
                ) : null}

                {!loading && !error && players.length > 0 ? (
                    <div className="mt-6 grid gap-4">
                        {players.map((player) => (
                            <RankingPlayerCard
                                key={player.profileId}
                                player={player}
                                canOpenProfile={isAuthenticated}
                            />
                        ))}
                    </div>
                ) : null}
            </div>

            <RankingLegendModal
                open={showLegend}
                onClose={() => setShowLegend(false)}
            />
        </section>
    );
}
