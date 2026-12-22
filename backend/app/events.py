from __future__ import annotations

import asyncio
from collections import defaultdict
from typing import AsyncIterator


class DraftEventBroker:
    """In-memory pub/sub broker for instant SSE updates per draft room."""

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[str]]] = defaultdict(set)

    async def subscribe(self, draft_id: str) -> AsyncIterator[str]:
        queue: asyncio.Queue[str] = asyncio.Queue(maxsize=16)
        self._subscribers[draft_id].add(queue)
        try:
            # Initial heartbeat so clients know the stream is live.
            yield "connected"
            while True:
                event = await queue.get()
                yield event
        finally:
            self._subscribers[draft_id].discard(queue)
            if not self._subscribers[draft_id]:
                self._subscribers.pop(draft_id, None)

    def publish(self, draft_id: str, event: str = "update") -> None:
        queues = list(self._subscribers.get(draft_id, ()))
        for queue in queues:
            try:
                queue.put_nowait(event)
            except asyncio.QueueFull:
                # Drop stale notification; client always fetches full snapshot on update.
                pass


broker = DraftEventBroker()
