import { router } from "@inertiajs/react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import Profile from "../pages/profile/show";
import Suggestions from "../pages/suggestions/index";
import Watchlist from "../pages/watchlist_items/index";
import WatchlistItemPage from "../pages/watchlist_items/show";
import type { SharedProps } from "../types";
import type { Suggestion, VotingGroup } from "../types/voting";

const page = vi.hoisted(() => ({
  props: { auth: { user: null }, flash: {} } as SharedProps,
}));

vi.mock("@inertiajs/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@inertiajs/react")>()),
  usePage: () => page,
  Head: () => null,
  Link: ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

let getRequest: MockInstance<typeof router.get>;
let patchRequest: MockInstance<typeof router.patch>;

const group = { id: 7, name: "Friday Film Club" };
const votingGroup: VotingGroup = { ...group, is_owner: false };
type GetOptions = NonNullable<Parameters<typeof router.get>[2]>;
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The finish callback does not inspect visit metadata.
const visit = {} as Parameters<NonNullable<GetOptions["onFinish"]>>[0];

beforeEach(() => {
  vi.restoreAllMocks();
  page.props = {
    auth: { user: { id: 2, display_name: "Bob", email: "bob@example.com" } },
    flash: {},
  };
  getRequest = vi.spyOn(router, "get").mockImplementation(() => {});
  patchRequest = vi.spyOn(router, "patch").mockImplementation(() => {});
});

