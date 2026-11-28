// Usage: npm run new -- "Title of the post"
import { writeFileSync, existsSync } from 'node:fs';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Give the post a title:  npm run new -- "My title"');
  process.exit(1);
}
const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const file = `src/content/blog/${slug}.md`;
if (existsSync(file)) {
  console.error(`${file} already exists.`);
  process.exit(1);
}
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  file,
  `---
title: ${JSON.stringify(title)}
description: One sentence that says what the reader will learn.
date: ${today}
tags: []
draft: true
---

Start writing here.
`,
);
console.log(`Created ${file}  (draft: true, so it only shows in \`npm run dev\`)`);
