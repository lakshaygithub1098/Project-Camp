import { test } from "node:test";
import assert from "node:assert/strict";
import { startTestApi } from "../test-support/api.js";
import { User } from "../src/models/user.models.js";

test("project notes and task details respect project roles", async (t) => {
  const api = await startTestApi(t);
  const [admin, manager, member] = await User.create(
    ["admin", "manager", "member"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "test-only",
    })),
  );
  const project = await api(admin, "POST", "/projects", { name: "Team" }, 201);
  const other = await api(admin, "POST", "/projects", { name: "Other" }, 201);
  const members = "/projects/" + project._id + "/members";
  await api(
    admin,
    "POST",
    members,
    { email: manager.email, role: "project_admin" },
    201,
  );
  await api(
    admin,
    "POST",
    members,
    { email: member.email, role: "member" },
    201,
  );

  const notes = "/notes/" + project._id;
  const note = await api(admin, "POST", notes, { content: "Kickoff" }, 201);
  const path = notes + "/n/" + note._id;
  assert.equal((await api(member, "GET", path)).createdBy._id, admin.id);
  await api(manager, "PUT", path, { content: "Change" }, 403);
  await api(member, "DELETE", path, undefined, 403);
  const wrongProject = "/notes/" + other._id + "/n/" + note._id;
  for (const method of ["GET", "PUT", "DELETE"]) {
    await api(
      admin,
      method,
      wrongProject,
      method === "PUT" ? { content: "Change" } : undefined,
      404,
    );
  }
  await api(admin, "PUT", path, { content: "Plan" });
  assert.equal((await api(member, "GET", notes))[0].content, "Plan");
  await api(admin, "DELETE", path);
  assert.deepEqual(await api(member, "GET", notes), []);

  const tasks = "/tasks/" + project._id;
  const data = { title: "Design", assignedTo: member.id };
  await api(member, "POST", tasks, data, 403);
  const task = await api(manager, "POST", tasks, data, 201);
  const detail = tasks + "/t/" + task._id;
  await api(manager, "POST", detail + "/subtasks", { title: "Sketch" }, 201);
  const result = await api(member, "GET", detail);
  assert.equal(result.assignedTo._id, member.id);
  assert.equal(result.subtasks[0].createdBy._id, manager.id);
  assert.equal(result.assignedTo.password, undefined);
  assert.equal(result.subtasks[0].createdBy.password, undefined);
});
