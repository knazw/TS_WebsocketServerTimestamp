# WebSocket timestamp server

Install dependencies and start the server:

```sh
npm install
npm run build
npm start
```

Connect a WebSocket client to `ws://localhost:8080`. Set the `PORT`
environment variable to use another port (0 selects an available port).
Every 10 ms the server broadcasts JSON, for example:

```json
{"timestamp":"2026-01-01T12:00:00.000Z","counter":42}
```

The timestamp is UTC in ISO 8601 format. The counter starts at 1 on the
first tick after startup, advances even when no clients are connected, and
is shared by all clients. Timers are best-effort: actual delivery can be
delayed by the event loop or network.

Run `npm test` to build and exercise the server.
