import { router } from "@inertiajs/react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import Profile from "../pages/profile/show";
import type { SharedProps } from "../types";

const page = vi.hoisted(() => ({
  props: {
    auth: { user: { id: 2, display_name: "Bob", email: "bob@example.com" } },
    flash: {},
  } as SharedProps,
}));

vi.mock("@inertiajs/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@inertiajs/react")>()),
  usePage: () => page,
  Head: () => null,
  Link: ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

type PatchOptions = NonNullable<Parameters<typeof router.patch>[2]>;
type Visit = Parameters<NonNullable<PatchOptions["onFinish"]>>[0];
type ResponsePage = Parameters<NonNullable<PatchOptions["onSuccess"]>>[0];
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Form callbacks do not inspect transport metadata in these tests.
const visit = {} as Visit;
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Form success only needs a callback signal; navigation is mocked.
const responsePage = {} as ResponsePage;

const services = [
  { id: 8, name: "Netflix" },
  { id: 15, name: "Hulu" },
];

let patchRequest: MockInstance<typeof router.patch>;

beforeEach(() => {
  vi.restoreAllMocks();
  patchRequest = vi.spyOn(router, "patch").mockImplementation(() => {});
});

function lastPatch() {
  const call = patchRequest.mock.calls.at(-1);
  if (!call) throw new Error("Expected an Inertia PATCH");
  return call;
}

describe("profile streaming service choices", () => {
  it("only enables saving when the selected services actually change", async () => {
    const user = userEvent.setup();
    render(<Profile services={services} selected_service_ids={[8, 15]} />);

    expect(screen.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
    expect(screen.getAllByRole("region")[0]).toBe(
      screen.getByRole("region", { name: "Your profile" }),
    );
    expect(screen.getByText("2 services selected")).toBeVisible();
    expect(
      screen.getByRole("checkbox", { name: "Netflix" }).closest("label")?.querySelector("img"),
    ).toHaveAttribute("src", "/streaming-logos/netflix.png");
    expect(screen.getByRole("button", { name: "Save services" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }));
    expect(screen.getByText("Unsaved changes")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save services" })).toBeEnabled();

    await user.click(screen.getByRole("checkbox", { name: "Netflix" }));
    expect(screen.getByRole("button", { name: "Save services" })).toBeDisabled();
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument();
  });

  it("locks choices during saving and uses the saved choices as the new baseline", async () => {
    const user = userEvent.setup();
    render(<Profile services={services} selected_service_ids={[8]} />);
    await user.click(screen.getByRole("checkbox", { name: "Hulu" }));
    await user.click(screen.getByRole("button", { name: "Save services" }));
    const [path, data, options] = lastPatch();

    expect(path).toBe("/profile");
    expect(data).toEqual({ streaming_services: true, provider_ids: [8, 15] });
    act(() => options?.onStart?.(visit));
    expect(screen.getByRole("checkbox", { name: "Netflix" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Hulu" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();

    await act(async () => {
      await Promise.resolve(options?.onSuccess?.(responsePage));
      options?.onFinish?.(visit);
    });
    expect(screen.getByText("Services saved")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save services" })).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Hulu" }));
    expect(screen.getByText("Unsaved changes")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save services" })).toBeEnabled();
  });

  it("can clear the saved services and keeps failed changes available to retry", async () => {
    const user = userEvent.setup();
    render(<Profile services={services} selected_service_ids={[8]} />);
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }));
    expect(screen.getByText("0 services selected")).toBeVisible();
    expect(screen.getByText(/only free and ad-supported titles can match for you/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save services" }));
    const [, data, options] = lastPatch();
    expect(data).toEqual({ streaming_services: true, provider_ids: [] });

    act(() => {
      options?.onError?.({ provider_ids: ["Couldn't save your services. Try again."] });
      options?.onFinish?.(visit);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't save your services");
    expect(screen.getByRole("checkbox", { name: "Netflix" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save services" })).toBeEnabled();
    expect(screen.getByText("Unsaved changes")).toBeVisible();
  });

  it("returns to the originating filtered group after saving services", async () => {
    const user = userEvent.setup();
    const returnTo = "/groups/7/picks?where=everyone";
    render(<Profile services={services} return_to={returnTo} />);

    expect(screen.getByRole("heading", { level: 1, name: "Your services" })).toBeVisible();
    expect(screen.getAllByRole("region")[0]).toBe(
      screen.getByRole("region", { name: "Streaming services you pay for" }),
    );
    expect(screen.getByRole("link", { name: /Back to group/ })).toHaveAttribute("href", returnTo);
    await user.click(screen.getByRole("checkbox", { name: "Netflix" }));
    await user.click(screen.getByRole("button", { name: "Save and return" }));
    expect(lastPatch()[1]).toEqual({
      streaming_services: true,
      provider_ids: [8],
      return_to: returnTo,
    });
    expect(lastPatch()[2]?.preserveScroll).toBe("errors");
  });

  it("keeps the group return path when saving the display name separately", async () => {
    const user = userEvent.setup();
    const returnTo = "/groups/7/watchlist?where=everyone";
    render(<Profile services={services} return_to={returnTo} />);

    await user.clear(screen.getByLabelText("Display name"));
    await user.type(screen.getByLabelText("Display name"), "Bob Movie Fan");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(lastPatch()[1]).toEqual({ display_name: "Bob Movie Fan", return_to: returnTo });
    expect(screen.getByRole("link", { name: /Back to group/ })).toHaveAttribute("href", returnTo);
  });
});
