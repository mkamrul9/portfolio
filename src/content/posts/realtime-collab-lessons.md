---
title: Realtime collaboration lessons from KanbanSync
summary: Practical lessons about optimistic updates, socket event design, and keeping UX smooth under concurrency.
date: 2026-04-04
tags: Realtime, WebSocket, Frontend
---

Building realtime apps taught me that **correctness and UX must move together**.

## What Worked Well

- Event names mapped to user intent, not only backend state.
- Optimistic updates for immediate feedback.
- Server reconciliation for eventual consistency.

## Common Pitfalls

- Duplicate events causing UI jitter.
- Missing idempotency on write operations.
- Weak conflict handling in shared lists.

## My Rule

If a user can trigger an action quickly multiple times, the backend path should be idempotent and the frontend should gracefully merge updates.
