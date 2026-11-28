// Usage: npm run sanity:mock
// A tiny stand-in for Sanity's query API, serving your local Markdown files in Sanity's shape.
// It lets you test the Sanity loader with no account:
//   SANITY_PROJECT_ID=mock SANITY_API_HOST=http://localhost:4455 npm run build
import { createServer } from 'node:http';
import { localPosts, localProjects } from './lib/local-docs.mjs';

const port = Number(process.env.PORT ?? 4455);
const flat = (d) => ({ ...d, slug: d.slug.current });

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const query = url.searchParams.get('query') ?? '';
  let result = [];
  if (query.includes('_type == "post"')) result = localPosts().filter((d) => !d._id.startsWith('drafts.')).map(flat);
  else if (query.includes('_type == "project"')) result = localProjects().map(flat);
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ms: 1, query, result }));
}).listen(port, () => console.log(`Mock Sanity on http://localhost:${port}`));
