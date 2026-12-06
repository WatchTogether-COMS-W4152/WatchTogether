import { router } from "@inertiajs/react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import EpisodeProgressSection, { EpisodeProgressPanel } from "../components/episode-progress";
import Watchlist from "../pages/watchlist_items/index";
import type { EpisodeProgressData } from "../types/episodes";

const page = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

vi.mock("@inertiajs/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@inertiajs/react")>()),
  usePage: () => page,
  Head: () => null,
  Link: ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

type PutOptions = NonNullable<Parameters<typeof router.put>[2]>;
type Visit = Parameters<NonNullable<PutOptions["onFinish"]>>[0];
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Form callbacks do not inspect visit metadata; the request transport is stubbed.
const visit = {} as Visit;
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- onSuccess receives the next page, which this panel ignores.
const nextPage = {} as Parameters<NonNullable<PutOptions["onSuccess"]>>[0];
let putRequest: MockInstance<typeof router.put>;
let deleteRequest: MockInstance<typeof router.delete>;

const PATH = "/groups/7/watchlist/11/progress";

const progress: EpisodeProgressData = {
  members: [
    { id: 1, display_name: "Alice", position: { season: 2, episode: 4 }, caught_up: true },
    { id: 2, display_name: "Bob", position: { season: 2, episode: 1 }, caught_up: false },
    { id: 3, display_name: "Carol", position: null, caught_up: false },
  ],
  my_position: { season: 2, episode: 1 },
  my_next_episode: { season: 2, episode: 2 },
  next_episode: { season: 1, episode: 1 },
  finished: false,
  everyone_caught_up: false,
  season_lengths: null,
};

function renderPanel(data: EpisodeProgressData = progress) {
  return render(<EpisodeProgressPanel path={PATH} progress={data} currentUserId={2} />);
}

function renderSection(filtering: boolean) {
  page.props = {
    auth: { user: { id: 2, display_name: "Bob", email: "bob@example.com" } },
    flash: {},
    group: { id: 7 },
    item: { id: 11 },
    episode_progress: progress,
    filtering,
  };
  return render(<EpisodeProgressSection />);
}

function memberRow(name: string) {
  const element = screen.getByText(name, { exact: true }).closest("li");
  if (!element) throw new Error(`No progress row for ${name}`);
  return within(element);
}

beforeEach(() => {
  vi.restoreAllMocks();
  putRequest = vi.spyOn(router, "put").mockImplementation(() => {});
  deleteRequest = vi.spyOn(router, "delete").mockImplementation(() => {});
});

