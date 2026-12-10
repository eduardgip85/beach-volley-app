import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslation } from "react-i18next";
import { AnalyticsPanel } from "./AnalyticsPanel";
import type { AnalyticsTrendPoint, RatingDistributionBucket } from "../types/stats.types";

type ChartData = AnalyticsTrendPoint[] | RatingDistributionBucket[];

interface AnalyticsBarChartCardProps {
  title: string;
  description?: string;
  data: ChartData;
  dataKey?: string;
  color?: string;
}

function formatChartLabel(label: string) {
  if (!label) {
    return "";
  }

  if (label.startsWith("Week of ")) {
    return label.replace("Week of ", "");
  }

  return label;
}

export function AnalyticsBarChartCard({
  title,
  description,
  data,
  dataKey = "count",
  color = "var(--color-blue-600)",
}: AnalyticsBarChartCardProps) {
  const { t } = useTranslation();
  return (
    <AnalyticsPanel title={title} description={description}>
      {data.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{t("adminStats.topList.noData")}</p>
      ) : (
      <div className="h-56 w-full min-w-0 sm:h-64">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ left: -8, right: 8, top: 12, bottom: 0 }}
            barCategoryGap="26%"
          >
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tickFormatter={formatChartLabel}
              tick={{ fontSize: 10, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={16}
              angle={0}
              textAnchor="middle"
              height={32}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 10, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              width={20}
            />
            <Tooltip
              labelFormatter={(value) => formatChartLabel(String(value))}
              cursor={{ fill: "var(--color-blue-50)" }}
              contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }}
            />
            <Bar
              dataKey={dataKey}
              fill={color}
              radius={[10, 10, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      )}
    </AnalyticsPanel>
  );
}
