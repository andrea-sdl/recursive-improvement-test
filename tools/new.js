// Starts a post:  bun run new "My first post"
//
// Writes content/my-first-post.md as a draft, with today's date and a look.
// The name of the file can be another one:  bun run new "古い地図" --name old-map

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parsePost } from "./build.js";

const { designFor, paletteFor } = globalThis.blog;

/** A title as a file name: "Caffè, twice a day" becomes "caffe-twice-a-day". */
export const slugOf = (title) =>
  title
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The file name and first text of a new post. */
export function starter(title, date, name = slugOf(title)) {
  const slug = name;
  if (!slug) throw new Error(`The address is made of letters from a to z and numbers, and this title has none. Give the file a name too:  bun run new ${JSON.stringify(title)} --name my-post`);
  // Text in JSON quotes is valid YAML, whatever is in the title.
  const text = `---\ntitle: ${JSON.stringify(title)}\ndescription:\ndate: ${date}\ntopics: []\ndesign: ${designFor(slug)}\npalette: ${paletteFor(slug)}\ndraft: true\n---\n\n`;
  parsePost(slug, text);
  return { slug, text };
}

if (import.meta.main) {
  try {
    const { positionals, values } = parseArgs({ options: { name: { type: "string" } }, allowPositionals: true });
    const title = positionals.join(" ").trim();
    if (!title) throw new Error('Give the post a title:  bun run new "My first post"');
    const { slug, text } = starter(title, Temporal.Now.plainDateISO().toString(), values.name);
    const folder = join(import.meta.dir, "../content");
    await mkdir(folder, { recursive: true });
    // "wx" refuses to write over a post that is already there.
    await writeFile(join(folder, `${slug}.md`), text, { flag: "wx" }).catch((error) => {
      throw error.code === "EEXIST" ? new Error(`content/${slug}.md already exists.`) : error;
    });
    console.log(`content/${slug}.md is ready. It stays off the site until you remove "draft: true".`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