describe("streaming services on the profile", () => {
  it("saves the checked services and can clear them", async () => {
    const user = userEvent.setup();
    render(
      <Profile
        services={[
          { id: 8, name: "Netflix" },
          { id: 15, name: "Hulu" },
        ]}
        selected_service_ids={[8]}
      />,
    );

    expect(screen.getByRole("checkbox", { name: "Netflix" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Hulu" })).not.toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }));
    await user.click(screen.getByRole("checkbox", { name: "Hulu" }));
    await user.click(screen.getByRole("button", { name: "Save services" }));

    expect(patchRequest).toHaveBeenCalledWith(
      "/profile",
      { streaming_services: true, provider_ids: [15] },
      expect.objectContaining({ preserveScroll: true }),
    );
  });
});

describe("where everyone can watch", () => {
  it("shows who can watch each watchlist title and filters the list", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Watchlist
        group={group}
        availability_summary={{ total_count: 2, included_count: 1, services_selected: true }}
        watchlist_items={[
          {
            id: 1,
            title: "Arrival",
            watched: false,
            watchability: { included: true, label: "On everyone's services" },
          },
          {
            id: 2,
            title: "Paper Moons",
            watched: false,
            watchability: { included: false, label: "Sam needs a rental" },
          },
        ]}
      />,
    );

    expect(screen.getByText("On everyone's services")).toBeVisible();
    expect(screen.getByText("Sam needs a rental")).toBeVisible();
    expect(screen.getByRole("button", { name: "All titles", pressed: true })).toBeVisible();
    const filter = screen.getByRole("button", { name: "Everyone can watch" });
    filter.focus();
    await user.keyboard("{Enter}");
    expect(getRequest).toHaveBeenCalledWith(
      "/groups/7/watchlist",
      { where: "everyone" },
      expect.objectContaining({ preserveScroll: true }),
    );

    expect(filter).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "All titles" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Updating titles…");
    await user.click(filter);
    expect(getRequest).toHaveBeenCalledTimes(1);
    act(() => getRequest.mock.calls[0][2]?.onFinish?.(visit));
    expect(filter).toHaveFocus();

    rerender(
      <Watchlist
        group={group}
        filtering
        watchlist_items={[]}
        availability_summary={{ total_count: 2, included_count: 0, services_selected: true }}
      />,
    );
    expect(screen.getByText("No matches with the current services.")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Showing 0 of 2 titles");
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show all titles" }));
    expect(getRequest).toHaveBeenLastCalledWith(
      "/groups/7/watchlist",
      {},
      expect.objectContaining({ preserveScroll: true }),
    );
    act(() => getRequest.mock.calls[1][2]?.onFinish?.(visit));
    rerender(<Watchlist group={group} watchlist_items={[]} />);
    expect(screen.getByRole("button", { name: "All titles" })).toHaveFocus();
  });

  it("shows the same label and filter on ranked picks", async () => {
    const user = userEvent.setup();
    const suggestion: Suggestion = {
      id: 11,
      title: "Arrival",
      score: 2,
      votes_count: 1,
      my_rating: null,
      suggested_by: "Alice",
      can_remove: false,
      watchability: { included: true, label: "On everyone's services" },
    };
    render(<Suggestions group={votingGroup} member_count={2} suggestions={[suggestion]} />);

    expect(screen.getByText("On everyone's services")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Everyone can watch" }));
    expect(getRequest).toHaveBeenCalledWith(
      "/groups/7/picks",
      { where: "everyone" },
      expect.objectContaining({ preserveScroll: true }),
    );
  });

  it("offers services and a clear exit on a directly opened empty filtered list", async () => {
    render(
      <Watchlist
        group={group}
        filtering
        watchlist_items={[]}
        availability_summary={{ total_count: 4, included_count: 0, services_selected: false }}
      />,
    );

    expect(screen.getByRole("button", { name: "Everyone can watch", pressed: true })).toBeVisible();
    expect(screen.getByText(/You haven’t saved any services/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Choose your services" })).toHaveAttribute(
      "href",
      "/profile?return_to=%2Fgroups%2F7%2Fwatchlist%3Fwhere%3Deveryone",
    );
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add a title" }));
    expect(screen.getByLabelText("Title")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });

  it("keeps the filter when opening a title and moving between group tabs", () => {
    const { unmount } = render(
      <Watchlist
        group={group}
        filtering
        watchlist_items={[
          {
            id: 11,
            title: "Arrival",
            watched: false,
            watchability: { included: true, label: "On everyone's services" },
          },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: /Arrival/ })).toHaveAttribute(
      "href",
      "/groups/7/watchlist/11?where=everyone",
    );
    expect(screen.getByRole("link", { name: "Picks" })).toHaveAttribute(
      "href",
      "/groups/7/picks?where=everyone",
    );
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute(
      "href",
      "/groups/7/members?where=everyone",
    );
    unmount();
    render(
      <WatchlistItemPage
        group={group}
        filtering
        item={{ id: 11, title: "Arrival", watched: false, episodic: false }}
      />,
    );
    expect(screen.getByRole("link", { name: "Watchlist" })).toHaveAttribute(
      "href",
      "/groups/7/watchlist?where=everyone",
    );
  });

  it("carries the active filter through pick actions", async () => {
    const putRequest = vi.spyOn(router, "put").mockImplementation(() => {});
    const postRequest = vi.spyOn(router, "post").mockImplementation(() => {});
    const deleteRequest = vi.spyOn(router, "delete").mockImplementation(() => {});
    render(
      <Suggestions
        group={votingGroup}
        member_count={1}
        filtering
        suggestions={[
          {
            id: 11,
            title: "Arrival",
            score: 0,
            votes_count: 0,
            my_rating: null,
            suggested_by: "Bob",
            can_remove: true,
            watchability: { included: true, label: "On everyone's services" },
          },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Love it" }));
    expect(putRequest.mock.calls[0][0]).toBe("/groups/7/picks/11/vote?where=everyone");
    await userEvent.click(screen.getByRole("button", { name: "Add Arrival to watchlist" }));
    expect(postRequest.mock.calls[0][0]).toBe("/groups/7/picks/11/watchlist?where=everyone");
    await userEvent.click(screen.getByRole("button", { name: "Remove Arrival" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, remove" }));
    expect(deleteRequest.mock.calls[0][0]).toBe("/groups/7/picks/11?where=everyone");
  });
});
