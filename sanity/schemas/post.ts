import { defineField, defineType } from 'sanity';

export const post = defineType({
  name: 'post',
  title: 'Post',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'URL slug',
      type: 'slug',
      description: 'The address of the post: /blog/<slug>/. Click Generate, then leave it alone once published.',
      options: { source: 'title', maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
      description: 'One sentence that says what the reader will learn. Shown under the title and in link previews.',
      validation: (r) => r.required().max(220),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publish date',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({ name: 'updatedAt', title: 'Updated on', type: 'datetime', description: 'Optional. Shown beside the date.' }),
    defineField({
      name: 'tags',
      title: 'Tags',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      description: 'Lower-case. Each tag gets its own page.',
      validation: (r) =>
        r.custom((tags: string[] | undefined) =>
          !tags || tags.every((t) => t === t.toLowerCase()) ? true : 'Use lower-case tags',
        ),
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'markdown',
      description: 'Drag an image into the editor to upload it.',
      // Sanity's image pipeline resizes and converts on the fly; 1400px stays sharp on wide screens.
      options: { imageUrl: (asset: { url: string }) => `${asset.url}?w=1400&auto=format` },
      validation: (r) => r.required(),
    }),
  ],
  orderings: [{ title: 'Newest first', name: 'dateDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'publishedAt' } },
});
