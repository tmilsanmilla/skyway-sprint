# Skyway Sprint on Pixel Pulse

The full game runs at `/games/skyway-sprint`. Generate it from this checkout with Node 24 after npm ci.

```
node portal/build.mjs /path/to/pixel-pulse-websites/games/skyway-sprint
node neon/portal/generate.mjs --check
```

The generator checks the native page hash before substituting the account and transport adapters. Review line boundaries when upgrading the game. The Pixel directory also contains the independent Classic practice entry. Preserve it. The output includes the game’s own sound assets and license. Only the optional music-language activity frames the official external player.

## Player and account data

The browser sends private requests only to its Pixel origin. The original Skyway service accepts a fixed, production-only HTTPS workload and short Pixel proof over the same payload. It uses the existing server database role. Each call resolves the original user and current credential generation, checks access and binds the transaction to a one-use receipt. Public and native entry points cannot call the dispatcher. Browser tabs cannot select an identity, a device or a database routine outside the reviewed game commands. The original verified password or Google identity and fresh Pixel confirmation are required to link an unconnected player.

The service retains the original game’s score, inventory and matchmaking rules. Duels use the original server snapshots and their serialized refresh queue. The native-only realtime hint channel is omitted. The game’s own server validates pending solo results against their original nonces. Only an explicitly exported device copy can cross origins. The export page makes no network requests with game data. Settings, scores and inventory already stored in Neon need no browser copy.

## Local checks

Use a private PostgreSQL 17+ installation for the SQL cases. The helper starts a disposable socket-only cluster with fictional players. It does not accept a database connection string.

```
SKYWAY_TEST_PG_BIN=/path/to/postgresql/bin node --test neon/portal/runtime.test.mjs
```

The migration in `neon/skyway-portal.sql` checks its original database, runtime, grants and game signatures. It installs the private dispatcher and receipt ledger atomically. The native admission branch is preserved. Updated game commands need a coordinated server and Pixel release. Keep the native identity store and the service available even after public game navigation has moved.
