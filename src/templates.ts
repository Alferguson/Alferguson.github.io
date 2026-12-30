import { escapeHtml, type Page, type Post } from "./content.ts";
import type { CareerRecord, Highlight } from "./record.ts";

const SITE_TITLE = "John Alexander Ferguson's Portfolio";

/** Highlights shown per job before the rest are folded away. */
const VISIBLE_HIGHLIGHTS = 5;

const NAV_LINKS = [
  { section: "about", href: "/about/", label: "about", detail: "me" },
  { section: "work", href: "/work/", label: "work", detail: "history" },
  { section: "blog", href: "/blog/", label: "blog", detail: "posts" },
  { section: "contact", href: "/contact/", label: "contact", detail: "me" }
];

// Inline because browsers can skip the transition when this rule is still
// loading in the external stylesheet.
const VIEW_TRANSITION_STYLE =
  "<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>";

/**
 * The home page shows every link. On a section page, that section's link
 * becomes the page title and leads home, and the others are hidden.
 */
function renderNav(current?: string): string {
  const items = NAV_LINKS.map(({ section, href, label, detail }) => {
    const isCurrent = section === current;
    const state = isCurrent
      ? "is-current"
      : current === "home"
        ? ""
        : "is-hidden";
    return `
        <li class="nav-${section} ${state}">
          <a href="${isCurrent ? "/" : href}"${isCurrent ? ` aria-label="${label}, back to home"` : ""}>
            <h3>${label}</h3>
            <h6>${detail}</h6>
          </a>
        </li>`;
  });
  return `<nav class="site-nav">
      <ul>${items.join("")}
      </ul>
    </nav>`;
}

/** Wraps a page's body in the shared document, header, nav and footer. */
export function renderPage(
  page: Page,
  record: CareerRecord,
  socialIcons: string
): string {
  const title = page.title ? `${page.title} | ${SITE_TITLE}` : SITE_TITLE;
  const isHome = page.section === "home";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(record.summary)}" />
    <link rel="icon" href="/favicon.ico" />
    ${VIEW_TRANSITION_STYLE}
    <link rel="stylesheet" href="/styles.css" />
    <script type="module" src="/main.js"></script>
  </head>
  <body>
    <div class="layout">
    <header class="site-header${isHome ? "" : " is-hidden"}">
      <div class="site-title">
        <h3>John (Alex)ander Ferguson</h3>
        <h6>${escapeHtml(record.role.toLowerCase())}</h6>
      </div>
      ${socialIcons}
    </header>
    ${renderNav(page.section)}
    <main>
${page.body}
    </main>
    <footer>
      © <current-year>${new Date().getFullYear()}</current-year>, Built with HTML, CSS and TypeScript
    </footer>
    </div>
  </body>
</html>
`;
}

function renderHighlight({ what, impact }: Highlight): string {
  const sentences = impact ? `${what}. ${impact}.` : `${what}.`;
  return `<li>${escapeHtml(sentences)}</li>`;
}

function renderHighlights(highlights: Highlight[]): string {
  const visible = highlights.slice(0, VISIBLE_HIGHLIGHTS);
  const rest = highlights.slice(VISIBLE_HIGHLIGHTS);
  const more = rest.length
    ? `<details>
        <summary>${rest.length} more</summary>
        <ul>${rest.map(renderHighlight).join("")}</ul>
      </details>`
    : "";
  return `<ul>${visible.map(renderHighlight).join("")}</ul>${more}`;
}

/** Turns "2021-07" into "July 2021". */
function formatMonth(date: string): string {
  if (date === "present") return "Present";
  return new Date(`${date}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
}

export function workPage(record: CareerRecord): Page {
  const jobs = record.jobs.map(
    (job) => `
    <article>
      <h3>${escapeHtml(job.org)}</h3>
      <p class="work-meta">${escapeHtml(job.title)}<br />${formatMonth(job.start)} - ${formatMonth(job.end)}, ${escapeHtml(job.location)}</p>
      ${renderHighlights(job.highlights)}
    </article>`
  );
  const projects = record.projects.map((project) => {
    const name = escapeHtml(project.name);
    return `
    <article>
      <h3>${project.url ? `<a href="${escapeHtml(project.url)}">${name}</a>` : name}</h3>
      <p class="work-meta">${escapeHtml(project.oneLiner)}<br />${escapeHtml(project.org)}</p>
      ${renderHighlights(project.highlights)}
    </article>`;
  });
  const skills = record.skills.map(
    ({ group, items }) =>
      `<dt>${escapeHtml(group)}</dt><dd>${escapeHtml(items.join(", "))}</dd>`
  );
  const education = record.education.map(
    (line) => `<li>${escapeHtml(line)}</li>`
  );

  return {
    path: "/work/",
    title: "Work",
    section: "work",
    body: `<section class="page-section work">
  <h1>${escapeHtml(record.role)}</h1>
  <p>${escapeHtml(record.summary)}</p>
  <h2>Experience</h2>${jobs.join("")}
  <h2>Projects</h2>${projects.join("")}
  <h2>Skills</h2>
  <dl>${skills.join("")}</dl>
  <h2>Education</h2>
  <ul>${education.join("")}</ul>
</section>`
  };
}

export function blogIndexPage(posts: Post[]): Page {
  const items = posts.map(
    (post) => `
    <li>
      <article>
        <h3><a class="post-link" href="/blog/${post.slug}/">${escapeHtml(post.title)}</a></h3>
        <p class="post-excerpt">${escapeHtml(post.excerpt)}</p>
        <a class="zune-square" href="/blog/${post.slug}/">read this post &rarr;</a>
      </article>
      <hr />
    </li>`
  );
  return {
    path: "/blog/",
    title: "Blog",
    section: "blog",
    body: `<section class="page-section">
  <ul class="post-list">${items.join("")}
  </ul>
</section>`
  };
}

export function postPage(post: Post): Page {
  return {
    path: `/blog/${post.slug}/`,
    title: post.title,
    section: "blog",
    body: `<article class="page-section post">
  <h1>${escapeHtml(post.title)}</h1>
  <p>Posted by author ${escapeHtml(post.author)}</p>
  ${post.html}
  <a class="zune-square back-link" href="/blog/">&larr; back to blog</a>
</article>`
  };
}
