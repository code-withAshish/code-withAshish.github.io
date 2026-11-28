---
title: lumen
summary: A small MCP server in Rust that exposes tools to AI assistants over stdio. A starting point for building real ones.
lang: Rust
stack: [Rust, rmcp, Tokio]
status: Early
art: rings
order: 5
---

Lumen is a minimal Model Context Protocol server. It uses the `rmcp` crate and talks over stdio, so any MCP client can launch it as a subprocess.

It exposes two tools, `echo` and `add`, defined as ordinary async methods with a `#[tool]` attribute. The input types derive `JsonSchema`, so the tool's argument schema is generated from the Rust struct rather than written by hand.

```rust
#[tool(description = "Add two numbers")]
async fn add(&self, Parameters(AddRequest { a, b }): Parameters<AddRequest>) -> String {
    (a + b).to_string()
}
```

One detail worth remembering: stdout carries the protocol, so anything the server wants to log has to go to stderr.
