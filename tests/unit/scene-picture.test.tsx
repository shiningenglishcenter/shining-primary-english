import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { codeToEmoji } from "@/features/practice/emoji";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/practice/actions", () => ({ recordPractice: vi.fn() }));
vi.mock("@/lib/supabase/browser", () => ({ createClient: () => ({}) }));

const { ScenePicture } = await import("@/features/practice/components/player");
const { ContentFields } = await import("@/features/content-editor/components/content-fields");

const scene = {
  picture: "f1001",
  labels: [
    { name: "Eva", x: 43.8, y: 38.3 },
    { name: "Mark", x: 66.9, y: 37 },
  ],
};

describe("ScenePicture (D68)", () => {
  it("shows the library picture with each name placed in % of the picture", () => {
    const { container } = render(<ScenePicture scene={scene} />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/emoji/f1001.webp");
    expect(screen.getByText("Eva")).toHaveStyle({ left: "43.8%", top: "38.3%" });
    expect(screen.getAllByTestId("scene-label")).toHaveLength(2);
  });
  it("opens a reading activity with a scene in the editor", () => {
    const content = {
      title: "In the classroom",
      passage: "",
      scene,
      items: [{ type: "tf", emoji: null, sentence: "Eva has got a book.", answer: true }],
    };
    render(<ContentFields kind="reading" content={content} onChange={() => {}} topicWords={[]} />);
    expect(screen.getByTestId("scene-editor")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Mark")).toBeInTheDocument();
  });
  it("never throws on a code outside Unicode", () => {
    expect(codeToEmoji("f10001")).toBe("");
    expect(codeToEmoji("f1001")).toHaveLength(2);
  });
});
