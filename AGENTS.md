# AGENTS
- Cloud progress sync: localStorage stays the source of truth during play; src/game/cloudSync.ts merges it (unions/maxima) with one player_progress jsonb row per user via auth-protected server functions — keeps offline play working and avoids losing data across devices.
- AI coach: Lovable AI Gateway calls live only in src/lib/ai/*.server.ts behind the /api/coach server route and stream text to the client — keeps the API key and prompts server-side.
- Rounds: round progress (points, target) lives in GameState.round and boss spawning is decided by nextMobIndex in the reducer — keeps offline simulation and live play on the same rules.
- AI captions: screenshot captions stream from src/lib/ai/caption.server.ts behind /api/caption; images stay in localStorage and are sent only when the player asks for a caption.
