# John Alexander Ferguson's portfolio

Personal portfolio and blog at https://alferguson.github.io/. Static HTML, CSS and TypeScript with no framework. The look is based on the Zune HD and Microsoft's Metro design language.

## Commands

- `npm run dev`: serves http://localhost:8000 and rebuilds on save. Refresh the browser yourself.
- `npm run build`: type checks, then writes the site to `dist/`
- `npm run format`: Prettier

There are no automated tests. Check changes with a build and a look in the browser, at desktop width and below the 767px mobile breakpoint.

## Deployment

A push to `master` runs `.github/workflows/deploy.yml`, which **publishes the live site**. Push there only when asked. The workflow needs the repo's Pages source set to "GitHub Actions".

## How it fits together

- `build.ts` turns `src/` into static pages. `src/content.ts` reads the content files and `src/templates.ts` holds the shared document, header, nav and footer.
- Node runs the `.ts` files directly by stripping types, so imports include the `.ts` extension, and enums and other syntax that emits code are off limits.
- The home page is intentionally empty: the nav is the home page. On a section page, the current nav link becomes the large title in the corner and leads back home, and the header and other links are hidden.
- Page animations are cross-document view transitions, styled in `src/styles/transitions.css`. The `@view-transition` opt-in is inline in `src/templates.ts`, because transitions are skipped at random when it is in the external stylesheet. Each nav link needs a unique `view-transition-name`.

## Career data

`portfolio.json` and `brag/entries/*.md` are the master record for the site, the resume and LinkedIn. Change facts there first. The Work page, header tagline and meta description are generated from them by `src/record.ts`; `src/pages/about.html` is hand-written, so check it still agrees.

- The format belongs to the `ai-era-job-kit` plugin, whose scripts read the same files. Extra fields such as `skills` and `location` are only for the site.
- To add an accomplishment, write a `### ` entry in `brag/entries/YYYY-MM-DD.md` with `status: curated`, then link it from a job's `highlights` as `brag/entries/<file>#<slug of the heading>`. Entries for a project instead need a `Portfolio artifact` line with its name.
- The first 5 highlights of a job are visible and the rest are folded, so put the strongest first.
- This repo is public. Keep out phone numbers, client names, employers' internal metrics and performance ratings. Never invent a number.

## Adding things

- **Page:** add `src/pages/<name>.html` with `title` and `path` front matter. Give `path` a trailing slash, and set `section` to the nav section it belongs to.
- **Nav section:** add it to `NAV_LINKS` in `src/templates.ts`, then add a `.nav-<section>` position in `nav.css` and transition name in `transitions.css`.
- **Blog post:** add `src/posts/NN-some-title.md` with `title`, `author` and `slug` front matter. It is published at `/blog/<slug>/`, and higher numbers are listed first.
- **Web component:** add `src/components/<name>.ts` and import it in `src/main.ts`.

## Conventions

- All content must be in the built HTML and readable without JS. Web components enhance markup that is already there, and use light DOM so the global styles apply.
- Reusable pieces with no behaviour are CSS classes, such as `zune-square`.
- Existing URLs stay the same.
- `static/fonts/` holds more fonts than the site uses, kept on purpose for future use. To use one, add an `@font-face` rule in `src/styles/base.css`.
- The hand-written site copy is John's own casual, first-person voice. Leave its wording alone unless asked to change it.
