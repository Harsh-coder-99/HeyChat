---
name: Replit Socket.io proxy constraint
description: WebSocket transport fails silently through Replit's reverse proxy; use polling-only for Socket.io.
---

## Rule
When running Socket.io in a Replit pnpm monorepo (frontend on one port, API on another, both behind the shared reverse proxy), WebSocket (`ws://` / `wss://`) upgrades are **not forwarded** by the proxy for backend service paths. This causes the socket to silently fail to connect even though HTTP polling works fine.

**How to apply:**
- Server: `transports: ["polling"], allowUpgrades: false`
- Client: `io(window.location.origin, { path: "/api/socket.io", transports: ["polling"], upgrade: false })`
- Confirmed working by: `curl localhost:80/api/socket.io/?EIO=4&transport=polling` → 200 with `"upgrades":[]`

**Why:** Replit's reverse proxy routes HTTP traffic by path prefix but does not proxy the HTTP → WebSocket upgrade handshake for backend services. Polling-only transport works through any plain HTTP proxy.
