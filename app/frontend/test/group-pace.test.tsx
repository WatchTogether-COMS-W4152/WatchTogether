import { router } from "@inertiajs/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import GroupPaceSection, { GroupPacePanel } from "../components/group-pace";
import { paceLabel, type GroupPaceData } from "../types/episodes";

const page = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

vi.mock("@inertiajs/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@inertiajs/react")>()),
  usePage: () => page,
  Head: () => null,
  Link: ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

const PATH = "/groups/7/watchlist/11/pace";
const names = { 1: "Alice", 2: "Bob", 3: "Carol" };

const active: GroupPaceData = {
  available: true,
  active: true,
  episodes_per_week: 2,
  week: 3,
  goal: { season: 1, episode: 6 },
  members: [
    { id: 1, status: "ahead", difference: 2 },
    { id: 2, status: "on_pace", difference: 0 },
    { id: 3, status: "behind", difference: -1 },
  ],
};

let putRequest: MockInstance<typeof router.put>;
let deleteRequest: MockInstance<typeof router.delete>;

beforeEach(() => {
  putRequest = vi.spyOn(router, "put").mockImplementation(() => {});
  deleteRequest = vi.spyOn(router, "delete").mockImplementation(() => {});
});

describe("paceLabel", () => {
  it("describes how far ahead or behind a member is", () => {
    expect(paceLabel("on_pace", 0)).toBe("On pace");
    expect(paceLabel("ahead", 1)).toBe("Ahead by 1 episode");
    expect(paceLabel("behind", -3)).toBe("Behind by 3 episodes");
  });
});

describe("GroupPacePanel", () => {
  it("shows this week's goal and where each member stands", () => {
    render(<GroupPacePanel path={PATH} pace={active} names={names} currentUserId={2} />);

    expect(screen.getByRole("heading", { name: /Week 3 goal/ })).toHaveTextContent("S1 E6");
    expect(screen.getByText("2 episodes a week")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows).toEqual([
      "AAliceAhead by 2 episodes",
      "BBob (you)On pace",
      "CCarolBehind by 1 episode",
    ]);
  });

  it("sets a pace when none is active", async () => {
    render(<GroupPacePanel path={PATH} pace={{ available: true, active: false }} names={names} />);

    expect(screen.getByRole("heading", { name: "Set a group pace" })).toBeInTheDocument();
    const input = screen.getByLabelText("Episodes a week");
    await userEvent.clear(input);
    await userEvent.type(input, "3");
    await userEvent.click(screen.getByRole("button", { name: "Set pace" }));

    expect(putRequest).toHaveBeenCalledWith(
      PATH,
      { episodes_per_week: "3" },
      expect.objectContaining({ preserveScroll: true }),
    );
  });

  it("changes or stops an active pace", async () => {
    render(<GroupPacePanel path={PATH} pace={active} names={names} />);

    await userEvent.click(screen.getByRole("button", { name: "Change pace" }));
    const input = screen.getByLabelText("Episodes a week");
    expect(input).toHaveValue(2);
    expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, "9");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Episodes a week")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change pace" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Change pace" }));
    expect(screen.getByLabelText("Episodes a week")).toHaveValue(2);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Stop pacing" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, stop" }));
    expect(deleteRequest).toHaveBeenCalledWith(
      PATH,
      expect.objectContaining({ preserveScroll: true }),
    );
  });
});

describe("GroupPaceSection", () => {
  it("renders nothing when the show cannot be paced", () => {
    page.props = { auth: {}, group: { id: 7 }, item: { id: 11 }, group_pace: { available: false } };
    const { container } = render(<GroupPaceSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("names members from the progress list and keeps the availability filter", async () => {
    page.props = {
      auth: { user: { id: 1 } },
      group: { id: 7 },
      item: { id: 11 },
      filtering: true,
      group_pace: active,
      episode_progress: {
        members: [
          { id: 1, display_name: "Alice", position: null, caught_up: false },
          { id: 2, display_name: "Bob", position: null, caught_up: false },
          { id: 3, display_name: "Carol", position: null, caught_up: false },
        ],
      },
    };
    render(<GroupPaceSection />);
    expect(screen.getByText("Carol")).toBeInTheDocument();
    expect(screen.getByText("(you)").parentElement).toHaveTextContent("Alice");

    await userEvent.click(screen.getByRole("button", { name: "Change pace" }));
    await userEvent.click(screen.getByRole("button", { name: "Restart pace" }));
    expect(putRequest).toHaveBeenCalledWith(
      "/groups/7/watchlist/11/pace?where=everyone",
      { episodes_per_week: "2" },
      expect.objectContaining({ preserveScroll: true }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Stop pacing" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, stop" }));
    expect(deleteRequest).toHaveBeenCalledWith(
      "/groups/7/watchlist/11/pace?where=everyone",
      expect.anything(),
    );
  });
});
