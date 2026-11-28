# Portfolio

Personal site with a blog, built with [Astro](https://astro.build). You write posts and projects in
[Sanity](https://www.sanity.io) Studio, which is built into the site at `/studio`, and the site rebuilds when
you publish. The big name on the home page is a toy: its letters can be grabbed, and a lamp that follows
your cursor throws their shadow.

## Run it

```bash
npm install
cp .env.example .env     # then fill in the values you have (see below)
npm run dev              # site: http://localhost:4321   writing screen: http://localhost:4321/studio
npm run build            # static site in dist/
npm run preview          # serve dist/ locally
```

With no Sanity project configured the site builds from the Markdown files in `src/content`, so it always
works. Set `PUBLIC_SANITY_PROJECT_ID` and it reads from Sanity and serves the Studio at `/studio`.

## How content flows

```
yoursite.com/studio  (you write and click Publish)
   │ webhook
   ▼
GitHub Action (or Netlify / Vercel / Cloudflare deploy hook)
   │ npm run build: fetches published posts and projects from Sanity
   ▼
Static site, live about a minute after you publish
```

The site never talks to Sanity from the reader's browser. It fetches content at build time, so pages stay
static and fast. Unpublished drafts in Sanity are never included.

The Studio is one extra page, `/studio`, loaded only when you open it. It uses hash-style addresses
(`/studio/#/structure/post`), so it needs no server and works on GitHub Pages. It is disallowed in
`robots.txt` and left out of the sitemap. The cost is build time: bundling the Studio adds about 30 seconds
to every build.

## Your Sanity project

Already set up: project **Portfolio** exists with a public dataset called `production`, your content is
imported, `.env` holds the project ID, the GitHub repository variables are set, and the Studio works at
`http://localhost:4321/studio` and on the live site. The Studio only works on addresses the project allows.
`http://localhost:4321` and `https://code-withashish.github.io` are allowed. To allow another address:

```bash
npx sanity cors add https://your-site-address --credentials
```

### Rebuild the site the moment you publish

Without this the site still rebuilds every hour. To make it instant, a Sanity webhook asks GitHub to run the
deploy workflow. Use a token that can do nothing except run workflows.

1. **Create the token** at <https://github.com/settings/personal-access-tokens/new>:
   - Token name `sanity-rebuild`, any expiry up to a year.
   - *Repository access:* **Only select repositories**, then `code-withAshish.github.io`.
   - *Repository permissions:* **Actions: Read and write**. Nothing else.
   - Generate it and copy the token once. It starts with `github_pat_`.
2. **Create the webhook** at <https://www.sanity.io/manage> (open your project, then API, Webhooks, Create):

   | Field | Value |
   |---|---|
   | Name | `Rebuild site` |
   | URL | `https://api.github.com/repos/code-withAshish/code-withAshish.github.io/actions/workflows/deploy.yml/dispatches` |
   | Dataset | `production` |
   | Trigger on | Create, Update, Delete |
   | Filter | `_type in ["post", "project"]` |
   | Projection | `{ "ref": "main" }` (GitHub rejects extra fields) |
   | HTTP method | `POST` |
   | HTTP headers | `Authorization: Bearer <your token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28` |
   | Drafts | off |

   If the webhook log shows a 403, add a header `User-Agent: sanity-webhook`.
3. **Test it:** publish or edit a post in the Studio. A run called "Deploy to GitHub Pages" with the event
   `workflow_dispatch` should appear under the repository's Actions tab within seconds, and the site updates
   about a minute later.

When the token expires the webhook stops working without any warning, and the hourly rebuild quietly keeps
the site updating. Create a new token and replace the header in the webhook. On Netlify, Vercel or Cloudflare
Pages, skip the token and use the host's deploy hook URL as the webhook URL instead.

If you ever start over with a new project, import your Markdown content into it with:

```bash
npm run sanity:seed-file                                  # writes sanity/seed.ndjson
npx sanity dataset import sanity/seed.ndjson production
```

## Writing a post

Open `/studio`, choose **Post**, then **Create**. Fill in the title, click **Generate** for the URL slug,
add a description (one sentence, up to 220 characters), pick a publish date, add lower-case tags, and write
the body in Markdown. Click **Publish**. About a minute later the post is on the site.

Markdown supports headings (the `##` and `###` ones become the table of contents), code blocks with syntax
highlighting, tables, lists, links and images. Drag an image into the editor and Sanity uploads it and
inserts the link (resized to 1400px wide, in a modern format). Unpublish or delete a post and the next
rebuild removes it.

Projects work the same way: **Project** in the Studio. The order field controls where it appears on the
home page (lower first). In `npm run dev`, press `s` then Enter in the terminal to pull the latest content
without restarting.

## Local mode (no Sanity)

Leave `PUBLIC_SANITY_PROJECT_ID` empty and the site uses Markdown files:

- `npm run new -- "Title"` creates `src/content/blog/<slug>.md` as a draft. Drafts show under
  `npm run dev` and not in `npm run build`.
- Projects live in `src/content/projects/*.md`.
- Front matter fields match the Sanity fields. See `src/content/blog/_template.md`.

To try the Sanity code path with no account, run the mock in one terminal and build in another:

```bash
npm run sanity:mock
PUBLIC_SANITY_PROJECT_ID=mock SANITY_API_HOST=http://localhost:4455 npm run build
```

## Change the personal details

Everything personal is in [`src/site.ts`](src/site.ts): name, the big hero words, description, one-line intro,
links. The About section is in `src/pages/index.astro`. The contact email is not in the source: set
`PUBLIC_CONTACT_EMAIL` in `.env` (or your host's environment settings). The Contact section shows the
address only when it is set. An address on a public page will be scraped by spam bots.

## Layout

```
src/
  site.ts                 personal details
  content.config.ts       collections: Sanity loader, or local files when Sanity is not configured
  loaders/sanity.ts       fetches published documents from Sanity and renders their Markdown
  content/                local Markdown posts and projects (fallback and seed data)
  pages/                  /, /blog, /blog/<slug>, /tags/<tag>, /work/<slug>, /rss.xml, 404
  layouts/, components/   page shell, header, footer, lists
  scripts/lamp.ts         the hero: loose letters and the shadow
  scripts/cursor.ts       the lamp cursor, sparkle and sparks
  styles/global.css       colours, layout, post typography (light and dark themes)
sanity.config.ts          the Studio: which types exist and which plugins it uses
sanity.cli.ts             settings for the `sanity` command-line tool
sanity/schemas/           the Post and Project types
scripts/                  seed-file generator and the offline Sanity mock
```

Colours and fonts are tokens at the top of `src/styles/global.css`. Fonts are self-hosted through Fontsource.

## Deploy

Set `SITE_URL` to the address the site will live at. It feeds canonical URLs, the sitemap and the RSS feed.

**GitHub Pages:** push this folder to a repository, then in Settings, Pages, set the source to *GitHub
Actions*. `.github/workflows/deploy.yml` builds and publishes on every push to `main`, on a manual run, once an
hour, and when the Sanity webhook triggers it. It reads three repository variables (Settings, Secrets and
variables, Actions, Variables): `PUBLIC_SANITY_PROJECT_ID`, `PUBLIC_SANITY_DATASET` and `SITE_URL`, plus the
optional `PUBLIC_CONTACT_EMAIL`. If the site lives under a sub-path (`user.github.io/repo`), also add
`base: '/repo'` to `astro.config.mjs`, and use that sub-path wherever the Studio address appears.

**Netlify, Vercel or Cloudflare Pages:** build command `npm run build`, output directory `dist`, the same
environment variables, and a deploy hook for the Sanity webhook.
