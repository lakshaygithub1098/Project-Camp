import mongoose from "mongoose";
import { createAdapter } from "@socket.io/mongo-adapter";
import { createServer } from "../src/server.js";
import app from "../src/app.js";

// This module runs once per warm Vercel instance, not once per request.
await mongoose.connect(process.env.MONGO_URI, { maxPoolSize: 8 });
const events = mongoose.connection.db.collection("projectcamp_socket_events");
await events.createIndex({ createdAt: 1 }, { expireAfterSeconds: 120 });
const server = createServer();
app.get("io").adapter(createAdapter(events, { addCreatedAtField: true }));

export default server;
