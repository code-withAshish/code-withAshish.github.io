import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { POSTS_QUERY, PROJECTS_QUERY, mapPost, mapProject, sanityEnabled, sanityLoader } from './loaders/sanity';

// Content comes from Sanity when SANITY_PROJECT_ID is set. Without it, the site builds from the
// Markdown files in src/content, so nothing breaks before Sanity is connected.
// Files starting with "_" (like _template.md) are ignored in local mode.
const fromSanity = sanityEnabled();

const blog = defineCollection({
  loader: fromSanity
    ? sanityLoader('post', POSTS_QUERY, mapPost)
    : glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(220),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // Local mode only: drafts show in `npm run dev` but not in `npm run build`.
    // With Sanity, unpublished documents are simply not returned.
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: fromSanity
    ? sanityLoader('project', PROJECTS_QUERY, mapProject)
    : glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    lang: z.string(),
    stack: z.array(z.string()).default([]),
    status: z.string().optional(),
    art: z.enum(['waves', 'bars', 'dots', 'steps', 'rings']).default('rings'),
    order: z.number().default(99),
    repo: z.string().url().optional(),
    live: z.string().url().optional(),
  }),
});

export const collections = { blog, projects };
