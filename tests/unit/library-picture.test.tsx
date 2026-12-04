import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { isLibraryPicture } from "@/features/practice/emoji";
import { Pic } from "@/features/practice/components/kid-ui";

describe("library pictures sit inside their frame", () => {
  it("tells library pictures from emoji", () => {
    expect(isLibraryPicture("f106b")).toBe(true);
    expect(isLibraryPicture("1f431")).toBe(false);
    expect(isLibraryPicture(null)).toBe(false);
  });

  it("fills a round holder as a circle, and has rounded corners elsewhere", () => {
    const round = render(<Pic code="f106b" size={60} fill={80} />).container.querySelector("img")!;
    expect(round.className).toContain("rounded-full");
    expect(round.getAttribute("width")).toBe("80");
    const tile = render(<Pic code="f106b" size={96} />).container.querySelector("img")!;
    expect(tile.className).toContain("rounded-[22%]");
  });

  it("leaves emoji as they were", () => {
    const img = render(<Pic code="1f431" size={60} fill={80} />).container.querySelector("img")!;
    expect(img.className).not.toContain("rounded");
    expect(img.getAttribute("width")).toBe("60");
  });
});
