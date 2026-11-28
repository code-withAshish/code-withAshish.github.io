import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { markdownSchema } from 'sanity-plugin-markdown';
import { schemaTypes } from './sanity/schemas';

// This config is read in two places: in the browser, where Astro embeds the Studio at /studio,
// and in Node, by the `sanity` command-line tool. So read env vars from either place.
const env = (name: string): string | undefined =>
  (import.meta as any).env?.[name] ?? (typeof process !== 'undefined' ? process.env?.[name] : undefined);

export default defineConfig({
  name: 'portfolio',
  title: 'Portfolio',
  projectId: env('PUBLIC_SANITY_PROJECT_ID') || 'unset-project-id',
  dataset: env('PUBLIC_SANITY_DATASET') || 'production',
  basePath: '/studio',
  plugins: [structureTool(), markdownSchema()],
  schema: { types: schemaTypes },
});
