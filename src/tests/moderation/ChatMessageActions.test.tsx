import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ChatMessageActions } from "../../features/moderation/ChatMessageActions";
import { blockPlayer, reportChatMessage } from "../../features/moderation/moderation.service";

vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../../features/moderation/moderation.service", () => ({
    reportReasons: ["harassment", "spam", "other"],
    blockPlayer: vi.fn(),
    reportChatMessage: vi.fn(),
}));

afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

function renderMessageActions(onBlocked = vi.fn()) {
    render(<ChatMessageActions messageId="message-1" senderId="player-2" onBlocked={onBlocked} />);
    fireEvent.click(screen.getByLabelText("moderation.messageActions"));
    return onBlocked;
}

it("reports the specific message with the chosen reason", async () => {
    vi.mocked(reportChatMessage).mockResolvedValue(undefined);
    renderMessageActions();
    fireEvent.change(screen.getByLabelText("moderation.reason"), { target: { value: "spam" } });
    fireEvent.click(screen.getByRole("button", { name: "moderation.report" }));
    expect(await screen.findByRole("status")).toHaveTextContent("moderation.reportSent");
    expect(reportChatMessage).toHaveBeenCalledWith("message-1", "spam");
    expect(blockPlayer).not.toHaveBeenCalled();
});

it("hides the author only after the block succeeds", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(blockPlayer).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
    const onBlocked = renderMessageActions();

    fireEvent.click(screen.getByRole("button", { name: "moderation.block" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("moderation.error");
    expect(onBlocked).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "moderation.block" }));
    expect(await screen.findByRole("button", { name: "moderation.blocked" })).toBeDisabled();
    expect(onBlocked).toHaveBeenCalledExactlyOnceWith("player-2");
});
