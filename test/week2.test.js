import { test } from "node:test";
import assert from "node:assert/strict";
import { startTestApi } from "../test-support/api.js";
import { User } from "../src/models/user.models.js";
import { Task } from "../src/models/task.models.js";

test("Week 2 dashboard and task board", async (t) => {
  const api = await startTestApi(t);
  const [alice, bob] = await User.create(
    ["alice", "bob"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "test-only",
    })),
  );

  await t.test("login required and new users start at zero", async () => {
    await api(null, "GET", "/dashboard", undefined, 401);
    const data = await api(alice, "GET", "/dashboard");
    assert.equal(data.projectCount, 0);
    assert.equal(data.completion, 0);
    assert.deepEqual(data.recentTasks, []);
  });

  const first = await api(alice, "POST", "/projects", { name: "App" }, 201);
  const second = await api(bob, "POST", "/projects", { name: "Shared" }, 201);
  const privateProject = await api(
    bob,
    "POST",
    "/projects",
    { name: "Private" },
    201,
  );
  await api(
    bob,
    "POST",
    "/projects/" + second._id + "/members",
    { email: alice.email, role: "member" },
    201,
  );
  const path = "/tasks/" + first._id;
  const today = new Date().toISOString().slice(0, 10);
  await Task.insertMany([
    {
      project: first._id,
      title: "Login API",
      priority: "high",
      assignedTo: alice.id,
      dueDate: "2020-01-01",
    },
    {
      project: first._id,
      title: "Test API",
      description: "Check LOGIN in C++",
      status: "in_progress",
      dueDate: today,
    },
    {
      project: first._id,
      title: "Documentation",
      status: "done",
      dueDate: "2019-01-01",
    },
    { project: second._id, title: "Prototype" },
    { project: privateProject._id, title: "Hidden", dueDate: "2018-01-01" },
  ]);

  await t.test(
    "counts include shared projects and exclude private tasks",
    async () => {
      const data = await api(alice, "GET", "/dashboard");
      assert.equal(data.projectCount, 2);
      assert.deepEqual(data.byStatus, { todo: 2, in_progress: 1, done: 1 });
      assert.equal(data.total, 4);
      assert.equal(data.completion, 25);
      assert.equal(data.pending, 3);
      assert.equal(data.overdue, 1);
      assert.deepEqual(
        data.upcoming.map((row) => row.title),
        ["Test API"],
      );
      assert.equal(data.recentTasks.length, 4);
      assert.ok(!data.recentTasks.some((row) => row.title === "Hidden"));
      const summary = await api(alice, "GET", path + "/summary");
      assert.equal(summary.total, 3);
      assert.equal(summary.completion, 33);
      await api(bob, "GET", path + "/summary", undefined, 403);
      await api(bob, "GET", path + "?page=1", undefined, 403);
    },
  );

  await t.test(
    "literal search matches titles or descriptions and combines with filters",
    async () => {
      const matches = await api(alice, "GET", path + "?search=login");
      assert.equal(matches.total, 2);
      const literal = await api(alice, "GET", path + "?search=C%2B%2B");
      assert.equal(literal.items[0].title, "Test API");
      const filtered = await api(
        alice,
        "GET",
        path + "?search=login&priority=high&status=todo&assignedTo=" + alice.id,
      );
      assert.equal(filtered.total, 1);
      assert.equal(filtered.items[0].assignedTo.username, "alice");
      const empty = await api(alice, "GET", path + "?search=login&status=done");
      assert.equal(empty.total, 0);
    },
  );

  await t.test(
    "pages are stable, bounded and compatible with the old task list",
    async () => {
      const all = await api(alice, "GET", path);
      assert.equal(all.length, 3);
      const firstPage = await api(alice, "GET", path + "?page=1&limit=2");
      const secondPage = await api(alice, "GET", path + "?page=2&limit=2");
      assert.equal(firstPage.pages, 2);
      assert.equal(firstPage.items.length, 2);
      assert.equal(secondPage.items.length, 1);
      assert.deepEqual([...firstPage.items, ...secondPage.items], all);
      const pastEnd = await api(alice, "GET", path + "?page=3&limit=2");
      assert.deepEqual(pastEnd.items, []);
    },
  );

  await t.test("invalid filters and pagination return 400", async () => {
    for (const query of [
      "page=0",
      "limit=51",
      "page=1.5",
      "status=bad",
      "priority=urgent",
      "assignedTo=oops",
      "search=a&search=b",
      "search=" + "a".repeat(101),
    ]) {
      await api(alice, "GET", path + "?" + query, undefined, 400);
    }
  });
});
