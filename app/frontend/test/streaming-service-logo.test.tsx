/// <reference types="node" />

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import StreamingServiceLogo from "../components/streaming-service-logo";

const services = [
  ["Netflix", "netflix"],
  ["Amazon Prime Video", "amazon-prime-video"],
  ["Disney Plus", "disney-plus"],
  ["Hulu", "hulu"],
  ["Max", "max"],
  ["Apple TV Plus", "apple-tv-plus"],
  ["Peacock", "peacock"],
  ["Paramount Plus", "paramount-plus"],
  ["Crunchyroll", "crunchyroll"],
];

describe("streaming service logos", () => {
  it.each(services)("renders the bundled %s logo with a valid PNG asset", (name, slug) => {
    const { container } = render(<StreamingServiceLogo name={name} />);
    const logo = container.querySelector("img");
    const source = `/streaming-logos/${slug}.png`;

    expect(logo).toHaveAttribute("src", source);
    expect(logo).toHaveAttribute("alt", "");
    expect(logo).toHaveAttribute("aria-hidden", "true");
    expect(logo).toHaveAttribute("width", "32");
    expect(logo).toHaveAttribute("height", "32");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    // JSDOM does not fetch images; check the actual public asset as well as its URL.
    const asset = readFileSync(resolve("public", source.slice(1)));
    expect(Array.from(asset.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });

  it("prefers the supplied provider logo and supports compact member badges", () => {
    const source = "https://image.tmdb.org/t/p/w92/netflix-new.png";
    const { container } = render(<StreamingServiceLogo name="Netflix" src={source} small />);
    const logo = container.querySelector("img");

    expect(logo).toHaveAttribute("src", source);
    expect(logo).toHaveAttribute("width", "24");
    expect(logo).toHaveAttribute("height", "24");
    expect(logo).toHaveClass("is-small");
  });

  it.each([" New Service ", "constructor"])("uses a decorative initial for unknown %s", (name) => {
    const { container } = render(<StreamingServiceLogo name={name} />);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    const placeholder = screen.getByText(name.trim()[0].toUpperCase());
    expect(placeholder).toHaveClass("is-placeholder");
    expect(placeholder).toHaveAttribute("aria-hidden", "true");
  });

  it("replaces a failed image with an initial and can render a new provider source", () => {
    const failedSource = "https://image.tmdb.org/t/p/w92/old.png";
    const newSource = "https://image.tmdb.org/t/p/w92/new.png";
    const { container, rerender } = render(
      <StreamingServiceLogo name="Netflix" src={failedSource} />,
    );
    const logo = container.querySelector("img");
    if (!logo) throw new Error("Expected a provider logo before the image failure");
    fireEvent.error(logo);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(screen.getByText("N")).toHaveClass("is-placeholder");
    rerender(<StreamingServiceLogo name="Netflix" src={newSource} />);
    expect(container.querySelector("img")).toHaveAttribute("src", newSource);
    expect(screen.queryByText("N")).not.toBeInTheDocument();
  });
});