describe("seeing where everyone is", () => {
  it("lists each member's position, who is caught up, and the next episode", () => {
    renderPanel();
    expect(
      screen.getByRole("heading", {
        name: "Next episode for everyone: Season 1, Episode 1",
      }),
    ).toBeVisible();
    const rows = within(screen.getByRole("list", { name: "Where everyone is" })).getAllByRole(
      "listitem",
    );
    expect(rows.map((row) => row.textContent)).toEqual([
      "AAliceCaught upS2 E4Season 2, Episode 4",
      "BBob (you)S2 E1Season 2, Episode 1",
      "CCarolNot started",
    ]);
    expect(memberRow("Alice").getByText("Caught up")).toBeVisible();
    expect(memberRow("Carol").queryByText("Caught up")).not.toBeInTheDocument();
    expect(memberRow("Carol").getByText("Not started")).toHaveClass("chip-quiet");
  });

  it("draws every episode of the season when TMDB gives its length", () => {
    renderPanel({ ...progress, next_episode: { season: 2, episode: 2 }, season_lengths: [8, 9] });
    expect(
      within(screen.getByRole("list", { name: "Season 2" })).getAllByRole("listitem"),
    ).toHaveLength(9);
  });

  it("draws the season strip from the group's progress", () => {
    renderPanel({
      members: [
        { id: 1, display_name: "Alice", position: { season: 1, episode: 5 }, caught_up: true },
        { id: 2, display_name: "Bob", position: { season: 1, episode: 2 }, caught_up: false },
      ],
      my_position: { season: 1, episode: 2 },
      my_next_episode: { season: 1, episode: 3 },
      next_episode: { season: 1, episode: 3 },
      finished: false,
      everyone_caught_up: false,
      season_lengths: null,
    });
    const cells = within(screen.getByRole("list", { name: "Season 1" })).getAllByRole("listitem");
    expect(cells.map((cell) => cell.className.replace("cell ", ""))).toEqual([
      "cell-watched",
      "cell-watched",
      "cell-next",
      "cell-ahead",
      "cell-ahead",
      "cell-ahead",
    ]);
    expect(cells[2]).toHaveAccessibleName("E3, next episode for everyone");
  });

  it("explains when nobody has started", () => {
    renderPanel({
      members: [{ id: 2, display_name: "Bob", position: null, caught_up: false }],
      my_position: null,
      my_next_episode: { season: 1, episode: 1 },
      next_episode: { season: 1, episode: 1 },
      finished: false,
      everyone_caught_up: false,
      season_lengths: null,
    });
    expect(
      screen.getByRole("heading", {
        name: "Start with Season 1, Episode 1",
      }),
    ).toBeVisible();
    expect(screen.getAllByRole("listitem", { name: /E1/ })).toHaveLength(1);
  });

  it("says when everyone is caught up", () => {
    renderPanel({
      members: [
        { id: 1, display_name: "Alice", position: { season: 1, episode: 5 }, caught_up: true },
        { id: 2, display_name: "Bob", position: { season: 1, episode: 5 }, caught_up: true },
      ],
      my_position: { season: 1, episode: 5 },
      my_next_episode: { season: 1, episode: 6 },
      next_episode: { season: 1, episode: 6 },
      finished: false,
      everyone_caught_up: true,
      season_lengths: null,
    });
    expect(
      screen.getByRole("heading", {
        name: "Next episode for everyone: Season 1, Episode 6",
      }),
    ).toBeVisible();
  });

  it("rolls over to the next season and stops after the last episode", () => {
    const { unmount } = renderPanel({ ...progress, my_next_episode: { season: 3, episode: 1 } });
    expect(screen.getByRole("button", { name: "Watched next episode (S3 E1)" })).toBeVisible();
    unmount();
    renderPanel({
      members: [
        { id: 2, display_name: "Bob", position: { season: 4, episode: 9 }, caught_up: true },
      ],
      my_position: { season: 4, episode: 9 },
      my_next_episode: null,
      next_episode: null,
      finished: true,
      everyone_caught_up: true,
      season_lengths: null,
    });
    expect(screen.getByRole("heading", { name: "Everyone has finished the show" })).toBeVisible();
    expect(screen.queryByRole("list", { name: /Season/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Watched next episode/ })).not.toBeInTheDocument();
  });
});

