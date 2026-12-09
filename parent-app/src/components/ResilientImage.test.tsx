import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { ResilientImage } from "./ResilientImage";

describe("ResilientImage", () => {
  test("keeps the image slot and shows its fallback after a remote image fails", () => {
    render(<ResilientImage src="https://static.arasaac.org/pictograms/2326/2326_300.png" alt="" className="h-12 w-12" fallback={<span>missing symbol</span>} />);

    const image = screen.getByAltText("");
    fireEvent.error(image);

    expect(screen.queryByAltText("")).not.toBeInTheDocument();
    expect(screen.getByText("missing symbol")).toBeInTheDocument();
    expect(screen.getByText("missing symbol").parentElement).toHaveClass("h-12", "w-12");
  });

  test("tries a new source again when the source changes", () => {
    const { rerender } = render(<ResilientImage src="first.svg" alt="" fallback={<span>fallback</span>} />);
    fireEvent.error(screen.getByAltText(""));
    expect(screen.getByText("fallback")).toBeInTheDocument();

    rerender(<ResilientImage src="second.svg" alt="" fallback={<span>fallback</span>} />);
    expect(screen.getByAltText("")).toHaveAttribute("src", "second.svg");
  });
});
