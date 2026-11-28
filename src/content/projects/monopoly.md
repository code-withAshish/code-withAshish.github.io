---
title: monopoly
summary: Monopoly in the terminal. A pure rules engine, computer players, a game room and a ratatui interface, split into five Rust crates.
lang: Rust
stack: [Rust, Tokio, ratatui, crossterm]
status: Active
art: dots
order: 3
---

A playable Monopoly with a terminal interface, built as a Rust workspace where each crate has one job.

```text
monopoly [OPTIONS]
  --name NAME     a human player; repeat for hot-seat play (default: You)
  --bots N        how many computer players to add (default: 3)
  --kind KIND     bot strength: heuristic (default) or random
```

## The crates

| Crate | Job |
|---|---|
| `engine` | The rules: board, cards, auctions, building, debt, trading. No UI, no async, no networking. |
| `bots` | A random player, a heuristic player, a game runner for simulations, and a checker for the engine's invariants. |
| `room` | One Tokio task owns the game state. Screens and bots talk to it through channels. |
| `tui` | Drawing only. Every function is a pure function of the game state, so it can be tested at a fixed screen size. |
| `monopoly` | The binary: command-line options and the terminal event loop. |

## Design decisions

- **The engine is pure.** Because it has no I/O, the same code runs in the terminal game, in bot simulations and in tests.
- **No locks.** The room handles one message at a time. Sessions send requests over `mpsc`, get answers over `oneshot`, and hear about every change over `broadcast`. A late joiner reads the latest snapshot from a `watch` channel.
- **The interface is an update function.** The event loop waits on keyboard input, room updates and a timer with `tokio::select!`. Each becomes a message for a pure `update` function that may return commands for the room.
- **Simulations check the rules.** Bots play full games and an invariants checker looks for states the rules should never allow, which finds engine bugs faster than hand-written cases.
- **Debug builds stay usable.** Only the engine and bots are optimised in dev builds, so simulations run several times faster while the UI crates still compile quickly.
