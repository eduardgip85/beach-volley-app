import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AnalyticsBarChartCard } from "../../features/stats/components/AnalyticsBarChartCard";
import { AnalyticsPieChartCard } from "../../features/stats/components/AnalyticsPieChartCard";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

it("shows an empty state for an empty trend and a distribution with no observations", () => {
  render(
    <>
      <AnalyticsBarChartCard title="Registrations" data={[]} />
      <AnalyticsPieChartCard title="Events by type" data={[{ name: "Match", value: 0 }]} />
    </>
  );
  expect(screen.getByRole("heading", { name: "Registrations" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Events by type" })).toBeVisible();
  expect(screen.getAllByText("adminStats.topList.noData")).toHaveLength(2);
});
