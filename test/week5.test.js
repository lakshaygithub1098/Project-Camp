import { test } from "node:test";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { v2 as cloudinary } from "cloudinary";
import { startTestApi } from "../test-support/api.js";
import { Invitation } from "../src/models/invitation.models.js";
import { User } from "../src/models/user.models.js";
import { ProjectMember } from "../src/models/projectmember.models.js";

test("Week 5 invitations, uploads and board", async (t) => {
  const api = await startTestApi(t);
  const [owner, bob, alice, sam] = await User.create(
    ["owner", "bob", "alice", "sam"].map((username) => ({
      username,
      email: username + "@example.com",
      password: "sample-password",
    })),
  );
  const project = (await api(owner, "POST", "/projects", { name: "Team" }, 201))
    ._id;
  const root = "/projects/" + project;
  const create = () => api(owner, "POST", root + "/invitation", {}, 201);
  const accept = "/projects/invitations/accept";
  const tasks = "/tasks/" + project;

  await t.test(
    "only admins can issue or revoke a link, and existing users do not consume it",
    async () => {
      const { token } = await create();
      const stored = await Invitation.findOne({ project });
      assert.notEqual(stored.tokenHash, token);
      assert.ok(stored.expiresAt > new Date());
      await api(null, "POST", accept, { token }, 401);
      await api(owner, "POST", accept, { token }, 409);
      const preview = await api(bob, "POST", "/projects/invitations/preview", {
        token,
      });
      assert.equal(preview.project.name, "Team");
      assert.equal(preview.alreadyMember, false);
      await api(bob, "POST", accept, { token, role: "admin" });
      assert.equal(
        (await ProjectMember.findOne({ project, user: bob.id })).role,
        "member",
      );
      await api(bob, "POST", root + "/invitation", {}, 403);
      await api(bob, "DELETE", root + "/invitation", undefined, 403);
      await api(alice, "POST", accept, { token }, 410);
    },
  );

  await t.test(
    "replaced, expired and revoked links cannot be redeemed",
    async () => {
      const first = await create();
      const second = await create();
      await api(alice, "POST", accept, first, 410);
      await Invitation.updateOne({ project }, { expiresAt: new Date(0) });
      await api(alice, "POST", accept, second, 410);
      const third = await create();
      await api(owner, "DELETE", root + "/invitation");
      await api(alice, "POST", accept, third, 410);
      await api(alice, "POST", accept, { token: "bad" }, 400);
    },
  );

  await t.test("only one simultaneous claim can win", async () => {
    const link = await create();
    const codes = await Promise.all(
      [alice, sam].map((user) => api(user, "POST", accept, link, [200, 410])),
    );
    assert.deepEqual(codes.sort(), [200, 410]);
    assert.equal(
      await ProjectMember.countDocuments({
        project,
        user: { $in: [alice.id, sam.id] },
      }),
      1,
    );
    assert.equal(await Invitation.countDocuments({ project }), 0);
  });

  function form(...names) {
    const body = new FormData();
    body.append("title", "Login");
    for (const name of names)
      body.append(
        "attachments",
        new Blob(["sample"], { type: "text/plain" }),
        name,
      );
    return body;
  }
  await t.test(
    "local attachments and persisted board moves respect permissions",
    async () => {
      for (const key of [
        "CLOUDINARY_URL",
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET",
      ])
        delete process.env[key];
      const row = await api(owner, "POST", tasks, form("local.txt"), 201);
      const path = tasks + "/t/" + row._id;
      const fileUrl = api.origin + "/images/" + row.attachments[0].localFile;
      assert.equal(await (await fetch(fileUrl)).text(), "sample");
      await api(bob, "PUT", path, { status: "done" }, 403);
      await api(owner, "PUT", path, { status: "invalid" }, 400);
      const move = new FormData();
      move.append("status", "in_progress");
      await api(owner, "PUT", path, move);
      const saved = await api(owner, "GET", path);
      assert.equal(saved.status, "in_progress");
      assert.equal(saved.attachments.length, 1);
      await api(owner, "DELETE", path);
      assert.equal((await fetch(fileUrl)).status, 404);
    },
  );
  await t.test("file limits are enforced before storage", async () => {
    await api(owner, "POST", tasks, form("1", "2", "3", "4", "5", "6"), 400);
    const large = form();
    large.append(
      "attachments",
      new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]),
      "large.txt",
    );
    await api(owner, "POST", tasks, large, 400);
  });
  await t.test(
    "Cloudinary metadata, cleanup and upload failure using a simulated provider",
    async (context) => {
      process.env.CLOUDINARY_CLOUD_NAME = "testing";
      process.env.CLOUDINARY_API_KEY = "testing";
      process.env.CLOUDINARY_API_SECRET = "testing";
      let uploads = 0;
      const destroyed = [];
      t.mock.method(
        cloudinary.uploader,
        "upload_stream",
        (options, callback) =>
          new Writable({
            write(chunk, encoding, done) {
              assert.equal(chunk.toString(), "sample");
              uploads++;
              if (uploads === 4) callback(new Error("simulated outage"));
              else
                callback(null, {
                  public_id: "file" + uploads,
                  resource_type: "raw",
                  secure_url: "https://example.com/file" + uploads,
                });
              done();
            },
          }),
      );
      t.mock.method(cloudinary.uploader, "destroy", async (id) =>
        destroyed.push(id),
      );
      const row = await api(owner, "POST", tasks, form("one.txt"), 201);
      process.env.CLOUDINARY_URL = "cloudinary://key:secret@sample";
      context.after(() => { delete process.env.CLOUDINARY_URL; });
      const path = tasks + "/t/" + row._id;
      const edited = await api(owner, "PUT", path, form("two.txt"));
      assert.equal(cloudinary.config().cloud_name, "sample");
      assert.equal(edited.attachments[0].url, "https://example.com/file1");
      assert.equal(edited.attachments[1].name, "two.txt");
      const logged = context.mock.method(console, "error", () => {});
      await api(owner, "PUT", path, form("three.txt", "four.txt"), 502);
      assert.equal(logged.mock.calls[0].arguments[0].statusCode, 502);
      logged.mock.restore();
      assert.deepEqual(destroyed, ["file3"]);
      assert.equal((await api(owner, "GET", path)).attachments.length, 2);
      await create();
      await api(owner, "DELETE", root);
      assert.deepEqual(destroyed, ["file3", "file1", "file2"]);
      assert.equal(await Invitation.countDocuments({ project }), 0);
    },
  );
});
