import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";

export interface Page {
  /** URL path. A trailing slash means the page is written to `index.html`. */
  path: string;
  /** Omitted on the home page, which uses the site title alone. */
  title?: string;
  /** Nav section to highlight. "home" shows the full nav. */
  section?: string;
  body: string;
}

export interface Post {
  title: string;
  author: string;
  slug: string;
  html: string;
  excerpt: string;
}

type Fields = Record<string, string>;

const EXCERPT_LENGTH = 140;

/** Splits a file into its `key: value` front matter and the content below it. */
function parseFrontMatter(
  source: string,
  file: string
): { fields: Fields; content: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) throw new Error(`${file}: missing front matter`);

  const fields: Fields = {};
  for (const line of match[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    if (colon === -1)
      throw new Error(`${file}: bad front matter line: ${line}`);
    fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return { fields, content: source.slice(match[0].length).trim() };
}

function requireField(fields: Fields, name: string, file: string): string {
  const value = fields[name];
  if (!value) throw new Error(`${file}: missing "${name}" in front matter`);
  return value;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function toExcerpt(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= EXCERPT_LENGTH) return text;

  // Drop the last, possibly cut-off word and any punctuation before it.
  const cut = text.slice(0, EXCERPT_LENGTH + 1).replace(/\s\S*$/, "");
  return `${cut.replace(/[\s.,;:!?]+$/, "")}…`;
}

async function readFiles(dir: string, extension: string) {
  const names = (await readdir(dir)).filter((name) => name.endsWith(extension));
  return Promise.all(
    names.sort().map(async (name) => {
      const file = path.join(dir, name);
      return { file, ...parseFrontMatter(await readFile(file, "utf8"), file) };
    })
  );
}

export async function readPages(dir: string): Promise<Page[]> {
  const files = await readFiles(dir, ".html");
  return files.map(({ file, fields, content }) => ({
    path: requireField(fields, "path", file),
    title: fields.title,
    section: fields.section,
    body: content
  }));
}

/** Reads the posts, highest file number (newest) first. */
export async function readPosts(dir: string): Promise<Post[]> {
  const files = await readFiles(dir, ".md");
  return files.reverse().map(({ file, fields, content }) => {
    const slug = requireField(fields, "slug", file);
    if (!/^[\w-]+$/.test(slug)) {
      throw new Error(`${file}: slug may only use letters, numbers, _ and -`);
    }
    const html = marked.parse(content, { async: false });
    return {
      title: requireField(fields, "title", file),
      author: requireField(fields, "author", file),
      slug,
      html,
      excerpt: toExcerpt(html)
    };
  });
}
