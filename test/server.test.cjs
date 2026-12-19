const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { createInterface } = require("node:readline");
const { setTimeout: delay } = require("node:timers/promises");
const test = require("node:test");
const WebSocket = require("ws");

test("broadcasts a shared counter that advances without clients", { timeout: 5000 }, async (t) => {
  const child = spawn(process.execPath, ["dist/index.js"], {
    env: { ...process.env, PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const lines = createInterface({ input: child.stdout });
  t.after(() => lines.close());
  const [line] = await once(lines, "line");
  const match = /listening on 0\.0\.0\.0:(\d+)/.exec(line);
  assert.ok(match, `Unexpected server output: ${line}`);
  const url = `ws://127.0.0.1:${match[1]}`;

  await delay(80);
  const first = new WebSocket(url);
  const second = new WebSocket(url);
  t.after(() => first.terminate());
  t.after(() => second.terminate());
  const firstMessages = [];
  const secondMessages = [];
  first.on("message", (data) => firstMessages.push(JSON.parse(data.toString())));
  second.on("message", (data) => secondMessages.push(JSON.parse(data.toString())));
  await Promise.all([once(first, "open"), once(second, "open")]);
  await delay(150);

  assert.ok(firstMessages.length >= 2);
  assert.ok(secondMessages.length >= 2);
  assert.ok(firstMessages[0].counter > 1);
  assert.ok(Number.isFinite(Date.parse(firstMessages[0].timestamp)));
  for (let i = 1; i < firstMessages.length; i++) {
    assert.equal(firstMessages[i].counter, firstMessages[i - 1].counter + 1);
  }
  const shared = firstMessages.find((message) =>
    secondMessages.some((other) => JSON.stringify(other) === JSON.stringify(message)),
  );
  assert.ok(shared, "Both clients should receive an identical broadcast");

  first.close();
  second.close();
  await Promise.all([once(first, "close"), once(second, "close")]);
  await delay(80);
  const later = new WebSocket(url);
  t.after(() => later.terminate());
  const nextMessage = once(later, "message");
  const [data] = await nextMessage;
  assert.ok(JSON.parse(data.toString()).counter > firstMessages.at(-1).counter + 1);
});
