const http = require("http");
const WebSocket = require("ws");

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("GTR CITY ONLINE SERVER RUNNING");
});

const wss = new WebSocket.Server({ server });

const rooms = new Map();

wss.on("connection", (ws) => {
  let room = "PUBLIC";
  let player = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === "join") {
      room = String(msg.room || "PUBLIC");
      player = msg.player || {};

      if (!rooms.has(room)) rooms.set(room, new Set());
      rooms.get(room).add(ws);

      ws.send(JSON.stringify({ type: "joined", room }));
      broadcast(room, { type: "player-joined", player }, ws);
      return;
    }

    if (!player || !rooms.has(room)) return;

    broadcast(room, { ...msg, player }, ws);
  });

  ws.on("close", () => {
    if (!player || !rooms.has(room)) return;
    rooms.get(room).delete(ws);

    broadcast(room, {
      type: "player-left",
      id: player.id
    });

    if (rooms.get(room).size === 0) rooms.delete(room);
  });
});

function broadcast(room, data, except) {
  for (const client of rooms.get(room) || []) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  }
}

server.listen(process.env.PORT || 3000);
