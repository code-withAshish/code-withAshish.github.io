---
title: "Post title"
description: One sentence that says what the reader will learn.
date: 2026-01-01
# updated: 2026-02-01     # optional, shown beside the date
tags: [zig, performance]  # lower-case; each tag gets its own page
draft: true               # true = visible in `npm run dev` only
---

Files whose names start with an underscore are ignored, so this one never publishes.
Copy it, or run `npm run new -- "Post title"`.

## A section

Normal Markdown works: **bold**, *italic*, [links](https://example.com), lists, tables, images.

```zig
const std = @import("std");
pub fn main() void {
    std.debug.print("hello\n", .{});
}
```

## Another section

Every `##` and `###` heading shows up in the table of contents beside the post.
Rename the file to `.mdx` if you want to use components inside a post.
