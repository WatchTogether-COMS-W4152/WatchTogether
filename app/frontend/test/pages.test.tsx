import { router } from "@inertiajs/react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import SignIn from "../pages/auth/sign-in";
import SignUp from "../pages/auth/sign-up";
import ErrorPage from "../pages/errors/show";
import Groups from "../pages/groups/index";
import JoinGroup from "../pages/groups/join";
import Group from "../pages/groups/members";
import NewGroup from "../pages/groups/new";
import Profile from "../pages/profile/show";
import type { GroupDetails, SharedProps } from "../types";

const page = vi.hoisted(() => ({
  props: { auth: { user: null }, flash: {} } as SharedProps,
}));

// Keep Inertia's real useForm: only the page context, head renderer, links,
// and request transport are replaced. Typing and form state run normally.
vi.mock("@inertiajs/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@inertiajs/react")>()),
  usePage: () => page,
  Head: () => null,
  Link: ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

type PostOptions = NonNullable<Parameters<typeof router.post>[2]>;
type Visit = Parameters<NonNullable<PostOptions["onFinish"]>>[0];
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Inertia's form callbacks do not inspect visit metadata; the request transport is stubbed.
const visit = {} as Visit;
let postRequest: MockInstance<typeof router.post>;
let patchRequest: MockInstance<typeof router.patch>;
let deleteRequest: MockInstance<typeof router.delete>;
const owner = { id: 1, display_name: "Alice", email: "alice@example.com" };
const group: GroupDetails = {
  id: 7,
  name: "Friday Film Club",
  is_owner: true,
  members: [
    { id: 1, display_name: "Alice", role: "owner" },
    { id: 2, display_name: "Bob", role: "member" },
  ],
  invitation_code: "ABCDEF1234567890",
};

function lastPost() {
  const call = postRequest.mock.calls.at(-1);
  if (!call) throw new Error("Expected an Inertia POST");
  return call;
}

beforeEach(() => {
  vi.restoreAllMocks();
  page.props = { auth: { user: owner }, flash: {} };
  postRequest = vi.spyOn(router, "post").mockImplementation(() => {});
  patchRequest = vi.spyOn(router, "patch").mockImplementation(() => {});
  deleteRequest = vi.spyOn(router, "delete").mockImplementation(() => {});
  Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
});

