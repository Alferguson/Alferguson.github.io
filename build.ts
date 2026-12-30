// Builds the site into dist/. Pass --serve to also start a local server.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import * as esbuild from "esbuild";
import { readPages, readPosts, type Page } from "./src/content.ts";
import { readCareerRecord, type CareerRecord } from "./src/record.ts";
import {
  blogIndexPage,
  postPage,
  renderPage,
  workPage
} from "./src/templates.ts";

const root = import.meta.dirname;
const dist = path.join(root, "dist");
const serve = process.argv.includes("--serve");

async function writePage(
  page: Page,
  record: CareerRecord,
  socialIcons: string
): Promise<void> {
  const name = page.path.endsWith("/") ? `${page.path}index.html` : page.path;
  const file = path.join(dist, name);
  await mkdir(path.dirname(file), { recursive: true });
  // "wx" fails the build if two pages claim the same path.
  await writeFile(file, renderPage(page, record, socialIcons), { flag: "wx" });
}

await rm(dist, { recursive: true, force: true });
await cp(path.join(root, "static"), dist, { recursive: true });

const [pages, posts, record, socialIcons] = await Promise.all([
  readPages(path.join(root, "src/pages")),
  readPosts(path.join(root, "src/posts")),
  readCareerRecord(root),
  readFile(path.join(root, "src/social-icons.html"), "utf8")
]);
const allPages = [
  ...pages,
  workPage(record),
  blogIndexPage(posts),
  ...posts.map(postPage)
];
await Promise.all(allPages.map((page) => writePage(page, record, socialIcons)));

const options: esbuild.BuildOptions = {
  absWorkingDir: root,
  entryPoints: { main: "src/main.ts", styles: "src/styles/main.css" },
  outdir: dist,
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: !serve,
  sourcemap: serve,
  external: ["/fonts/*"],
  logLevel: "warning"
};

if (serve) {
  const context = await esbuild.context(options);
  await context.rebuild();
  const { port } = await context.serve({
    host: "127.0.0.1",
    port: 8000,
    servedir: dist,
    fallback: path.join(dist, "404.html")
  });
  console.log(`Serving http://localhost:${port}`);
} else {
  await esbuild.build(options);
  console.log(`Built ${allPages.length} pages into dist/`);
}
