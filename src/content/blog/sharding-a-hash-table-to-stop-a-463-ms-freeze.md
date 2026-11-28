---
title: Sharding a hash table to stop a 463 ms freeze
description: Throughput benchmarks looked fine, but one client could freeze every other client for almost half a second. Splitting the keyspace into 1024 tables fixed it.
date: 2026-11-27
tags: [zig, performance, databases]
---

zstore is a single-threaded, Redis-compatible server I wrote in Zig. Its throughput numbers were good. Then I measured something different: what does *another* client feel while one client loads millions of keys?

## The problem

Zig's `std.HashMap` grows by allocating a bigger array and rehashing every entry inside one call. With one thread, no client is served while that happens.

I wrote a benchmark that inserts 4 million keys and times every insert. The pauses fall exactly at 80% of each power-of-two capacity and grow linearly with table size, at roughly 100 ns per key. Each key's block has to be dereferenced, and that is a cache miss.

| keys when it resized | 52k | 105k | 210k | 419k | 839k | 1.68M | 3.36M |
|---|---|---|---|---|---|---|---|
| pause | 1.6 ms | 4.0 | 11.8 | 31.2 | 66.6 | 150.7 | **335.0 ms** |

## What other clients feel

A second script has one connection load 3.6 million unique keys while another sends `PING` every couple of milliseconds.

| | worst `PING` | `PING`s over 10 ms | over 100 ms |
|---|---|---|---|
| zstore, before | **462.9 ms** | 5 | 3 |
| Redis 8 | 3.7 ms | 0 | 0 |

It was the one place Redis was clearly better. Redis avoids the stall with an incremental rehash: two tables, and a few buckets migrated per command.

## The options

1. Write a custom table with incremental rehash. Large and risky, because I would own probing, tombstones and iteration.
2. **Shard.** Keep the standard table, but split the keyspace into S independent tables by hash bits. Each shard grows on its own, so one rehash touches roughly 1/S of the keys.

Sharding here has nothing to do with threads. It only bounds the size of one rehash. It was about 60 lines, the existing tests still applied, and the data would tell me whether the custom table was still needed.

## The change

`Store.shards` is an array of 1024 tables, chosen by hash bits 32 to 41. One 64-bit hash now feeds three decisions, so I kept the bits disjoint: the table indexes with the low bits, fingerprints use the top 7 bits, and the shard uses the middle bits. None of them loses entropy to another.

Each insert triggers at most one shard's growth, and shards cross their thresholds at different moments.

## The result

| | before | after (1024 shards) |
|---|---|---|
| worst single insert, 4M keys | 335 ms | **about 2-3 ms** |
| worst bystander `PING` while loading 3.6M keys | 462.9 ms | **2.9 ms** (Redis: 3.7) |
| `PING`s over 10 ms | 5 | **0** |
| 1M-key `GET`, microbenchmark | 115.5 ns | 119.9 ns (+4%) |
| memory per key | unchanged | unchanged |

256 shards was indistinguishable in speed, with a worst pause of about 2 ms at 4 million keys. I kept 1024 because the pause scales with keys per shard, at roughly 0.1 ms per 1,000 keys. That works out to about 10 ms at 100 million keys with 1024 shards, and about 40 ms with 256.

A 4% cost on lookups bought back roughly 100 times on the worst-case freeze, and it brought zstore level with Redis on this test.

## What I took from it

- **Throughput can hide the worst flaw.** Only measuring another client's worst latency exposed a 463 ms stall.
- **Bound the work, not the average.** I did not make rehashing cheaper. I made each rehash small.
- **Keep hash-bit uses disjoint** whenever one hash feeds several decisions.

There was a bonus later. A key's shard never changes, so `SCAN` uses the shard number as its cursor and gets an exactly-once guarantee with no per-scan state.