describe("accounts", () => {
  it("submits a new profile and disables the button while registration is pending", async () => {
    page.props.auth.user = null;
    const user = userEvent.setup();
    render(<SignUp />);
    await user.type(screen.getByLabelText("Display name"), "Alice");
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password", { exact: true }), "WatchTogether123!");
    await user.type(screen.getByLabelText("Confirm password"), "WatchTogether123!");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    const [url, data, options] = lastPost();
    expect(url).toBe("/sign-up");
    expect(data).toEqual({
      display_name: "Alice",
      email: "alice@example.com",
      password: "WatchTogether123!",
      password_confirmation: "WatchTogether123!",
    });
    act(() => {
      options?.onStart?.(visit);
    });
    expect(screen.getByRole("button", { name: "Creating account…" })).toBeDisabled();
  });

  it("shows server validation beside the field, preserves email, and clears passwords", async () => {
    page.props.auth.user = null;
    const user = userEvent.setup();
    render(<SignUp />);
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password", { exact: true }), "WatchTogether123!");
    await user.type(screen.getByLabelText("Confirm password"), "WatchTogether123!");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    const options = lastPost()[2];
    act(() => {
      options?.onError?.({ email: ["has already been taken"] });
      options?.onFinish?.(visit);
    });
    expect(screen.getByLabelText("Email")).toHaveValue("alice@example.com");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("has already been taken");
    expect(screen.getByLabelText("Password", { exact: true })).toHaveValue("");
    expect(screen.getByLabelText("Confirm password")).toHaveValue("");
  });

  it("submits sign-in credentials and shows invalid-credentials feedback", async () => {
    page.props.auth.user = null;
    const user = userEvent.setup();
    render(<SignIn />);
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    const [url, data, options] = lastPost();
    expect(url).toBe("/sign-in");
    expect(data).toEqual({ email: "alice@example.com", password: "wrong-password" });
    act(() => {
      options?.onError?.({ email: ["Email or password is incorrect."] });
      options?.onFinish?.(visit);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("explains an expired session on the signed-out page", () => {
    page.props = {
      auth: { user: null },
      flash: { alert: "Your session expired. Sign in again." },
    };
    render(<SignIn />);
    expect(screen.getByRole("alert")).toHaveTextContent("Your session expired");
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("updates the display name without sending the email", async () => {
    const user = userEvent.setup();
    render(<Profile />);
    await user.clear(screen.getByLabelText("Display name"));
    await user.type(screen.getByLabelText("Display name"), "Alice Movie Fan");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(patchRequest).toHaveBeenCalledWith(
      "/profile",
      { display_name: "Alice Movie Fan" },
      expect.any(Object),
    );
    expect(screen.getByText("alice@example.com")).toBeVisible();
  });

  it("credits TMDB on the profile page", () => {
    render(<Profile />);
    expect(screen.getByText(/not endorsed or certified by TMDB/)).toBeVisible();
    expect(screen.getByRole("img", { name: "TMDB" })).toBeVisible();
  });

  it("signs out through the server and prevents repeated logout clicks", async () => {
    const user = userEvent.setup();
    render(<Groups groups={[]} />);
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    const [url, options] = deleteRequest.mock.calls[0];
    expect(url).toBe("/session");
    act(() => {
      options?.onStart?.(visit);
    });
    expect(screen.getByRole("button", { name: "Signing out…" })).toBeDisabled();
  });
});

describe("group flows", () => {
  it("offers clear create/join actions when the user has no groups", () => {
    render(<Groups groups={[]} />);
    expect(screen.getByText("No groups yet")).toBeVisible();
    expect(screen.getByRole("link", { name: "Create a group" })).toHaveAttribute(
      "href",
      "/groups/new",
    );
    expect(screen.getByRole("link", { name: "Join a group" })).toHaveAttribute(
      "href",
      "/groups/join",
    );
  });

  it("links to the member's groups and labels ownership", () => {
    render(
      <Groups
        groups={[
          {
            id: 7,
            name: "Friday Film Club",
            is_owner: true,
            member_count: 5,
            member_names: ["Alice", "Bob", "Carol"],
            show_in_progress: { title: "Severance", next_episode: { season: 1, episode: 3 } },
          },
          {
            id: 8,
            name: "Ghibli Sundays",
            is_owner: false,
            member_count: 1,
            member_names: ["Alice"],
            show_in_progress: null,
          },
        ]}
      />,
    );
    const card = screen.getByRole("link", { name: /Friday Film Club/ });
    expect(card).toHaveAttribute("href", "/groups/7/watchlist");
    expect(screen.getByText("5 members · Owner")).toBeVisible();
    expect(within(card).getByText("+2")).toBeInTheDocument();
    expect(within(card).getByText("Severance")).toBeVisible();
    expect(within(card).getByText("S1 E3").closest(".ep")).toHaveClass("ep-next");
    expect(screen.getByText("1 member")).toBeVisible();
    expect(screen.getByRole("link", { name: "Groups" })).toHaveAttribute("aria-current", "page");
  });

  it("submits a group name and presents a rejected name", async () => {
    const user = userEvent.setup();
    render(<NewGroup />);
    await user.type(screen.getByLabelText("Group name"), "Friday Film Club");
    await user.click(screen.getByRole("button", { name: "Create group" }));
    const [url, data, options] = lastPost();
    expect(url).toBe("/groups");
    expect(data).toEqual({ name: "Friday Film Club" });
    act(() => {
      options?.onError?.({ name: ["is too long"] });
    });
    expect(screen.getByRole("alert")).toHaveTextContent("is too long");
    expect(screen.getByLabelText("Group name")).toHaveValue("Friday Film Club");
  });

  it("fills in the code from an invite link", () => {
    render(<JoinGroup code="ABC123" />);
    expect(screen.getByLabelText("Invitation code")).toHaveValue("ABC123");
  });

  it("submits a pasted invitation code and shows an invalid-code error", async () => {
    const user = userEvent.setup();
    render(<JoinGroup />);
    await user.click(screen.getByLabelText("Invitation code"));
    await user.paste(" old-code ");
    await user.click(screen.getByRole("button", { name: "Join group" }));
    const [url, data, options] = lastPost();
    expect(url).toBe("/groups/join");
    expect(data).toEqual({ code: " old-code " });
    act(() => {
      options?.onError?.({ code: ["That invitation code is invalid."] });
    });
    expect(screen.getByRole("alert")).toHaveTextContent("That invitation code is invalid.");
    expect(screen.getByLabelText("Invitation code")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows each member's services as labelled icons under their name", () => {
    render(
      <Group
        group={{
          ...group,
          members: [
            { ...group.members[0], services: ["Netflix", "Hulu"] },
            { ...group.members[1], services: [] },
          ],
        }}
      />,
    );
    const alice = screen.getByRole("heading", { name: "Members" }).closest("section")!;
    const netflix = within(alice).getByTitle("Netflix");
    expect(netflix).toHaveAttribute("title", "Netflix");
    expect(netflix.querySelector("img")).toHaveAttribute("src", "/streaming-logos/netflix.png");
    expect(within(alice).getByTitle("Hulu")).toBeVisible();
    expect(within(alice).getByText("Netflix")).toHaveClass("visually-hidden");
    expect(within(alice).getByText("Hulu")).toHaveClass("visually-hidden");
    expect(within(alice).getByText("No services listed")).toBeVisible();
  });

  it("shows member names and hides all invitation controls from ordinary members", () => {
    page.props.auth.user = { id: 2, display_name: "Bob", email: "bob@example.com" };
    const { invitation_code: _code, ...memberGroup } = group;
    render(<Group group={{ ...memberGroup, is_owner: false }} />);
    expect(screen.getByText("Alice")).toBeVisible();
    expect(screen.getByText("Bob")).toBeVisible();
    expect(screen.queryByText(group.invitation_code!)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy invite link" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Replace code" })).not.toBeInTheDocument();
    expect(screen.queryByText("alice@example.com")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete group" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Delete this group" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Manage / })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make owner" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove from group" })).not.toBeInTheDocument();
  });

  it("copies the owner's invite link", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Copy invite link" }));
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/join/${group.invitation_code}`,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Invite link copied.");
  });

  it("keeps the code visible and gives a manual fallback if clipboard access fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("Permission denied"));
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Copy invite link" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't copy the link.");
    expect(screen.getByText(group.invitation_code!)).toBeVisible();
  });

  it("shares the invite link when native sharing is available", async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `${window.location.origin}/join/${group.invitation_code}`,
      }),
    );
  });

  it.each([false, true])(
    "confirms replacing a code and blocks repeated submissions (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      render(<Group group={group} filtering={filtering} />);
      await user.click(screen.getByRole("button", { name: "Replace code" }));
      expect(postRequest).not.toHaveBeenCalled();
      expect(screen.getByText(/The old code will stop working/)).toBeVisible();
      expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
      await user.click(screen.getByRole("button", { name: "Yes, replace code" }));
      const [url, data, options] = lastPost();
      expect(url).toBe(`/groups/7/invitation/reset${filtering ? "?where=everyone" : ""}`);
      expect(data).toEqual({});
      act(() => {
        options?.onStart?.(visit);
      });
      expect(screen.getByRole("button", { name: "Replacing…" })).toBeDisabled();
    },
  );

  it.each([false, true])(
    "asks before leaving the group, then leaves (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      render(
        <Group
          group={{ ...group, is_owner: false, invitation_code: undefined }}
          filtering={filtering}
        />,
      );
      expect(screen.queryByRole("button", { name: "Delete group" })).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Leave group" }));
      expect(screen.getByText(/Leave “Friday Film Club”\?/)).toBeVisible();
      expect(deleteRequest).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Yes, leave" }));
      expect(deleteRequest.mock.calls[0][0]).toBe(
        `/groups/7/membership${filtering ? "?where=everyone" : ""}`,
      );
    },
  );

  it("lets the owner cancel deletion without sending a request", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Delete group" }));
    expect(screen.getByText(/Delete “Friday Film Club”/)).toHaveTextContent(
      "This cannot be undone",
    );
    expect(deleteRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Yes, delete group" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete group" })).toBeEnabled();
    expect(deleteRequest).not.toHaveBeenCalled();
  });

  it("deletes only after confirmation and blocks repeated submissions", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Delete group" }));
    expect(deleteRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, delete group" }));
    const [url, options] = deleteRequest.mock.calls[0];
    expect(url).toBe("/groups/7");
    act(() => options?.onStart?.(visit));
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Deleting…" }));
    expect(deleteRequest).toHaveBeenCalledTimes(1);
  });

  it("allows retrying a failed deletion while keeping its confirmation visible", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Delete group" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete group" }));
    const options = deleteRequest.mock.calls[0][1];
    act(() => options?.onStart?.(visit));
    fireEvent(
      document,
      new CustomEvent("inertia:networkError", {
        cancelable: true,
        detail: { error: new Error("Offline") },
      }),
    );
    act(() => options?.onFinish?.(visit));
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't connect. Try again.");
    expect(screen.getByRole("button", { name: "Yes, delete group" })).toBeEnabled();
    expect(screen.getByText(/Delete “Friday Film Club”/)).toBeVisible();
  });
});

describe("member management", () => {
  it("keeps member actions behind Manage and never offers self-removal", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    const manage = screen.getByRole("button", { name: "Manage Bob" });
    expect(manage).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Manage Alice" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make owner" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove from group" })).not.toBeInTheDocument();
    await user.click(manage);
    expect(manage).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "Manage Bob" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Make owner" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Remove from group" })).toBeEnabled();
    expect(postRequest).not.toHaveBeenCalled();
    expect(deleteRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("heading", { name: "Manage Bob" })).not.toBeInTheDocument();
    expect(manage).toHaveFocus();
  });

  it("explains promotion and lets the owner cancel without changing access", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Manage Bob" }));
    await user.click(screen.getByRole("button", { name: "Make owner" }));
    expect(screen.getByRole("heading", { name: "Make Bob an owner?" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Make Bob an owner?" })).toHaveTextContent(
      "delete the group",
    );
    expect(postRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Confirm promotion" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage Bob" })).toHaveFocus();
    expect(postRequest).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "confirms promotion and prevents overlapping changes (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      render(<Group group={group} filtering={filtering} />);
      await user.click(screen.getByRole("button", { name: "Manage Bob" }));
      await user.click(screen.getByRole("button", { name: "Make owner" }));
      await user.click(screen.getByRole("button", { name: "Confirm promotion" }));
      const [url, data, options] = lastPost();
      expect(url).toBe(`/groups/7/members/2/promote${filtering ? "?where=everyone" : ""}`);
      expect(data).toEqual({});
      act(() => options?.onStart?.(visit));
      expect(screen.getByRole("button", { name: "Promoting…" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Manage Bob" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Replace code" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Delete group" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Promoting…" }));
      expect(postRequest).toHaveBeenCalledTimes(1);
    },
  );

  it("shows every owner badge and gives a promoted owner the same controls", async () => {
    page.props.auth.user = { id: 2, display_name: "Bob", email: "bob@example.com" };
    const coownedGroup: GroupDetails = {
      ...group,
      members: group.members.map((member) => ({ ...member, role: "owner" })),
    };
    const user = userEvent.setup();
    render(<Group group={coownedGroup} />);
    expect(screen.getAllByText("Owner")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Copy invite link" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Delete group" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Manage Bob" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Manage Alice" }));
    expect(screen.queryByRole("button", { name: "Make owner" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove from group" }));
    expect(screen.getByRole("heading", { name: "Remove Alice from the group?" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Remove Alice from the group?" })).toHaveTextContent(
      "They'll lose access",
    );
    expect(deleteRequest).not.toHaveBeenCalled();
  });

  it("explains removal and invitation replacement before allowing cancellation", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Manage Bob" }));
    await user.click(screen.getByRole("button", { name: "Remove from group" }));
    expect(screen.getByRole("heading", { name: "Remove Bob from the group?" })).toBeVisible();
    const confirmation = screen.getByRole("region", { name: "Remove Bob from the group?" });
    expect(confirmation).toHaveTextContent("invitation code will change");
    expect(deleteRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Confirm removal" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage Bob" })).toHaveFocus();
    expect(screen.getByText("Bob")).toBeVisible();
    expect(deleteRequest).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "removes only the selected membership and blocks repeat submissions (filtering: %s)",
    async (filtering) => {
      const user = userEvent.setup();
      render(<Group group={group} filtering={filtering} />);
      await user.click(screen.getByRole("button", { name: "Manage Bob" }));
      await user.click(screen.getByRole("button", { name: "Remove from group" }));
      await user.click(screen.getByRole("button", { name: "Confirm removal" }));
      const [url, options] = deleteRequest.mock.calls[0];
      expect(url).toBe(`/groups/7/members/2${filtering ? "?where=everyone" : ""}`);
      act(() => options?.onStart?.(visit));
      expect(screen.getByRole("button", { name: "Removing…" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Replace code" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Delete group" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Removing…" }));
      expect(deleteRequest).toHaveBeenCalledTimes(1);
    },
  );

  it("keeps the removal target visible and allows retry after a network failure", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Manage Bob" }));
    await user.click(screen.getByRole("button", { name: "Remove from group" }));
    await user.click(screen.getByRole("button", { name: "Confirm removal" }));
    const options = deleteRequest.mock.calls[0][1];
    act(() => options?.onStart?.(visit));
    fireEvent(
      document,
      new CustomEvent("inertia:networkError", {
        cancelable: true,
        detail: { error: new Error("Offline") },
      }),
    );
    act(() => options?.onFinish?.(visit));
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't connect. Try again.");
    expect(screen.getByRole("heading", { name: "Remove Bob from the group?" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Confirm removal" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Confirm removal" }));
    expect(deleteRequest).toHaveBeenCalledTimes(2);
    expect(deleteRequest.mock.calls[1][0]).toBe("/groups/7/members/2");
  });

  it("closes a pending member confirmation when switching to invitation settings", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Manage Bob" }));
    await user.click(screen.getByRole("button", { name: "Remove from group" }));
    await user.click(screen.getByRole("button", { name: "Replace code" }));
    expect(screen.queryByRole("button", { name: "Confirm removal" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, replace code" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(deleteRequest).not.toHaveBeenCalled();
    expect(postRequest).not.toHaveBeenCalled();
  });

  it("supports keyboard dismissal and returns focus to the member's Manage button", async () => {
    const user = userEvent.setup();
    render(<Group group={group} />);
    await user.click(screen.getByRole("button", { name: "Manage Bob" }));
    await user.click(screen.getByRole("button", { name: "Make owner" }));
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Make Bob an owner?" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage Bob" })).toHaveFocus();
    expect(postRequest).not.toHaveBeenCalled();
  });
});

describe("toasts", () => {
  it("closes notices after four seconds and keeps errors until dismissed", async () => {
    vi.useFakeTimers();
    try {
      page.props = {
        auth: { user: owner },
        flash: { notice: "Progress saved.", alert: "That didn't work. Try again." },
      };
      render(<Groups groups={[]} />);
      expect(screen.getByRole("status")).toHaveTextContent("Progress saved.");
      expect(screen.getByRole("alert")).toHaveTextContent("That didn't work. Try again.");
      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("recovery", () => {
  it("preserves typed input and displays a useful connection error", async () => {
    const user = userEvent.setup();
    render(<NewGroup />);
    await user.type(screen.getByLabelText("Group name"), "Friday Film Club");
    const event = new CustomEvent("inertia:networkError", {
      cancelable: true,
      detail: { error: new Error("Offline") },
    });
    fireEvent(document, event);
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't connect. Try again.");
    expect(screen.getByLabelText("Group name")).toHaveValue("Friday Film Club");
    expect(screen.getByRole("button", { name: "Create group" })).toBeEnabled();
  });

  it("renders a safe recovery page for inaccessible groups", () => {
    render(<ErrorPage status={404} message="This group is unavailable." />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "We couldn't find that page",
    );
    expect(screen.getByRole("link", { name: "Back to my groups" })).toHaveAttribute(
      "href",
      "/groups",
    );
  });
});
