// Reads the Markdown files in src/content and turns them into Sanity-shaped documents.
// Used to seed a new Sanity dataset and by the offline mock server.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';

const root = new URL('../../', import.meta.url).pathname;

function readDir(dir) {
  const base = join(root, 'src/content', dir);
  return readdirSync(base)
    .filter((f) => /\.mdx?$/.test(f) && !f.startsWith('_'))
    .map((f) => {
      const { data, content } = matter(readFileSync(join(base, f), 'utf8'));
      return { slug: f.replace(/\.mdx?$/, ''), data, body: content.replace(/^\n+/, '') };
    });
}

const iso = (d) => (d ? new Date(d).toISOString() : undefined);
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export function localPosts() {
  return readDir('blog').map(({ slug, data, body }) =>
    clean({
      _id: `${data.draft ? 'drafts.' : ''}post-${slug}`,
      _type: 'post',
      title: data.title,
      slug: { _type: 'slug', current: slug },
      description: data.description,
      publishedAt: iso(data.date),
      updatedAt: iso(data.updated),
      tags: data.tags ?? [],
      body,
    }),
  );
}

export function localProjects() {
  return readDir('projects').map(({ slug, data, body }) =>
    clean({
      _id: `project-${slug}`,
      _type: 'project',
      title: data.title,
      slug: { _type: 'slug', current: slug },
      summary: data.summary,
      lang: data.lang,
      stack: data.stack ?? [],
      status: data.status,
      art: data.art ?? 'rings',
      order: data.order ?? 99,
      repo: data.repo,
      live: data.live,
      body,
    }),
  );
}
