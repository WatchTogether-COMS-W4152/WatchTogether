import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import EpisodePicker from "../components/episode-picker";
import type { EpisodeSelection } from "../types/episodes";

type PickerProps = ComponentProps<typeof EpisodePicker>;

function ControlledPicker({
  initialValue = { season: "1", episode: "2" },
  onChange,
  ...props
}: Omit<PickerProps, "value" | "onChange"> & {
  initialValue?: EpisodeSelection;
  onChange?: PickerProps["onChange"];
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <EpisodePicker
      {...props}
      value={value}
      onChange={(selection) => {
        setValue(selection);
        onChange?.(selection);
      }}
    />
  );
}

describe("choosing from the episode list", () => {
  it("selects a season and starts at its first episode before choosing a tile", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ControlledPicker id="picker" seasonLengths={[8, 6]} onChange={onChange} />);

    expect(screen.getByRole("combobox", { name: "Season" })).toHaveValue("1");
    expect(screen.getByRole("radio", { name: "Episode 2" })).toBeChecked();
    await user.selectOptions(screen.getByRole("combobox", { name: "Season" }), "2");
    expect(onChange).toHaveBeenLastCalledWith({ season: "2", episode: "1" });
    expect(screen.getByRole("radio", { name: "Episode 1" })).toBeChecked();
    expect(screen.getAllByRole("radio")).toHaveLength(6);

    await user.click(screen.getByRole("radio", { name: "Episode 6" }));
    expect(onChange).toHaveBeenLastCalledWith({ season: "2", episode: "6" });
    expect(screen.getByRole("radio", { name: "Episode 6" })).toBeChecked();
  });

  it("restricts comment choices to watched episodes while allowing earlier-season finales", async () => {
    const user = userEvent.setup();
    render(
      <ControlledPicker
        id="picker"
        initialValue={{ season: "2", episode: "3" }}
        seasonLengths={[8, 10, 6]}
        maxPosition={{ season: 2, episode: 3 }}
      />,
    );

    const season = screen.getByRole("combobox", { name: "Season" });
    expect(within(season).queryByRole("option", { name: "Season 3" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.queryByRole("radio", { name: "Episode 4" })).not.toBeInTheDocument();
    await user.selectOptions(season, "1");
    expect(screen.getAllByRole("radio")).toHaveLength(8);
    await user.click(screen.getByRole("radio", { name: "Episode 8" }));
    expect(screen.getByRole("radio", { name: "Episode 8" })).toBeChecked();
  });

  it("pages long seasons without changing the selected episode until a tile is chosen", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ControlledPicker
        id="picker"
        initialValue={{ season: "1", episode: "30" }}
        seasonLengths={[50]}
        onChange={onChange}
      />,
    );

    expect(screen.getByRole("radio", { name: "Episode 30" })).toBeChecked();
    expect(screen.getAllByRole("radio")).toHaveLength(24);
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Episode range" }),
      screen.getByRole("option", { name: "Episodes 49–50" }),
    );
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Episode 50" }));
    expect(onChange).toHaveBeenLastCalledWith({ season: "1", episode: "50" });
  });

  it("shows the correct range when a thread changes the selected episode", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <EpisodePicker
        id="picker"
        value={{ season: "1", episode: "2" }}
        seasonLengths={[50]}
        onChange={onChange}
      />,
    );
    rerender(
      <EpisodePicker
        id="picker"
        value={{ season: "1", episode: "49" }}
        seasonLengths={[50]}
        onChange={onChange}
      />,
    );

    expect(screen.getByRole("radio", { name: "Episode 49" })).toBeChecked();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not silently retarget a comment draft when watched progress is lowered", () => {
    const onChange = vi.fn();
    const value = { season: "2", episode: "4" };
    const { rerender } = render(
      <EpisodePicker
        id="picker"
        value={value}
        seasonLengths={[8, 10]}
        maxPosition={{ season: 2, episode: 4 }}
        onChange={onChange}
      />,
    );
    rerender(
      <EpisodePicker
        id="picker"
        value={value}
        seasonLengths={[8, 10]}
        maxPosition={{ season: 2, episode: 2 }}
        errors={{ episode: ["Choose an episode you have watched."] }}
        onChange={onChange}
      />,
    );

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio", { name: "Episode 4" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an episode you have watched.");
  });

  it("disables catalog choices during a request", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ControlledPicker id="picker" seasonLengths={[8, 6]} disabled onChange={onChange} />);

    expect(screen.getByRole("combobox", { name: "Season" })).toBeDisabled();
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Episode 3" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("choosing an episode without a catalog list", () => {
  it("offers step controls and supports direct entry for larger episode numbers", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ControlledPicker id="picker" onChange={onChange} />);

    expect(screen.getByRole("textbox", { name: "Season" })).toHaveValue("1");
    expect(screen.getByRole("textbox", { name: "Episode" })).toHaveValue("2");
    await user.click(screen.getByRole("button", { name: "Next episode" }));
    expect(screen.getByRole("textbox", { name: "Episode" })).toHaveValue("3");
    await user.clear(screen.getByRole("textbox", { name: "Episode" }));
    await user.type(screen.getByRole("textbox", { name: "Episode" }), "125");
    expect(onChange).toHaveBeenLastCalledWith({ season: "1", episode: "125" });
    await user.click(screen.getByRole("button", { name: "Previous episode" }));
    expect(screen.getByRole("textbox", { name: "Episode" })).toHaveValue("124");

    await user.click(screen.getByRole("button", { name: "Next season" }));
    expect(onChange).toHaveBeenLastCalledWith({ season: "2", episode: "1" });
  });

  it("resets the episode when a season is entered directly", async () => {
    const user = userEvent.setup();
    render(<ControlledPicker id="picker" initialValue={{ season: "1", episode: "12" }} />);

    await user.clear(screen.getByRole("textbox", { name: "Season" }));
    await user.type(screen.getByRole("textbox", { name: "Season" }), "3");
    expect(screen.getByRole("textbox", { name: "Season" })).toHaveValue("3");
    expect(screen.getByRole("textbox", { name: "Episode" })).toHaveValue("1");
  });

  it("keeps step controls inside the minimum, maximum, and watched limits", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <EpisodePicker id="picker" value={{ season: "1", episode: "1" }} onChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "Previous season" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous episode" })).toBeDisabled();

    rerender(
      <EpisodePicker id="picker" value={{ season: "9999", episode: "9999" }} onChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "Next season" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next episode" })).toBeDisabled();

    rerender(
      <EpisodePicker
        id="picker"
        value={{ season: "2", episode: "4" }}
        maxPosition={{ season: 2, episode: 4 }}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("button", { name: "Next season" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next episode" })).toBeDisabled();
  });

  it("associates validation errors with the editable fields", () => {
    render(
      <ControlledPicker
        id="picker"
        errors={{
          season: ["Choose a watched season."],
          episode: ["Choose a watched episode."],
        }}
      />,
    );

    const season = screen.getByRole("textbox", { name: "Season" });
    const episode = screen.getByRole("textbox", { name: "Episode" });
    expect(season).toHaveAttribute("aria-invalid", "true");
    expect(season).toHaveAccessibleDescription("Choose a watched season.");
    expect(episode).toHaveAttribute("aria-invalid", "true");
    expect(episode).toHaveAccessibleDescription("Choose a watched episode.");
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });

  it("disables direct entry and all step controls during a request", () => {
    render(<ControlledPicker id="picker" disabled />);

    for (const input of screen.getAllByRole("textbox")) expect(input).toBeDisabled();
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });
});
