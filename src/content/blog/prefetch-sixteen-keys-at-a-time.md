---
title: Prefetching sixteen keys at a time
description: A lookup in a large table is mostly waiting for memory. Overlapping those waits made zstore's GET about three times faster at one million keys.
date: 2026-11-26
tags: [zig, performance, cpu]
---

The biggest single win in zstore came from changing nothing about how fast the CPU computes, and everything about when it asks for memory.

## The hypothesis

A lookup in a large table costs about 350 ns, and almost all of that is waiting for memory. Those waits are serial, because commands run one after another.

But a pipelined client hands the server the next 16 keys up front. If the server tells the CPU to start loading all of them first, the cache misses overlap. That is memory-level parallelism: pay about one miss's latency per batch instead of sixteen.

## Why a lookup is several misses

The standard table keeps `metadata[]`, `keys[]` and `values[]` as separate arrays, and keys point to separate blocks. The first three addresses all come from `hash & mask`, so one round of prefetches covers them. The key block's address is only known after `keys[idx]` arrives, so it needs a second stage.

## Experiment first

Before touching the server I tested it in a microbenchmark only: parse 16 commands, hash and prefetch stage one, prefetch stage two, then execute all 16. The variants ran interleaved, three runs each, best of five.

| workload | keys | unbatched (ns) | batched + prefetch (ns) | speedup |
|---|---|---|---|---|
| GET | 10,000 | 80-87 | 82-84 | none |
| GET | 1,000,000 | 429-485 | **150-160** | **2.8-3.1x** |
| SET | 1,000,000 | 478-533 | **188-195** | 2.5-2.8x |
| INCR | 1,000,000 | 435-457 | **148-160** | 2.9x |

The 10,000-key row is the control. That table fits in cache, so there is nothing to hide, and prefetching did nothing. The effect appears only where the theory says it should, which is why I trust it.

## The production change

Batches of 16 run in three phases:

1. Parse up to 16 commands into one flat argument array.
2. Hash each command's first key and issue the two prefetch stages.
3. Execute in the original order.

Only memory loads are reordered, never command execution. A batch of one command skips phase two, because hashing twice with nothing to overlap is pure cost. And `@prefetch` is only a hint: a wrong address is ignored by the CPU and never faults.

## On the real server

| | before (user ns/op) | after (user ns/op) | throughput |
|---|---|---|---|
| GET | 773-920 | **443-507** (-45%) | 501-591k to 577-660k rps |
| SET | 970-1067 | **540-690** (-42%) | 444-576k to 477-601k rps |

The gain on the server (-45%) is smaller than in the microbenchmark (-65%). In the real server, the kernel's TCP stack and the client processes share the CPU caches and evict the table's lines. Kernel time of roughly 600-700 ns per operation is unchanged, so total CPU per operation improves less than user CPU.

## What I took from it

- When work is **latency-bound**, faster instructions do nothing. Overlapping the latency does.
- Run the cheap experiment, 30 lines of microbenchmark, before changing the architecture. It also gave me a control that proved the cause.
- Gains measured in a microbenchmark shrink in the real system. Always measure end to end.
