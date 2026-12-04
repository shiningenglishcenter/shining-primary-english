import { describe, expect, it } from "vitest";
import { defaultSettingsFor, settingsOf } from "@/features/practice/model";
import { dictionaryStyle, ipaOf } from "../../scripts/ipa-lib.mts";

// A few Britfone lines, as loadBritfone() would read them.
const dict = new Map<string, string[]>([
  ["tiger", "t ˈaɪ g ə".split(" ")],
  ["teddy", "t ˈɛ d i".split(" ")],
  ["bear", "b ˈɛə".split(" ")],
  ["book", "b ˈʊ k".split(" ")],
  ["shelf", "ʃ ˈɛ l f".split(" ")],
  ["play", "p l ˈeɪ".split(" ")],
  ["the", "ð ə".split(" ")],
  ["guitar", "g ɪ t ˈɑː".split(" ")],
]);

describe("British IPA for flashcards (D53, D69)", () => {
  it("writes dictionary style: stress before the syllable, none on one syllable", () => {
    expect(dictionaryStyle(dict.get("tiger")!)).toBe("ˈtaɪgə");
    expect(dictionaryStyle(dict.get("bear")!)).toBe("beə");
  });

  it("joins the words of a phrase", () => {
    expect(ipaOf(dict, "teddy bear")).toBe("ˈtedi beə");
    expect(ipaOf(dict, "play the guitar")).toBe("pleɪ ðə gɪˈtɑː");
  });

  it("splits a compound Britfone lacks and stresses its first part", () => {
    expect(ipaOf(dict, "bookshelf")).toBe("ˈbʊkʃelf");
  });

  it("uses the hand-written list, and gives up on unknown words", () => {
    expect(ipaOf(dict, "yo-yo")).toBe("ˈjəʊjəʊ");
    expect(ipaOf(dict, "TV")).toBe("ˌtiːˈviː");
    expect(ipaOf(dict, "Sa Pa")).toBeNull();
  });

  it("new flashcards show the IPA; other kinds keep the old default", () => {
    expect(settingsOf(defaultSettingsFor("flashcards")).ipa).toBe(true);
    expect(settingsOf(defaultSettingsFor("look_choose")).ipa).toBe(false);
  });
});
