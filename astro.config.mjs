import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import sitemap from '@astrojs/sitemap';

// Settings come from .env locally and from the environment in CI.
const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };

// Set SITE_URL when you deploy (e.g. https://yourname.dev). It feeds the canonical
// URLs, the sitemap and the RSS feed.
const site = env.SITE_URL || 'https://code-withashish.github.io';

const projectId = env.PUBLIC_SANITY_PROJECT_ID;
const dataset = env.PUBLIC_SANITY_DATASET || 'production';

export default defineConfig({
  site,
  integrations: [
    mdx(),
    sitemap({ filter: (page) => !page.includes('/studio') }),
    // With a Sanity project configured, the Studio (your writing screen) is embedded at /studio.
    // 'hash' routing keeps it a single static page, so no server is needed (works on GitHub Pages).
    ...(projectId
      ? [react(), sanity({ projectId, dataset, useCdn: false, studioBasePath: '/studio', studioRouterHistory: 'hash' })]
      : []),
  ],
  markdown: {
    // Code blocks ship both themes; global.css picks one to match the page theme.
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    },
  },
});
