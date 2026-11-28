---
title: My first benchmark was wrong
description: zstore looked 10-35% slower than Redis when pipelined. The same unchanged binary measured 445k ops/s in one run and 793k in the next.
date: 2026-11-25
tags: [performance, benchmarking, lessons]
---

My first comparison between zstore and Redis said zstore ran at 65-90% of Redis's speed when pipelined. I nearly started optimising to close that gap. Then I ran the same unchanged binary twice and got **445,000 ops/s** one time and **793,000 ops/s** the next.

The gap was noise.

## Redoing it properly

With the median of five runs, the picture reversed:

| 5-run median, ops/s | zstore | Redis 8.0.5 |
|---|---|---|
| P1 SET / GET | 41,416 / 42,132 | 37,189 / 36,219 |
| P16 SET / GET | 591,366 / 641,437 | 417,362 / 607,903 |
| P16 INCR / LPUSH | 586,854 / 563,698 | 581,734 / 528,541 |
| P16 LPOP / HSET | 537,924 / 544,959 | 501,756 / 582,072 |

On this machine zstore was level with Redis or ahead on most rows, not behind.

## The rules I wrote down afterwards

- On a noisy machine, a single benchmark run is an anecdote.
- Interleave the variants you compare, and use the median of several runs.
- Never announce a gap before checking that the measurement can even see the thing you are measuring.

Every later entry in the project's log follows those rules, and a few of them caught mistakes of mine. Inlining a debug-logging call in the hot loop, for example, cost 1-10%, even though I had assumed it was free when switched off. A test that passed first time proved nothing until I made it fail on purpose.
