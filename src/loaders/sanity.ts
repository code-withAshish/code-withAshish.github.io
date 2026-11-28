import { createClient } from '@sanity/client';
import type { Loader } from 'astro/loaders';

/** Read a variable from Astro's env (the .env file) or the real environment (CI). */
const env = (name: string): string | undefined =>
  ((import.meta.env as Record<string, string | undefined>)[name] ?? process.env[name])?.trim() || undefined;

/** True when a Sanity project is configured. Otherwise the site builds from local Markdown files. */
export const sanityEnabled = () => Boolean(env('PUBLIC_SANITY_PROJECT_ID'));

function client() {
  const apiHost = env('SANITY_API_HOST'); // only set by the offline mock (npm run sanity:mock)
  return createClient({
    projectId: env('PUBLIC_SANITY_PROJECT_ID')!,
    dataset: env('PUBLIC_SANITY_DATASET') ?? 'production',
    apiVersion: '2025-02-19',
    useCdn: false, // a build wants the latest published content, not a cached copy
    perspective: 'published', // never include unpublished drafts
    token: env('SANITY_READ_TOKEN'), // only needed if the dataset is private
    ...(apiHost ? { apiHost, useProjectHostname: false } : {}),
  });
}

// ---------- queries and mapping ----------

export const POSTS_QUERY = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
  _id, title, "slug": slug.current, description, publishedAt, updatedAt, tags, body
}`;

export const PROJECTS_QUERY = `*[_type == "project" && defined(slug.current)] | order(order asc) {
  _id, title, "slug": slug.current, summary, lang, stack, status, art, order, repo, live, body
}`;

type Doc = Record<string, any>;
type Mapped = { id: string; data: Record<string, unknown>; body: string };

export const mapPost = (d: Doc): Mapped => ({
  id: d.slug,
  data: {
    title: d.title,
    description: d.description,
    date: d.publishedAt,
    updated: d.updatedAt || undefined,
    tags: d.tags ?? [],
    draft: false, // Sanity only returns published documents
  },
  body: d.body ?? '',
});

export const mapProject = (d: Doc): Mapped => ({
  id: d.slug,
  data: {
    title: d.title,
    summary: d.summary,
    lang: d.lang,
    stack: d.stack ?? [],
    status: d.status || undefined,
    art: d.art || 'rings',
    order: d.order ?? 99,
    repo: d.repo || undefined,
    live: d.live || undefined,
  },
  body: d.body ?? '',
});

/**
 * An Astro content loader that fills a collection from Sanity. Entries get the same shape as the
 * Markdown-file loader, so pages keep using getCollection() and render() unchanged.
 */
export function sanityLoader(name: string, query: string, map: (d: Doc) => Mapped): Loader {
  return {
    name: `sanity-${name}`,
    async load({ store, parseData, renderMarkdown, generateDigest, logger }) {
      const docs: Doc[] = await client().fetch(query);
      store.clear();
      for (const doc of docs) {
        const { id, data, body } = map(doc);
        const parsed = await parseData({ id, data });
        store.set({
          id,
          data: parsed,
          body,
          rendered: await renderMarkdown(body),
          digest: generateDigest({ data, body }),
        });
      }
      logger.info(`Loaded ${docs.length} ${name} document${docs.length === 1 ? '' : 's'} from Sanity`);
    },
  };
}
