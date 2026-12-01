import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/practice/actions", () => ({ recordPractice: vi.fn() }));

const { ScenePicture } = await import("@/features/practice/components/player");

describe("ScenePicture (D68)", () => {
  it("shows the library picture with each name placed in % of the picture", () => {
    const { container } = render(
      <ScenePicture
        scene={{
          picture: "f10001",
          labels: [
            { name: "Eva", x: 43.8, y: 38.3 },
            { name: "Mark", x: 66.9, y: 37 },
          ],
        }}
      />,
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "/emoji/f10001.webp");
    expect(screen.getByText("Eva")).toHaveStyle({ left: "43.8%", top: "38.3%" });
    expect(screen.getAllByTestId("scene-label")).toHaveLength(2);
  });
});
