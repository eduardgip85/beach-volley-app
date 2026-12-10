import { afterEach, expect, it, vi } from "vitest";
import { isFinishedEvent, isPastEvent } from "../../features/events/utils/event-display.utils";
import { createDemoMapEvents, isDemoMapEvent } from "../../features/map/demoMapEvents";

afterEach(() => vi.useRealTimers());

it("offers two distinctly marked demo events that remain visible after today", () => {
  vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
  const events = createDemoMapEvents(true);

  expect(events.map((event) => event.type)).toEqual(["match", "open_play"]);
  expect(new Set(events.map((event) => event.id)).size).toBe(2);
  for (const event of events) {
    expect(event.title).toMatch(/^\[Ejemplo\]/);
    expect(isDemoMapEvent(event)).toBe(true);
    expect(isPastEvent(event)).toBe(false);
    expect(isFinishedEvent(event)).toBe(false);
  }
});
