import { escapeHtml, type Page, type Post } from "./content.ts";

const SITE_TITLE = "John Alexander Ferguson's Portfolio";
const DESCRIPTION =
  "Portfolio for John Alexander Ferguson, a Software Engineer with an emphasis in Front-End Technologies";

const NAV_LINKS = [
  { section: "about", href: "/about/", label: "about", detail: "me" },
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
export function renderPage(page: Page, socialIcons: string): string {
  const title = page.title ? `${page.title} | ${SITE_TITLE}` : SITE_TITLE;
  const isHome = page.section === "home";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(DESCRIPTION)}" />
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
        <h6>full stack web developer</h6>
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
