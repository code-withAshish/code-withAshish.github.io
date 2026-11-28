// Usage: npm run sanity:seed-file
// Writes sanity/seed.ndjson from your current Markdown posts and projects, ready to import:
//   npx sanity dataset import sanity/seed.ndjson production
import { writeFileSync } from 'node:fs';
import { localPosts, localProjects } from './lib/local-docs.mjs';

const docs = [...localPosts(), ...localProjects()];
const out = new URL('../sanity/seed.ndjson', import.meta.url).pathname;
writeFileSync(out, docs.map((d) => JSON.stringify(d)).join('\n') + '\n');
console.log(`Wrote ${docs.length} documents to sanity/seed.ndjson`);
