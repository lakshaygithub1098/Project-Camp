import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import { io } from "socket.io-client";
import { startTestApi } from "../test-support/api.js";
import { User } from "../src/models/user.models.js";
import { Notification } from "../src/models/notification.models.js";

test("Week 4 presence and notifications", { timeout: 40000 }, async (t) => {
  const api = await startTestApi(t);
  const [admin, member] = await User.create(
    ["alice", "bob"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "test-only",
    })),
  );
  const project = await api(admin, "POST", "/projects", { name: "Team" }, 201);
  const root = "/projects/" + project._id;
  const clients = [];
  t.after(() => clients.forEach((client) => client.disconnect()));
  const wait = (client, event = "presence:update") =>
    once(client, event, { signal: AbortSignal.timeout(6000) }).then(
      ([data]) => data,
    );
  function open(user, scope = { projectId: project._id }) {
    const token = jwt.sign({ _id: user.id }, process.env.ACCESS_TOKEN_SECRET);
    const client = io(api.origin, {
      auth: { token, ...scope },
      forceNew: true,
      reconnection: false,
    });
    clients.push(client);
    return client;
  }
  const inbox = open(member, { inbox: true });
  const other = open(admin, { inbox: true });
  let otherAlerts = 0;
  other.on("notifications:changed", () => otherAlerts++);
  await Promise.all([wait(inbox, "connect"), wait(other, "connect")]);
  const list = () => api(member, "GET", "/notifications");

  await t.test(
    "only the recipient receives the live project alert",
    async () => {
      const changed = wait(inbox, "notifications:changed");
      await api(
        admin,
        "POST",
        root + "/members",
        { email: member.email, role: "member" },
        201,
      );
      await changed;
      const { items, unread } = await list();
      assert.equal(unread, 1);
      assert.equal(items[0].type, "project");
      assert.equal(items[0].project.name, "Team");
      assert.equal(otherAlerts, 0);
      await api(null, "GET", "/notifications", undefined, 401);
      await api(
        admin,
        "PATCH",
        "/notifications/" + items[0]._id + "/read",
        undefined,
        404,
      );
      await api(
        admin,
        "DELETE",
        "/notifications/" + items[0]._id,
        undefined,
        404,
      );
      assert.equal((await list()).unread, 1);
      await api(member, "PATCH", "/notifications/" + items[0]._id + "/read");
      assert.equal((await list()).unread, 0);
      await api(member, "DELETE", "/notifications/" + items[0]._id);
      assert.equal((await list()).items.length, 0);
    },
  );

  const alice = open(admin);
  await wait(alice);
  const joined = wait(alice);
  const bob = open(member);
  await Promise.all([joined, wait(bob)]);
  await t.test(
    "duplicate tabs count once and typing is cleared on tab close",
    async () => {
      const updated = wait(alice);
      const second = open(member);
      const [users] = await Promise.all([updated, wait(second)]);
      assert.equal(users.length, 2);
      assert.equal(
        users.filter((person) => person.userId === member.id).length,
        1,
      );
      const typing = wait(alice);
      second.emit("typing", true);
      assert.deepEqual(
        (await typing).find((person) => person.typing),
        { userId: member.id, name: "bob", typing: true },
      );
      const closed = wait(alice);
      second.disconnect();
      const remaining = await closed;
      assert.equal(remaining.length, 2);
      assert.ok(remaining.every((person) => !person.typing));
    },
  );
  await t.test("typing stops explicitly or after an idle timeout", async () => {
    for (const explicit of [true, false]) {
      const started = wait(alice);
      bob.emit("typing", true);
      assert.ok((await started).some((person) => person.typing));
      const stopped = wait(alice);
      if (explicit) bob.emit("typing", false);
      assert.ok((await stopped).every((person) => !person.typing));
    }
  });
  await t.test("hidden chat tabs receive missed messages", async () => {
    // The typing update confirms the preceding visibility event arrived.
    const updated = wait(alice);
    bob.emit("chat:visible", false);
    bob.emit("typing", true);
    await updated;
    const changed = wait(inbox, "notifications:changed");
    await api(admin, "POST", root + "/messages", { content: "Away" }, 201);
    await changed;
    const { items, unread } = await list();
    assert.equal(unread, 1);
    const restored = wait(alice);
    bob.emit("chat:visible", true);
    bob.emit("typing", false);
    await restored;
    await api(member, "DELETE", "/notifications/" + items[0]._id);
  });
  await t.test(
    "only missed chat messages generate alerts, including offline",
    async () => {
      await api(admin, "POST", root + "/messages", { content: "In chat" }, 201);
      assert.equal((await list()).unread, 0);
      const left = wait(alice);
      bob.disconnect();
      assert.equal((await left).length, 1);
      inbox.disconnect();
      await api(admin, "POST", root + "/messages", { content: "Missed" }, 201);
      assert.equal((await list()).items[0].type, "chat");
      assert.equal((await api(admin, "GET", "/notifications")).unread, 0);
    },
  );
  await t.test("assignments, comments, read-all and cleanup", async () => {
    const task = await api(
      admin,
      "POST",
      "/tasks/" + project._id,
      { title: "Login", assignedTo: member.id },
      201,
    );
    const taskPath = "/tasks/" + project._id + "/t/" + task._id;
    await api(admin, "PUT", taskPath, {
      title: "Login API",
      assignedTo: member.id,
    });
    await api(
      admin,
      "POST",
      taskPath + "/comments",
      { content: "Review" },
      201,
    );
    const { items, unread } = await list();
    assert.equal(unread, 3);
    assert.deepEqual(
      items.map((row) => row.type),
      ["comment", "assignment", "chat"],
    );
    assert.equal(items[0].task, task._id);
    assert.equal((await api(admin, "GET", "/notifications")).unread, 0);
    await api(member, "PATCH", "/notifications/read-all");
    assert.equal((await list()).unread, 0);
    await api(admin, "DELETE", taskPath);
    assert.equal((await list()).items.length, 1);
    await Notification.updateOne({ recipient: member._id }, { read: false });
    await Notification.insertMany(
      Array.from({ length: 50 }, () => ({
        recipient: member._id, project: project._id, type: "chat", text: "Seen", read: true,
      })),
    );
    const filtered = await api(member, "GET", "/notifications?unread=true");
    assert.equal(filtered.items.length, 1);
    assert.equal(filtered.items[0].read, false);
    await api(admin, "DELETE", root + "/members/" + member.id);
    assert.equal((await list()).items.length, 0);
  });
});
