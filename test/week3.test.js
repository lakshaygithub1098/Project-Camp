import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import { io } from "socket.io-client";
import { startTestApi } from "../test-support/api.js";
import { User } from "../src/models/user.models.js";
import { Message } from "../src/models/message.models.js";

test("Week 3 project chat", { timeout: 25000 }, async (t) => {
  const api = await startTestApi(t);
  const [owner, member, outsider] = await User.create(
    ["owner", "member", "outsider"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "test-only",
    })),
  );
  const project = await api(owner, "POST", "/projects", { name: "Chat" }, 201);
  const other = await api(
    outsider,
    "POST",
    "/projects",
    { name: "Other" },
    201,
  );
  const root = "/projects/" + project._id;
  const path = root + "/messages";
  await api(
    owner,
    "POST",
    root + "/members",
    { email: member.email, role: "member" },
    201,
  );

  const clients = [];
  function open(user, projectId = project._id, expiresIn = "10m") {
    const token =
      user &&
      jwt.sign({ _id: user.id }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn,
      });
    const socket = io(api.origin, {
      auth: { token, projectId },
      forceNew: true,
      reconnection: false,
    });
    clients.push(socket);
    return socket;
  }
  t.after(() => clients.forEach((socket) => socket.disconnect()));
  const wait = (socket, event) =>
    once(socket, event, { signal: AbortSignal.timeout(4000) });

  await t.test("reject missing, expired and nonmember logins", async () => {
    for (const socket of [
      open(null),
      open(owner, project._id, "-1h"),
      open(outsider),
    ]) {
      await wait(socket, "connect_error");
      assert.equal(socket.connected, false);
    }
    await api(outsider, "GET", path, undefined, 403);
    await api(outsider, "POST", path, { content: "Forbidden" }, 403);
    await api(owner, "GET", path + "?before=bad", undefined, 400);
    for (const content of [" ", false, "a".repeat(2001)]) {
      await api(member, "POST", path, { content }, 400);
    }
  });

  await t.test(
    "an open chat stops receiving events when its login expires",
    async () => {
      const temporary = open(member, project._id, "2s");
      await wait(temporary, "connect");
      const expired = wait(temporary, "session:expired");
      const closed = wait(temporary, "disconnect");
      await Promise.all([expired, closed]);
      assert.equal(temporary.connected, false);
    },
  );

  const alice = open(owner);
  const bob = open(member);
  const otherChat = open(outsider, other._id);
  await Promise.all(
    [alice, bob, otherChat].map((socket) => wait(socket, "connect")),
  );
  const leaked = [];
  otherChat.onAny((event, data) => {
    // This room can receive its own presence list, but no other project's users.
    if (
      event === "presence:update" &&
      data.length === 1 &&
      data[0].userId === outsider.id
    )
      return;
    leaked.push(event);
  });

  await t.test(
    "two live clients get the saved message with verified sender",
    async () => {
      const deliveries = Promise.all([
        wait(alice, "message:new"),
        wait(bob, "message:new"),
      ]);
      const row = await api(
        member,
        "POST",
        path,
        { content: " Hello ", sender: owner.id },
        201,
      );
      for (const [received] of await deliveries) {
        assert.equal(received._id, row._id);
        assert.equal(received.sender._id, member.id);
        assert.equal(received.content, "Hello");
        assert.equal(received.sender.email, undefined);
      }
      assert.deepEqual(await api(owner, "GET", path), [row]);
      await api(owner, "DELETE", path + "/" + row._id, undefined, 404);
      const deleted = Promise.all([
        wait(alice, "message:deleted"),
        wait(bob, "message:deleted"),
      ]);
      await api(member, "DELETE", path + "/" + row._id);
      assert.deepEqual(await deleted, [[row._id], [row._id]]);
      assert.deepEqual(await api(member, "GET", path), []);
    },
  );

  await t.test("members can send files with or without a caption", async () => {
    const form = new FormData();
    form.append("attachments", new Blob(["hello"]), "hello.txt");
    await api(outsider, "POST", path, form, 403);
    for (const caption of ["", "Meeting notes"]) {
      form.set("content", caption);
      const delivery = wait(alice, "message:new");
      const sent = await api(member, "POST", path, form, 201);
      const [live] = await delivery;
      assert.equal(live.content, caption);
      assert.equal(live.attachments[0].name, "hello.txt");
      assert.deepEqual(await api(owner, "GET", path), [sent]);
      const url = api.origin + "/images/" + sent.attachments[0].localFile;
      assert.equal(await (await fetch(url)).text(), "hello");
      await api(owner, "DELETE", path + "/" + sent._id, undefined, 404);
      await api(member, "DELETE", path + "/" + sent._id);
      assert.equal((await fetch(url)).status, 404);
    }
    form.append("attachments", new Blob([new Uint8Array(4 * 1024 * 1024)]), "big.txt");
    await api(member, "POST", path, form, 400);
  });

  await t.test(
    "reconnect and read older messages without duplicates",
    async () => {
      bob.disconnect();
      await Message.insertMany(
        Array.from({ length: 51 }, (_, i) => ({
          project: project._id,
          sender: owner.id,
          content: String(i),
        })),
      );
      bob.connect();
      await wait(bob, "connect");
      const rows = await api(member, "GET", path);
      assert.equal(rows.length, 50);
      assert.equal(rows[0].content, "1");
      assert.equal(rows[49].content, "50");
      const older = await api(member, "GET", path + "?before=" + rows[0]._id);
      assert.deepEqual(
        older.map((row) => row.content),
        ["0"],
      );
    },
  );

  await t.test(
    "removal disconnects the member and project deletion clears history",
    async () => {
      const removed = wait(bob, "disconnect");
      await api(owner, "DELETE", root + "/members/" + member.id);
      await removed;
      await api(member, "GET", path, undefined, 403);
      await wait(open(member), "connect_error");
      const disconnected = wait(alice, "disconnect");
      await api(owner, "DELETE", root);
      await disconnected;
      assert.equal(await Message.countDocuments({ project: project._id }), 0);
      assert.deepEqual(leaked, []);
      assert.equal(otherChat.connected, true);
    },
  );
});
