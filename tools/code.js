// Sets code in a post in type: comments in italics, and the words that carry the
// structure in bold. There are no extra colours, so code is as readable as the
// rest of the post in all palettes, and <b> and <i> work in feed readers too.

const SLASHES = String.raw`\/\/.*|\/\*[\s\S]*?\*\/`;
// A "#" inside a word or an address doesn't start a comment.
const HASH = String.raw`(?<=^|\s)#.*`;
const QUOTED = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
const TEMPLATE = "`(?:[^`\\\\]|\\\\[\\s\\S])*`";
const words = (list) => String.raw`(?<![\w$.-])(?:${list.trim().split(/\s+/).join("|")})(?![\w$-])`;

/** @param strong what is set in bold  @param plain what is left alone, so that a "//" in a text isn't taken for a comment */
const language = (comment, strong, plain = QUOTED) => new RegExp(`(?<comment>${comment})|(?<strong>${strong})|${plain}`, "gm");

const script = language(
  SLASHES,
  words(`abstract as async await break case catch class const continue debugger default delete do else enum export extends finally for from function
    get if implements import in instanceof interface let new of private protected public readonly return satisfies set static super switch this throw try type typeof
    using var void while yield`),
  `${QUOTED}|${TEMPLATE}`,
);
const curly = language(
  SLASHES,
  words(`abstract actor as async await bool boolean break case catch chan char class const continue crate default defer do double else enum export extends extern
    final finally float fn for foreach fun func function go goto guard if impl implements import in int interface internal let long loop match mod mut namespace new
    override package private protected pub public range return select self static string struct super switch this throw throws trait try type typedef unsafe use
    using val var virtual void when where while yield`),
);
const shell = language(HASH, String.raw`(?<=(?:^|[;|&(]|\$ )[ \t]*)(?![-\w]*=)[\w./][\w./-]*`, String.raw`"(?:[^"\\]|\\[\s\S])*"|'[^']*'`);
const python = language(
  HASH,
  words(`and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise
    return try while with yield`),
  String.raw`"""[\s\S]*?"""|'''[\s\S]*?'''|${QUOTED}`,
);
const ruby = language(HASH, words("alias and begin break case class def do else elsif end ensure for if in module next not or raise redo rescue retry return self super then unless until when while yield"));
const php = language(
  `${SLASHES}|${HASH}`,
  words(`abstract as break case catch class const continue default do echo else elseif enum extends final finally fn for foreach function global if implements
    instanceof interface match namespace new private protected public readonly require require_once return static switch throw trait try use while yield`),
);
const sql = String.raw`--.*|\/\*[\s\S]*?\*\/`;
const sqlWords = `add all alter and as asc between by case create delete desc distinct drop else end exists from full group having in index inner insert into is join
  key left like limit not null offset on or order outer primary references returning right select set table then union unique update values view when where with`;
const css = language(String.raw`\/\*[\s\S]*?\*\/`, String.raw`@[\w-]+|(?<![\w-])!important`);
const html = language(String.raw`<!--[\s\S]*?-->`, String.raw`(?<=<\/?)[a-zA-Z][\w:-]*`);
const json = language(SLASHES, String.raw`"(?:[^"\\\n]|\\.)*"(?=\s*:)`);
const yaml = language(HASH, String.raw`(?<=^[ \t]*(?:- +)*)[\w.-]+(?=:(?:\s|$))`);
const toml = language(HASH, String.raw`(?<=^[ \t]*)[\w.-]+(?=\s*=)|^[ \t]*\[.*\]`);

const languages = new Map(
  Object.entries({
    "js javascript mjs cjs jsx ts typescript tsx": script,
    "c cpp c++ cs csharp go golang java kotlin kt rust rs swift dart": curly,
    "sh bash zsh shell console": shell,
    "py python": python,
    "rb ruby": ruby,
    php,
    sql: language(sql, words(`${sqlWords} ${sqlWords.toUpperCase()}`)),
    "css scss less": css,
    "html xml svg vue svelte": html,
    "json jsonc json5": json,
    "yaml yml": yaml,
    toml,
  }).flatMap(([names, rules]) => names.split(" ").map((name) => [name, rules])),
);

/** A piece of code as HTML. In a language not listed above it is only escaped. */
export function setCode(code, name) {
  const rules = languages.get(name.toLowerCase());
  if (!rules) return Bun.escapeHTML(code);
  let html = "";
  let from = 0;
  for (const match of code.matchAll(rules)) {
    const { comment, strong } = match.groups;
    if (comment === undefined && strong === undefined) continue;
    const tag = comment === undefined ? "b" : "i";
    html += `${Bun.escapeHTML(code.slice(from, match.index))}<${tag}>${Bun.escapeHTML(match[0])}</${tag}>`;
    from = match.index + match[0].length;
  }
  return html + Bun.escapeHTML(code.slice(from));
}
