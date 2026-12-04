/**
 * British IPA from Britfone (MIT, https://github.com/JoseLlarena/Britfone),
 * written dictionary style for children's cards (ARCHITECTURE D53, D68):
 * stress before the syllable, none on one-syllable words, "r" and "e"
 * instead of "ɹ" and "ɛ". A phrase is the IPA of its words.
 */
import { readFileSync } from "node:fs";

/** Britfone's main csv → word → phones (first pronunciation of each word). */
export function loadBritfone(path: string): Map<string, string[]> {
  const dict = new Map<string, string[]>();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^([^,]+), (.+)$/);
    if (!m) continue;
    const word = m[1]!.replace(/\(\d+\)$/, "").toLowerCase();
    if (!dict.has(word)) dict.set(word, m[2]!.trim().split(/\s+/));
  }
  return dict;
}

const VOWEL = /^(aɪ|aʊ|eɪ|əʊ|ɔɪ|ɪə|eə|ɛə|ʊə|iː|uː|ɑː|ɔː|ɜː|æ|ɒ|ə|ɪ|ʊ|ʌ|ɛ|e|i|u|ɐ)$/;
// (ɐ is Britfone's STRUT vowel; written ʌ below.)
const ONSET2 = new Set([
  "pr",
  "pl",
  "br",
  "bl",
  "tr",
  "dr",
  "kr",
  "kl",
  "gr",
  "gl",
  "fr",
  "fl",
  "θr",
  "ʃr",
  "sp",
  "st",
  "sk",
  "sm",
  "sn",
  "sl",
  "sw",
  "tw",
  "kw",
  "dw",
  "pj",
  "bj",
  "kj",
  "mj",
  "nj",
  "fj",
  "vj",
  "hj",
]);
const ONSET3 = new Set(["spr", "str", "skr", "spl", "skw"]);

export function dictionaryStyle(phones: string[]): string {
  const p = phones.map((x) =>
    x.replace(/ɹ/g, "r").replace(/ɛə/g, "eə").replace(/ɛ/g, "e").replace(/ɐ/g, "ʌ"),
  );
  const plain = (x: string) => x.replace(/[ˈˌ]/g, "");
  const vowels = p.filter((x) => VOWEL.test(plain(x))).length;
  const out: string[] = [];
  for (let i = 0; i < p.length; i++) {
    const mark = p[i]!.match(/^[ˈˌ]/)?.[0];
    const ph = plain(p[i]!);
    if (mark && vowels > 1) {
      // Move the mark before the consonants that start this syllable.
      let k = out.length;
      const before = (n: number) => out.slice(k - n, k).join("");
      const isC = (x: string | undefined) => x !== undefined && !VOWEL.test(x);
      if (isC(out[k - 1])) {
        if (isC(out[k - 2]) && isC(out[k - 3]) && ONSET3.has(before(3))) k -= 3;
        else if (isC(out[k - 2]) && ONSET2.has(before(2))) k -= 2;
        else k -= 1;
      }
      out.splice(k, 0, mark);
    }
    out.push(ph);
  }
  return out.join("");
}

/** Words Britfone lacks or splits badly, written by hand (dictionary style). */
const MANUAL: Record<string, string> = {
  crayon: "ˈkreɪɒn",
  mango: "ˈmæŋgəʊ",
  "yo-yo": "ˈjəʊjəʊ",
  tv: "ˌtiːˈviː",
  pe: "ˌpiːˈiː",
  kangaroo: "ˌkæŋgəˈruː",
  dinosaur: "ˈdaɪnəsɔː",
  astronaut: "ˈæstrənɔːt",
  eraser: "ɪˈreɪzə",
  café: "ˈkæfeɪ",
  burger: "ˈbɜːgə",
  bamboo: "bæmˈbuː",
  pagoda: "pəˈgəʊdə",
  recycle: "ˌriːˈsaɪkəl",
  apricot: "ˈeɪprɪkɒt",
  kitten: "ˈkɪtən",
  chopsticks: "ˈtʃɒpstɪks",
  striped: "straɪpt",
  sweater: "ˈswetə",
  yogurt: "ˈjɒgət",
  unicorn: "ˈjuːnɪkɔːn",
  skipping: "ˈskɪpɪŋ",
  seesaw: "ˈsiːsɔː",
  bakery: "ˈbeɪkəri",
  footballer: "ˈfʊtbɔːlə",
  rowing: "ˈrəʊɪŋ",
  malaysian: "məˈleɪziən",
  sandcastles: "ˈsændkɑːsəlz",
  cd: "ˌsiːˈdiː",
  dvd: "ˌdiːviːˈdiː",
  pm: "ˌpiːˈem",
  extinct: "ɪkˈstɪŋkt",
  lizard: "ˈlɪzəd",
  pyjamas: "pəˈdʒɑːməz",
  rectangle: "ˈrektæŋgəl",
  rucksack: "ˈrʌksæk",
  skis: "skiːz",
  skates: "skeɪts",
  skyscraper: "ˈskaɪskreɪpə",
  yoghurt: "ˈjɒgət",
  singaporean: "ˌsɪŋəˈpɔːriən",
  earache: "ˈɪəreɪk",
  granddaughter: "ˈgrændɔːtə",
  grandparent: "ˈgrænpeərənt",
  grandparents: "ˈgrænpeərənts",
};

/** A compound missing from Britfone (bookshelf = book + shelf): stress on the first part. */
function compound(dict: Map<string, string[]>, w: string): string[] | null {
  for (let i = 2; i <= w.length - 2; i++) {
    const a = dict.get(w.slice(0, i));
    const b = dict.get(w.slice(i));
    if (a && b) {
      const plain = (x: string) => x.replace(/[ˈˌ]/g, "");
      const first = a.map(plain);
      const v = first.findIndex((x) => VOWEL.test(x.replace(/ɹ/g, "r")));
      if (v >= 0) first[v] = `ˈ${first[v]}`;
      return [...first, ...b.map(plain)];
    }
  }
  return null;
}

/** IPA of one word or phrase, or null when a part is unknown. */
export function ipaOf(dict: Map<string, string[]>, word: string): string | null {
  const whole = word.toLowerCase().trim().replace(/\./g, "");
  if (MANUAL[whole]) return MANUAL[whole]!;
  if (dict.has(whole)) return dictionaryStyle(dict.get(whole)!);
  const parts = word
    .toLowerCase()
    .replace(/[^a-z' -]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return null;
  const each = parts.map((w) => (MANUAL[w] ? null : (dict.get(w) ?? compound(dict, w))));
  if (parts.some((w) => MANUAL[w])) {
    const out = parts.map((w, i) => MANUAL[w] ?? (each[i] ? dictionaryStyle(each[i]!) : null));
    return out.every(Boolean) ? out.join(" ") : null;
  }
  if (each.some((x) => !x)) return null;
  return each.map((x) => dictionaryStyle(x!)).join(" ");
}

