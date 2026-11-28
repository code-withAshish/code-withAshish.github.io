---
title: vajra
summary: A reverse proxy written in Go for educational purposes. Early stage, built up one piece at a time.
lang: Go
stack: [Go, net/http]
status: Early
art: steps
order: 2
repo: https://github.com/code-withAshish/vajra
---

Vajra is a learning project: a reverse proxy built from the standard library so every moving part is visible.

## Where it is today

The server runs on `net/http` with 15-second read and write timeouts, and requests pass through a composable middleware pipeline before reaching the handler. Middleware composition is the first piece in place:

```go
type Middleware func(http.Handler) http.Handler

func Chain(middlewares ...Middleware) Middleware {
	return func(finalHandler http.Handler) http.Handler {
		// Wrap them in reverse order so they execute in the order listed
		for i := len(middlewares) - 1; i >= 0; i-- {
			finalHandler = middlewares[i](finalHandler)
		}
		return finalHandler
	}
}
```

`Logger` is the first middleware: it times each request and logs the method, path and duration. A small `config` package holds the proxy's name and port.

## What comes next

Forwarding requests to upstream servers, then load balancing, health checks and connection handling. Each step will get its own write-up here as it lands.
