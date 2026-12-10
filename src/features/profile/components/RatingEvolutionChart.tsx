import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
    MAX_COMPETITIVE_RATING,
    MIN_COMPETITIVE_RATING,
    formatCompetitiveRating,
} from "../../ratings/utils/rating-display.utils";
import type { CompetitiveChartPoint } from "../types/profileCompetitiveInsights.types";

interface RatingEvolutionChartProps {
    points: CompetitiveChartPoint[];
    loading?: boolean;
}

export function RatingEvolutionChart({ points, loading = false }: RatingEvolutionChartProps) {
    const { t, i18n } = useTranslation();
    const gradientId = useId();
    const latest = points.at(-1);
    const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
    const tickFormat = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" });

    function renderChange(point: CompetitiveChartPoint) {
        const { ratingDelta } = point;
        const delta = new Intl.NumberFormat(i18n.language, {
            signDisplay: "exceptZero",
            maximumFractionDigits: 2,
        }).format(ratingDelta);
        const color = ratingDelta === 0
            ? "bg-slate-100 text-slate-700"
            : ratingDelta > 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800";
        return (
            <span className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-bold ${color}`}>
                {t("profile.afterMatch", { delta })}
            </span>
        );
    }

    if (loading) {
        return <p role="status" className="rounded-2xl bg-white p-4 text-sm text-slate-600">{t("profile.ratingEvolutionLoading")}</p>;
    }

    if (!latest) {
        return (
            <div className="rounded-2xl bg-white p-4">
                <p className="font-bold text-slate-900">{t("profile.noCompetitiveRatingHistory")}</p>
                <p className="mt-1 text-sm text-slate-600">{t("profile.noCompetitiveRatingHistoryBody")}</p>
            </div>
        );
    }

    const ratings = points.map((point) => point.rating);
    const min = Math.min(...ratings);
    const max = Math.max(...ratings);
    const padding = Math.max(0.15, (max - min) * 0.18);
    const domain: [number, number] = [
        Math.max(MIN_COMPETITIVE_RATING, min - padding),
        Math.min(MAX_COMPETITIVE_RATING, max + padding),
    ];

    return (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-blue-100 bg-white">
            <div className="flex flex-wrap items-end justify-between gap-3 p-4 sm:px-5">
                <div>
                    <p className="text-xs font-semibold text-slate-600">{t("profile.latestRecordedRating")}</p>
                    <p className="mt-1 text-3xl font-black tabular-nums text-blue-950">{formatCompetitiveRating(latest.rating)}</p>
                </div>
                <div className="space-y-1">
                    {renderChange(latest)}
                    <p className="text-xs text-slate-600">
                        <time dateTime={latest.date}>{dateFormat.format(new Date(latest.date))}</time>
                    </p>
                </div>
            </div>
            {points.length === 1 ? (
                <p className="border-t border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                    {t("profile.ratingEvolutionSinglePoint")}
                </p>
            ) : (
                <div className="h-44 min-w-0 border-t border-blue-50 px-2 pt-2 sm:h-56">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 1 }}>
                            <defs>
                                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--color-blue-400)" stopOpacity={0.28} />
                                    <stop offset="100%" stopColor="var(--color-blue-400)" stopOpacity={0.03} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke="var(--color-blue-100)" vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(value) => tickFormat.format(new Date(value))}
                                tick={{ fill: "#475569", fontSize: 10 }}
                                axisLine={false}
                                tickLine={false}
                                interval="preserveStartEnd"
                                minTickGap={22}
                            />
                            <YAxis
                                tick={{ fill: "#475569", fontSize: 10 }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(value: number) => value.toFixed(2)}
                                width={38}
                                tickCount={4}
                                domain={domain}
                            />
                            <Tooltip
                                cursor={{ stroke: "var(--color-blue-300)", strokeDasharray: "4 4" }}
                                content={({ active, payload }) => {
                                    const point = payload?.[0]?.payload as CompetitiveChartPoint | undefined;
                                    if (!active || !point) return null;
                                    return (
                                        <div className="rounded-xl border border-blue-100 bg-white p-3 shadow-lg">
                                            <p className="text-xs text-slate-600">{dateFormat.format(new Date(point.date))}</p>
                                            <p className="my-1 text-base font-black text-blue-950">
                                                {t("profile.ratingTooltip", { rating: formatCompetitiveRating(point.rating) })}
                                            </p>
                                            {renderChange(point)}
                                        </div>
                                    );
                                }}
                            />
                            <Area
                                type="linear"
                                dataKey="rating"
                                stroke="var(--color-blue-600)"
                                strokeWidth={2.5}
                                fill={`url(#${gradientId})`}
                                dot={points.length <= 8 ? { r: 3, fill: "var(--color-blue-600)", strokeWidth: 0 } : false}
                                activeDot={{ r: 5, fill: "var(--color-blue-600)", stroke: "#fff", strokeWidth: 2 }}
                                isAnimationActive={false}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}