describe("recording my progress", () => {
  it("opens the picker at saved progress", async () => {
    const user = userEvent.setup();
    renderPanel();
    const toggle = screen.getByRole("button", { name: "Choose episode" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("Season")).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Season")).toHaveValue("2");
    expect(screen.getByLabelText("Episode")).toHaveValue("1");
    expect(screen.getByText("Mark watched through S2 E1")).toBeVisible();
  });

  it.each([false, true])(
    "saves the season and episode I enter (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      renderSection(filtering);
      await user.click(screen.getByRole("button", { name: "Choose episode" }));
      await user.clear(screen.getByLabelText("Episode"));
      await user.type(screen.getByLabelText("Episode"), "6");
      await user.click(screen.getByRole("button", { name: "Save progress" }));

      const [url, data, options] = putRequest.mock.calls[0];
      expect(url).toBe(`${PATH}${filtering ? "?where=everyone" : ""}`);
      expect(data).toEqual({ season: "2", episode: "6" });
      expect(options?.preserveScroll).toBe(true);
      act(() => options?.onStart?.(visit));
      expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Watched next episode/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Choose episode" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(screen.getByLabelText("Episode")).toBeDisabled();
    },
  );

  it("shows server validation next to the field", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.click(screen.getByRole("button", { name: "Save progress" }));
    const options = putRequest.mock.calls[0][2];
    act(() => {
      options?.onError?.({
        season: ["This show's episode list has changed. Choose another season."],
      });
      options?.onFinish?.(visit);
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This show's episode list has changed. Choose another season.",
    );
    expect(screen.getByLabelText("Season")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Season")).toHaveValue("2");
  });

  it("previews a catalog episode without saving and starts a new season at episode one", async () => {
    const user = userEvent.setup();
    renderPanel({ ...progress, season_lengths: [8, 9] });
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    expect(screen.getByRole("combobox", { name: "Season" })).toHaveValue("2");
    expect(screen.getByRole("radio", { name: "Episode 1" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Episode 6" }));
    expect(screen.getByText("Mark watched through S2 E6")).toBeVisible();
    expect(putRequest).not.toHaveBeenCalled();
    await user.selectOptions(screen.getByRole("combobox", { name: "Season" }), "1");
    expect(screen.getByRole("radio", { name: "Episode 1" })).toBeChecked();
    expect(screen.queryByRole("radio", { name: "Episode 9" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Episode 8" }));
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(putRequest.mock.calls[0][1]).toEqual({ season: "1", episode: "8" });
    const options = putRequest.mock.calls[0][2];
    act(() => options?.onStart?.(visit));
    expect(screen.getByRole("combobox", { name: "Season" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Episode 8" })).toBeDisabled();
    act(() => {
      options?.onSuccess?.(nextPage);
      options?.onFinish?.(visit);
    });
    expect(screen.queryByRole("form", { name: "Set watched progress" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose episode" })).toHaveFocus();
  });

  it("cancels an unsaved selection and restores saved progress when reopened", async () => {
    const user = userEvent.setup();
    renderPanel({ ...progress, season_lengths: [8, 9] });
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Season" }), "1");
    await user.click(screen.getByRole("radio", { name: "Episode 8" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(putRequest).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Choose episode" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    expect(screen.getByRole("combobox", { name: "Season" })).toHaveValue("2");
    expect(screen.getByRole("radio", { name: "Episode 1" })).toBeChecked();
  });

  it("explains that moving progress backward hides later discussions", async () => {
    const user = userEvent.setup();
    renderPanel({ ...progress, season_lengths: [8, 9] });
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Season" }), "1");
    await user.click(screen.getByRole("radio", { name: "Episode 8" }));

    expect(screen.getByText("Mark watched through S1 E8")).toBeVisible();
    expect(
      screen.getByText(
        "Comments on later episodes will be hidden again. Your own comments stay visible.",
      ),
    ).toBeVisible();
    expect(putRequest).not.toHaveBeenCalled();
    await user.selectOptions(screen.getByRole("combobox", { name: "Season" }), "2");
    await user.click(screen.getByRole("radio", { name: "Episode 3" }));
    expect(
      screen.getByText("Marks this and earlier episodes as watched, unlocking their discussions."),
    ).toBeVisible();
    expect(
      screen.queryByText(/Comments on later episodes will be hidden again/),
    ).not.toBeInTheDocument();
  });

  it("uses the latest saved progress when reopening after a server update", async () => {
    const user = userEvent.setup();
    const { rerender } = renderPanel({ ...progress, season_lengths: [8, 9] });
    rerender(
      <EpisodeProgressPanel
        path={PATH}
        progress={{ ...progress, my_position: { season: 1, episode: 5 }, season_lengths: [8, 9] }}
        currentUserId={2}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    expect(screen.getByRole("combobox", { name: "Season" })).toHaveValue("1");
    expect(screen.getByRole("radio", { name: "Episode 5" })).toBeChecked();
  });

  it.each([
    ["Season", "0"],
    ["Episode", "1.5"],
    ["Episode", "10000"],
  ])("blocks invalid fallback %s %s before saving", async (label, value) => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.clear(screen.getByLabelText(label));
    await user.type(screen.getByLabelText(label), value);
    expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save progress" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Save progress" }));
    expect(putRequest).not.toHaveBeenCalled();
  });

  it("shows form errors and allows cancelling them", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.click(screen.getByRole("button", { name: "Save progress" }));
    act(() => putRequest.mock.calls[0][2]?.onError?.({ base: ["Unable to save progress."] }));
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to save progress.");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose episode" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it.each([false, true])(
    "advances one episode with a single click (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      const { rerender } = renderSection(filtering);
      const advance = screen.getByRole("button", { name: "Watched next episode (S2 E2)" });
      expect(advance).toHaveClass("btn-primary");
      await user.click(advance);

      const [url, data] = putRequest.mock.calls[0];
      expect(url).toBe(`${PATH}${filtering ? "?where=everyone" : ""}`);
      expect(data).toEqual({ next: "1" });
      act(() => {
        putRequest.mock.calls[0][2]?.onSuccess?.(nextPage);
      });
      page.props.episode_progress = { ...progress, my_position: { season: 2, episode: 2 } };
      rerender(<EpisodeProgressSection />);
      await user.click(screen.getByRole("button", { name: "Choose episode" }));
      expect(screen.getByLabelText("Season")).toHaveValue("2");
      expect(screen.getByLabelText("Episode")).toHaveValue("2");
    },
  );

  it("keeps saved progress selected when advancing fails", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("button", { name: "Watched next episode (S2 E2)" }));
    act(() => putRequest.mock.calls[0][2]?.onError?.({ episode: ["Try again."] }));
    expect(screen.getByLabelText("Episode")).toHaveValue("1");
    expect(screen.getByRole("alert")).toHaveTextContent("Try again.");
  });

  it("starts at the first episode when I have not started", async () => {
    const user = userEvent.setup();
    renderPanel({ ...progress, my_position: null, my_next_episode: { season: 1, episode: 1 } });
    await user.click(screen.getByRole("button", { name: "Watched next episode (S1 E1)" }));
    expect(putRequest.mock.calls[0][1]).toEqual({ next: "1" });
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    expect(screen.getByLabelText("Episode")).toHaveValue("1");
    expect(screen.queryByRole("button", { name: "Clear my progress" })).not.toBeInTheDocument();
  });

  it.each([false, true])("clears my progress (filtering: %s)", async (filtering) => {
    const user = userEvent.setup();
    renderSection(filtering);
    await user.click(screen.getByRole("button", { name: "Choose episode" }));
    await user.click(screen.getByRole("button", { name: "Clear my progress" }));
    expect(deleteRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, clear" }));
    const [url, options] = deleteRequest.mock.calls[0];
    expect(url).toBe(`${PATH}${filtering ? "?where=everyone" : ""}`);
    act(() => options?.onStart?.(visit));
    expect(screen.getByRole("button", { name: /Watched next episode/ })).toBeDisabled();
    expect(screen.getByLabelText("Episode")).toHaveValue("1");
    act(() => {
      options?.onSuccess?.(nextPage);
      options?.onFinish?.(visit);
    });
    expect(screen.queryByLabelText("Episode")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose episode" })).toHaveFocus();
  });
});

describe("the watchlist item page section", () => {
  it("reads progress from the page and renders nothing without it", () => {
    page.props = {
      auth: { user: { id: 2, display_name: "Bob", email: "bob@example.com" } },
      flash: {},
      group: { id: 7, name: "Friday" },
      item: { id: 11 },
      episode_progress: progress,
    };
    const { unmount } = render(<EpisodeProgressSection />);
    expect(screen.getByText("Bob", { exact: true }).parentElement).toHaveTextContent("(you)");
    unmount();

    page.props = { auth: { user: null }, flash: {}, group: { id: 7 }, item: { id: 11 } };
    const { container } = render(<EpisodeProgressSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("hints at the group's next episode on the watchlist", () => {
    page.props = { auth: { user: null }, flash: {} };
    render(
      <Watchlist
        group={{ id: 7, name: "Friday" }}
        watchlist_items={[
          { id: 11, title: "Severance", watched: false, next_episode: { season: 1, episode: 3 } },
          { id: 12, title: "Dark", watched: false, next_episode: null },
        ]}
      />,
    );
    const marker = screen.getByText("S1 E3").closest<HTMLElement>(".ep");
    expect(marker).toHaveClass("ep-next");
    expect(screen.getByRole("link", { name: /Severance/ })).toContainElement(marker);
    expect(screen.getAllByText(/S\d+ E\d+/)).toHaveLength(1);
  });
});
