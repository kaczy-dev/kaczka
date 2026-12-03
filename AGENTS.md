# AGENTS
- Cloud progress sync: localStorage stays the source of truth during play; src/game/cloudSync.ts merges it (unions/maxima) with one player_progress jsonb row per user via auth-protected server functions; the whole game save is chosen as one unit by src/game/saveSync.ts (rebirths → playtime → kills → recency), never field-merged, so gold/items cannot duplicate.
- AI features (coach, captions, strategy): Lovable AI Gateway calls live only in src/lib/ai/*.server.ts behind /api/* server routes and stream text to the client — keeps the API key and prompts server-side.
- Rounds: round progress (points, target) lives in GameState.round and boss spawning is decided by nextMobIndex in the reducer — keeps offline simulation and live play on the same rules.

- Coach uses the Gateway SDK Responses stream and computed item costs and rebirth projections from game helpers, so advice follows current mechanics.
