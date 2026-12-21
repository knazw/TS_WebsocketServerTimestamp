import { WebSocket, WebSocketServer } from "ws";

const portText = process.env.PORT ?? "8080";
if (!/^\d+$/.test(portText) || Number(portText) > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535");
}

const server = new WebSocketServer({ host: "0.0.0.0", port: Number(portText) });
let counter = 0;

const timer = setInterval(() => {
  const message = JSON.stringify({ timestamp: new Date().toISOString(), counter: ++counter });
  for (const client of server.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message, (error) => {
        if (error) console.error("Failed to send message:", error);
      });
    }
  }
}, 100);

server.on("listening", () => {
  const address = server.address();
  if (address && typeof address !== "string") {
    console.log(`WebSocket server listening on ${address.address}:${address.port}`);
  }
});

server.on("connection", (client) => {
  client.on("error", (error) => console.error("WebSocket client error:", error));
});

server.on("error", (error) => {
  console.error("WebSocket server error:", error);
  clearInterval(timer);
  process.exitCode = 1;
});
