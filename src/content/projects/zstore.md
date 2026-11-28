---
title: zstore
summary: A Redis-compatible in-memory key-value server written in Zig 0.16. It speaks RESP2, so redis-cli, redis-benchmark and ordinary client libraries work against it.
lang: Zig
stack: [Zig 0.16, epoll, RESP2, Append-only file]
status: Active
art: bars
order: 1
---

zstore started as a way to learn what a database does between the socket and the disk. It is a single-threaded, epoll-driven server that keeps strings, lists and hashes in memory and can persist them to an append-only file.

```bash
zig build --release=fast                       # -> zig-out/bin/zstore
./zig-out/bin/zstore --port 6380 --aof data.aof
redis-cli -p 6380 SET greeting hello
```

## What it does

- **Types and commands:** strings, lists and hashes, with `SET` options (`NX XX EX PX EXAT PXAT KEEPTTL`), counters, `SCAN`, TTL commands, `AUTH`, `INFO` and more.
- **Persistence:** an append-only file with `always`, `everysec` or `no` fsync. A torn final record is repaired on startup. If the disk fails, `everysec` and `no` refuse writes with `-MISCONF` and resume when the disk recovers.
- **AOF rewrite:** `BGREWRITEAOF` compacts the log in a forked child while the server keeps serving, then renames the new file into place atomically.
- **Expiry:** lazy on access, plus time-sliced active expiry.
- **Safety limits:** reply and query buffer caps, stall and idle timeouts, a connection limit clamped to the fd limit, and an optional password with a brute-force cut-off.
- **Memory:** one allocation per key, with idle-time return of freed memory to the operating system.

## The optimisation log

Every performance change is written up with the problem, the evidence, the result and the decision, including the experiments that failed. A few headline results:

| Change | Result |
|---|---|
| Batch prefetch: parse 16 commands, prefetch their keys, then execute | `GET` at 1M keys from 429-485 ns to 150-160 ns |
| Pointer-keyed table, one block per key | 3-byte values from 190 to 86 bytes per key |
| 1024 shards | Worst single insert from 335 ms to about 3 ms |
| AOF rewrite with `fork` | 1M keys rewritten in 0.32 s, worst client latency 5.4 ms |

Two posts cover the most interesting entries: [prefetching](/blog/prefetch-sixteen-keys-at-a-time/) and [sharding the keyspace](/blog/sharding-a-hash-table-to-stop-a-463-ms-freeze/).

## Testing

`zig build test` runs 39 unit tests. Separate Python scripts run protocol checks and resource-limit checks against a live server, and a bug-fix log records ten bugs found in a full review, each with a regression test that was also run against the old build to prove the bug was real.
