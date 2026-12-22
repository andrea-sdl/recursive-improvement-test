// Starts a post:  bun run new "My first post"
//
// Writes content/my-first-post.md as a draft, with today's date and a look.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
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
export function starter(title, date) {
  const slug = slugOf(title);
  if (!slug) throw new Error("The title needs some letters from a to z or numbers, because the address is made from it.");
  // Text in JSON quotes is valid YAML, whatever is in the title.
  const text = `---\ntitle: ${JSON.stringify(title)}\ndescription:\ndate: ${date}\ntopics: []\ndesign: ${designFor(slug)}\npalette: ${paletteFor(slug)}\ndraft: true\n---\n\n`;
  parsePost(slug, text);
  return { slug, text };
}

if (import.meta.main) {
  try {
    const title = process.argv.slice(2).join(" ").trim();
    if (!title) throw new Error('Give the post a title:  bun run new "My first post"');
    const { slug, text } = starter(title, Temporal.Now.plainDateISO().toString());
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
