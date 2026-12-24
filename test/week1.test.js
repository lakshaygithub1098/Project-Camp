import { test } from "node:test";
import assert from "node:assert/strict";
import { startTestApi } from "../test-support/api.js";
import { User } from "../src/models/user.models.js";
import { Comment } from "../src/models/comment.models.js";
import { Activity } from "../src/models/activity.models.js";

test("Week 1 project workflow", async (t) => {
  const api = await startTestApi(t);
  const [admin, member, outsider] = await User.create(
    ["admin", "member", "outsider"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "test-only",
    })),
  );
  const project = (await api(admin, "POST", "/projects", { name: "Demo" }, 201))
    ._id;
  const root = "/projects/" + project;
  await api(
    admin,
    "POST",
    root + "/members",
    { email: member.email, role: "member" },
    201,
  );
  const task = (
    await api(admin, "POST", "/tasks/" + project, { title: "Login" }, 201)
  )._id;
  const path = "/tasks/" + project + "/t/" + task;
  const comments = path + "/comments";

  await t.test("membership and project boundaries", async () => {
    await api(null, "GET", comments, undefined, 401);
    for (const url of [comments, root + "/activity", root + "/members"]) {
      await api(outsider, "GET", url, undefined, 403);
    }
    const other = await api(admin, "POST", "/projects", { name: "Other" }, 201);
    const wrong = path.replace(project, other._id);
    await api(admin, "GET", wrong, undefined, 404);
    await api(admin, "POST", wrong + "/comments", { content: "test" }, 404);
    const feed = await api(
      admin,
      "GET",
      "/projects/" + other._id + "/activity",
    );
    assert.deepEqual(
      feed.map((a) => a.action),
      ["PROJECT_CREATED"],
    );
  });

  await t.test(
    "adding a member again cannot overwrite their role",
    async () => {
      await api(
        admin,
        "POST",
        root + "/members",
        { email: member.email, role: "admin" },
        409,
      );
      await api(member, "DELETE", path, undefined, 403);
    },
  );

  await t.test("invalid input", async () => {
    for (const content of ["  ", 123, "x".repeat(2001)]) {
      await api(member, "POST", comments, { content }, 400);
    }
    await api(member, "DELETE", comments + "/bad", undefined, 400);
  });

  await t.test(
    "author comes from login and only the author can delete",
    async () => {
      const post = await api(
        member,
        "POST",
        comments,
        { content: " Ready ", createdBy: admin.id },
        201,
      );
      await api(admin, "DELETE", comments + "/" + post._id, undefined, 404);
      const [row] = await api(admin, "GET", comments);
      assert.equal(row.content, "Ready");
      assert.equal(row.createdBy._id, member.id);
      assert.equal(row.createdBy.password, undefined);
      await api(member, "DELETE", comments + "/" + post._id);
      assert.deepEqual(await api(member, "GET", comments), []);
    },
  );

  await t.test("activity ordering and deletion cleanup", async () => {
    await api(
      member,
      "POST",
      comments,
      { content: "Private comment text" },
      201,
    );
    await api(admin, "PUT", path, { status: "done" });
    await api(admin, "DELETE", path);
    assert.equal(await Comment.countDocuments({ task }), 0);
    const feed = await api(member, "GET", root + "/activity");
    assert.deepEqual(
      feed.slice(0, 3).map((a) => a.action),
      ["TASK_DELETED", "TASK_STATUS_CHANGED", "COMMENT_ADDED"],
    );
    assert.equal(feed[2].actor.username, "member");
    assert.ok(!JSON.stringify(feed).includes("Private comment text"));
    const membership = root + "/members/" + member.id;
    await api(admin, "PUT", membership, { newRole: "project_admin" });
    await api(admin, "DELETE", membership);
    await api(member, "GET", root + "/activity", undefined, 403);
    const updates = await api(admin, "GET", root + "/activity");
    assert.deepEqual(
      updates.slice(0, 2).map((a) => a.action),
      ["MEMBER_REMOVED", "MEMBER_ROLE_CHANGED"],
    );
    await api(admin, "DELETE", root);
    assert.equal(await Activity.countDocuments({ project }), 0);
  });
});
