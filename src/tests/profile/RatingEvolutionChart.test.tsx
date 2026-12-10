import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RatingEvolutionChart } from "../../features/profile/components/RatingEvolutionChart";

vi.mock("react-i18next", async (importOriginal) => ({
    ...await importOriginal(),
    useTranslation: () => ({
        i18n: { language: "en" },
        t: (key: string, values?: { delta?: string }) => values?.delta ?? key,
    }),
}));

it("shows a readable rating summary when there is only one recorded result", () => {
    render(<RatingEvolutionChart points={[{
        id: "history-1",
        eventId: "event-1",
        rating: 2.16,
        ratingDelta: 16,
        date: "2026-05-15T12:00:00Z",
        createdAt: "2026-05-15T12:00:00Z",
        label: "15 May",
    }]} />);

    expect(screen.getByText("2.16")).toBeVisible();
    expect(screen.getByText("+16")).toBeVisible();
    expect(screen.getByText("profile.ratingEvolutionSinglePoint")).toBeVisible();
});

it("shows the empty state when there are no recorded results", () => {
    render(<RatingEvolutionChart points={[]} />);
    expect(screen.getByText("profile.noCompetitiveRatingHistory")).toBeVisible();
    expect(screen.queryByText("profile.latestRecordedRating")).not.toBeInTheDocument();
});
