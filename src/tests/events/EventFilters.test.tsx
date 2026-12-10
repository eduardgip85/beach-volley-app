import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useEventFilters } from "../../features/events/hooks/useEventFilters";
import { EventFilters } from "../../shared/components/EventFilters";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function TestFilters() {
  const { filters, updateFilter, clearFilters } = useEventFilters([]);
  return (
    <EventFilters
      filters={filters}
      locations={["Bogatell"]}
      showMyEventsFilter
      onFilterChange={updateFilter}
      onClearFilters={clearFilters}
    />
  );
}

it("keeps the search visible and preserves filters when collapsing the panel", () => {
  render(<TestFilters />);
  const search = screen.getByRole("searchbox");
  const toggle = screen.getByRole("button", { name: "filters.heading" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(search).toBeVisible();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  fireEvent.change(screen.getByLabelText("filters.allLocations"), { target: { value: "Bogatell" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "filters.myEvents" }));
  fireEvent.change(search, { target: { value: "Beach" } });
  fireEvent.click(toggle);
  fireEvent.click(toggle);

  expect(screen.getByLabelText("filters.allLocations")).toHaveValue("Bogatell");
  expect(screen.getByRole("checkbox")).toBeChecked();
  expect(search).toHaveValue("Beach");

  const clear = screen.getByRole("button", { name: "common.clear" });
  fireEvent.click(clear);
  expect(screen.getByLabelText("filters.allLocations")).toHaveValue("all");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(search).toHaveValue("");
  expect(clear).toBeDisabled();
});
