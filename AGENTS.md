# AGENTS
- Cloud progress sync: localStorage stays the source of truth during play; src/game/cloudSync.ts merges it (unions/maxima) with one player_progress jsonb row per user via auth-protected server functions; the whole game save is chosen as one unit by src/game/saveSync.ts (rebirths → playtime → kills → recency), never field-merged, so gold/items cannot duplicate.
- Coach and strategy use deterministic game rules in src/game/advisor.ts. Screenshot captions use local gallery metadata.
- Rounds: round progress (points, target) lives in GameState.round and boss spawning is decided by nextMobIndex in the reducer — keeps offline simulation and live play on the same rules.
