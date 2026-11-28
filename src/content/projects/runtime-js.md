---
title: RUNTIME_
summary: An interactive field manual for JavaScript. Twenty-four concepts, each with a written lesson and a hands-on lab, from values and types to the JIT.
lang: TypeScript
stack: [Next.js 16, React 19, Tailwind v4, CodeMirror 6]
status: In progress
art: waves
order: 4
---

RUNTIME_ teaches how JavaScript actually runs. Every concept has a lesson to read and a lab to poke at, arranged as a skill tree with six levels of four concepts.

## What is in it

- **Lessons** written in MDX and compiled to typed data at build time with Velite, so a lesson with a missing field fails the build.
- **Labs** that animate the call stack, the event loop, closures and promises.
- **A trace engine.** Paste your own code and watch it run. Acorn instruments it, it executes in a web worker, and CodeMirror 6 shows the trace. Both load only when someone opens the editor.
- **The Quirk vault.** Cards about surprising JavaScript behaviour, where every answer was checked against V8.
- **Optional accounts.** Progress syncs through Supabase when it is configured, and stays in local storage when it is not.

## How it is built

Every page is statically generated with the Next.js App Router. The design system lives in one CSS file with Tailwind v4 tokens. Progress, quiz answers and quirk guesses are kept in a persisted Zustand store, and the quiz is the only client island on a lesson page.
