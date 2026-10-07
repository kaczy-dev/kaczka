# AGENTS
- Cloud progress sync: localStorage stays the source of truth during play; src/game/cloudSync.ts merges it (unions/maxima) with one player_progress jsonb row per user via auth-protected server functions — keeps offline play working and avoids losing data across devices.
