import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EventReportForm } from "../../features/moderation/EventReportForm";
import { PlayerRestrictionForm } from "../../features/moderation/PlayerRestrictionForm";
import { reportEvent, setPlayerRestriction } from "../../features/moderation/moderation.service";

vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

vi.mock("../../features/moderation/moderation.service", () => ({
    reportReasons: ["harassment", "spam", "other"],
    reportEvent: vi.fn(),
    setPlayerRestriction: vi.fn(),
}));

afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

it("reports an event with the selected reason and notifies the detail page after success", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(reportEvent).mockResolvedValue(undefined);
    const onReported = vi.fn();
    render(<EventReportForm eventId="event-1" onReported={onReported} />);
    fireEvent.click(screen.getByText("moderation.reportEvent"));
    fireEvent.change(screen.getByLabelText("moderation.reason"), { target: { value: "spam" } });
    fireEvent.click(screen.getByRole("button", { name: "moderation.sendReport" }));
    await waitFor(() => expect(onReported).toHaveBeenCalledOnce());
    expect(reportEvent).toHaveBeenCalledWith("event-1", "spam");
});

it("sets an independent temporary event restriction or a permanent chat restriction", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(setPlayerRestriction).mockResolvedValue(undefined);
    const onChange = vi.fn();
    render(<PlayerRestrictionForm playerId="player-2" restrictions={[]} onChange={onChange} />);
    fireEvent.click(screen.getByText("moderation.restrictions"));
    fireEvent.change(screen.getByLabelText("moderation.durationDays"), { target: { value: "14" } });
    fireEvent.click(screen.getByRole("button", { name: "moderation.applyRestriction" }));
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(setPlayerRestriction).toHaveBeenLastCalledWith("player-2", "events", 14, false);

    fireEvent.change(screen.getByLabelText("moderation.scope"), { target: { value: "chat" } });
    fireEvent.click(screen.getByLabelText("moderation.permanent"));
    fireEvent.click(screen.getByRole("button", { name: "moderation.applyRestriction" }));
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
    expect(setPlayerRestriction).toHaveBeenLastCalledWith("player-2", "chat", null, false);
});
