import assert from "node:assert/strict";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createServer } from "../src/server.js";

export async function startTestApi(t) {
  process.env.ACCESS_TOKEN_SECRET = "temporary-test-secret";
  const db = await MongoMemoryServer.create();
  const server = createServer().listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await mongoose.disconnect();
    await db.stop();
  });
  await once(server, "listening");
  await mongoose.connect(db.getUri());

  async function api(user, method, path, body, expected = 200) {
    const multipart = body instanceof FormData;
    const headers = multipart ? {} : { "Content-Type": "application/json" };
    if (user)
      headers.Authorization =
        "Bearer " + jwt.sign({ _id: user.id }, process.env.ACCESS_TOKEN_SECRET);
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/v1" + path,
      {
        method,
        headers,
        body: multipart ? body : JSON.stringify(body),
      },
    );
    const result = await response.json();
    if (Array.isArray(expected)) {
      assert.ok(
        expected.includes(response.status),
        method + " " + path + " " + result.message,
      );
      return response.status;
    }
    assert.equal(
      response.status,
      expected,
      method + " " + path + " " + result.message,
    );
    return result.data;
  }

  api.origin = "http://127.0.0.1:" + server.address().port;
  return api;
}
