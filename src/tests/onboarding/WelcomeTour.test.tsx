import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WelcomeTour } from "../../features/onboarding/components/WelcomeTour";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function TestPage() {
  const { pathname, search } = useLocation();
  return (
    <>
      <output aria-label="Current URL">{pathname}{search}</output>
      <WelcomeTour profileId="player-1" />
    </>
  );
}

function renderTour() {
  return render(
    <MemoryRouter initialEntries={["/calendar?source=tour-test"]}>
      <TestPage />
    </MemoryRouter>
  );
}

describe("WelcomeTour", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("navigates through every screen, including the profile blocks and Ideas", () => {
    renderTour();
    const back = screen.getByRole("button", { name: "welcomeTour.back" });
    const next = screen.getByRole("button", { name: "welcomeTour.next" });
    const url = screen.getByLabelText("Current URL");
    expect(back).toBeDisabled();

    fireEvent.click(next);
    expect(url).toHaveTextContent("/events");
    fireEvent.click(back);
    expect(url).toHaveTextContent("/calendar?source=tour-test");

    const steps = [
      ["events", "/events"],
      ["create", "/events/create"],
      ["map", "/map"],
      ["calendar", "/calendar"],
      ["community", "/friends"],
      ["ranking", "/ranking"],
      ["profileCard", "/profile"],
      ["profileStats", "/profile"],
      ["profileActivity", "/profile"],
      ["profileHistory", "/profile"],
      ["profileInvitations", "/profile"],
      ["ideas", "/feature-requests"],
    ];
    for (const [step, pathname] of steps) {
      fireEvent.click(screen.getByRole("button", { name: "welcomeTour.next" }));
      expect(url.textContent).toBe(pathname);
      expect(screen.getByRole("heading", { name: `welcomeTour.steps.${step}.title` })).toBeVisible();
    }

    fireEvent.click(screen.getByRole("button", { name: "welcomeTour.finish" }));
    expect(url.textContent).toBe("/calendar?source=tour-test");
    expect(screen.queryByRole("button", { name: "welcomeTour.skip" })).not.toBeInTheDocument();
  });

  it("remembers a skipped tour for the current player", () => {
    const view = renderTour();
    fireEvent.click(screen.getByRole("button", { name: "welcomeTour.next" }));
    fireEvent.click(screen.getByRole("button", { name: "welcomeTour.skip" }));
    expect(screen.getByLabelText("Current URL")).toHaveTextContent("/calendar?source=tour-test");

    view.unmount();
    renderTour();
    expect(screen.queryByRole("button", { name: "welcomeTour.skip" })).not.toBeInTheDocument();
  });
});
