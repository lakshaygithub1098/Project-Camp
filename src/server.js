import { createServer as createHttpServer } from "node:http";
import { Server } from "socket.io";
import app, { allowedOrigins } from "./app.js";
import { setupChat } from "./chat.js";

export function createServer() {
  // Express routes and Socket.IO share one port.
  const server = createHttpServer(app);
  const io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true },
  });
  app.set("io", io);
  setupChat(io);
  return server;
}
