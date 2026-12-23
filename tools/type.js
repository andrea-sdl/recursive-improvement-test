// Sets the words of a post the way a printed book does: "straight quotes" become
// curly ones, -- becomes a dash and ... becomes one sign. The build calls this,
// so the Markdown files stay as they were typed.
//
// Languages have quote marks of their own. One that isn't listed here is left as
// it is: in Hebrew, for example, the same signs are part of the words.

// Double and single quote marks, each as the one that opens and the one that closes.
const CURLY = ["“", "”", "‘", "’"];
const QUOTES = {
  en: CURLY,
  es: CURLY,
  it: CURLY,
  nl: CURLY,
  pt: CURLY,
  cs: ["„", "“", "‚", "‘"],
  de: ["„", "“", "‚", "‘"],
  "de-CH": ["«", "»", "‹", "›"],
  fi: ["”", "”", "’", "’"],
  // With a space inside that never ends up at the end of a line.
  fr: ["«\u00A0", "\u00A0»", "“", "”"],
  nb: ["«", "»", "‘", "’"],
  no: ["«", "»", "‘", "’"],
  pl: ["„", "”", "‚", "’"],
  ru: ["«", "»", "„", "“"],
  sk: ["„", "“", "‚", "‘"],
  sv: ["”", "”", "’", "’"],
  uk: ["«", "»", "„", "“"],
};

// Words that start with an apostrophe, which isn't a quote mark: 'tis, the '90s, rock 'n' roll.
const CUT_SHORT = {
  en: /^(?:(?:tis|twas|twere|twill|em|til|cause|cuz|bout|\d\ds)(?![\p{L}\p{N}])|n(?=['\s]))/iu,
  nl: /^[knst](?![\p{L}\p{N}'])/iu,
};

// Stand-ins for the parts of a page that aren't words. These signs are reserved
// by Unicode for use inside a program, so no text has them.
const TAG = "\uFDD0"; // as if it weren't there
const THING = "\uFDD1"; // like a word: code, a picture
const BREAK = "\uFDD2"; // like a space
const STAND_INS = /[\uFDD0-\uFDD2]/g;

const isSpace = (sign) => sign === undefined || sign === BREAK || /\s/.test(sign);
const isLetter = (sign) => sign !== undefined && /[\p{L}\p{M}\p{N}\uFDD1]/u.test(sign);
const isDigit = (sign) => sign !== undefined && /\d/.test(sign);

/** The marks for a language, "" being English, or undefined when it has none here. */
function marksFor(language) {
  const [base] = (language || "en").split("-");
  return QUOTES[language] ?? QUOTES[base];
}

const setDashes = (text) =>
  text
    .replace(/(?<![./])\.{3}(?![./])/g, "…")
    .replace(/(?<=[^\s-])---(?=[^\s-])|(?<=\s)---(?=\s)/g, "—")
    // Not in "--name", which is part of a command.
    .replace(/(?<=\s)--(?=\s)|(?<=\d)--(?=\d)/g, "–")
    .replace(/(?<=[\p{L}\p{N}"'…)])--(?=[\p{L}"'])/gu, "—");

/** Sets one piece of plain text, such as a title or a paragraph. */
export function setText(source, language = "") {
  const marks = marksFor(language);
  if (!marks) return source;
  const text = setDashes(source);
  if (!/["']/.test(text)) return text;

  const [openDouble, closeDouble, openSingle, closeSingle] = marks;
  const cutShort = CUT_SHORT[(language || "en").split("-")[0]];
  // Feet and inches, minutes and seconds: 5'10" stays as it is.
  const measures = new Set([...text.matchAll(/(?<=\d)'\d+"/g)].flatMap(({ index, 0: all }) => [index, index + all.length - 1]));
  const beside = (i, step) => {
    do i += step;
    while (text[i] === TAG);
    return i;
  };
  // Where a single quote mark could close: after something, and not in the middle of a word.
  const closings = [...text.matchAll(/'/g)].map(({ index }) => index).filter((i) => !isSpace(text[beside(i, -1)]) && !isLetter(text[beside(i, 1)]));
  const lastClosing = closings.at(-1) ?? -1;

  const opened = new Set();
  let doubles = 0;
  let singles = 0;
  let set = "";
  for (let i = 0; i < text.length; i++) {
    const sign = text[i];
    if ((sign !== '"' && sign !== "'") || measures.has(i)) {
      set += sign;
      continue;
    }
    const at = beside(i, -1);
    const before = text[at];
    const after = text[beside(i, 1)];
    const opens =
      isSpace(before) || /[([{¿¡]/.test(before)
        ? !isSpace(after)
        : (opened.has(at) || /[-–—/]/.test(before)) && !isSpace(after) && !/[.,;:!?)\]}]/.test(after);
    // On its own between two spaces, or after a number, it is something else than a quote mark.
    const unclear = (isSpace(before) && isSpace(after)) || isDigit(before);

    if (sign === '"') {
      if (opens) {
        opened.add(i);
        doubles++;
        set += openDouble;
      } else if (doubles > 0) {
        doubles--;
        set += closeDouble;
      } else set += unclear ? sign : closeDouble;
    } else if (isLetter(before) && isLetter(after)) {
      set += isDigit(before) && isDigit(after) ? sign : "’";
    } else if (opens) {
      const rest = text.slice(i + 1).replaceAll(TAG, "");
      if (cutShort?.test(rest) || lastClosing <= i) set += "’";
      else {
        opened.add(i);
        singles++;
        set += openSingle;
      }
    } else if (singles > 0) {
      singles--;
      set += closeSingle;
    } else set += unclear ? sign : "’";
  }
  return set;
}

// Kept as they are, whatever is in them. An address shown as a link is one too.
const PARTS = new RegExp(
  [
    String.raw`<(pre|code|kbd|samp|script|style|textarea|svg|math)\b[\s\S]*?<\/\1>`,
    String.raw`<sup class="mark">[\s\S]*?<\/sup>`,
    String.raw`<a [^>]*>(?:https?:\/\/|www\.)[^<]*<\/a>`,
    String.raw`<!--[\s\S]*?-->`,
    String.raw`<\/?([a-z][^\s>/]*)(?:"[^"]*"|'[^']*'|[^"'>])*>`,
  ].join("|"),
  "gi",
);
const INLINE = new Set("a abbr b bdi bdo cite data del dfn em font i ins label mark q s small span strong sub sup time u var wbr".split(" "));

/** Sets the text of a page and leaves its tags and code alone. */
export function setType(html, language = "") {
  if (!marksFor(language) || html.search(STAND_INS) >= 0) return html;
  let done = "";
  let words = "";
  let parts = [];
  // A quote can start in one tag and end in another, so a paragraph is set in one go.
  const finish = () => {
    const text = words.replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'");
    let i = 0;
    done += setText(text, language)
      .replaceAll('"', "&quot;")
      .replace(STAND_INS, () => parts[i++]);
    words = "";
    parts = [];
  };
  let from = 0;
  for (const { 0: part, 1: kept, 2: name, index } of html.matchAll(PARTS)) {
    words += html.slice(from, index);
    from = index + part.length;
    const tag = name?.toLowerCase();
    if (tag && !INLINE.has(tag) && tag !== "br" && tag !== "img") {
      finish();
      done += part;
      continue;
    }
    const isThing = kept !== undefined || tag === "img" || /^<a [^>]*>(?:https?:|www\.)/i.test(part);
    words += tag === "br" ? BREAK : isThing ? THING : TAG;
    parts.push(part);
  }
  words += html.slice(from);
  finish();
  return done;
}
