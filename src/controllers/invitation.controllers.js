import { randomBytes, createHash } from "node:crypto";
import { Invitation } from "../models/invitation.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { logActivity } from "../utils/log-activity.js";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export const createInvitation = asyncHandler(async (req, res) => {
  const project = req.params.projectId;
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  // Only one active link per project. Replacing it invalidates the old link.
  await Invitation.updateOne(
    { project },
    { tokenHash: hashToken(token), expiresAt },
    { upsert: true },
  );
  res.set("Cache-Control", "no-store");
  res
    .status(201)
    .json(new ApiResponse(201, { token, expiresAt }, "Invitation created"));
});

export const revokeInvitation = asyncHandler(async (req, res) => {
  await Invitation.deleteOne({ project: req.params.projectId });
  res.json(new ApiResponse(200, null, "Invitation revoked"));
});

async function activeInvitation(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Invalid invitation link");
  }
  const invite = await Invitation.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate("project", "name");
  if (!invite?.project)
    throw new ApiError(
      410,
      "This invitation has expired, been used or been revoked",
    );
  return invite;
}

export const previewInvitation = asyncHandler(async (req, res) => {
  const { project } = await activeInvitation(req.body?.token);
  const member = await ProjectMember.exists({
    project: project._id,
    user: req.user._id,
  });
  res.json(
    new ApiResponse(
      200,
      { project, alreadyMember: Boolean(member) },
      "Invitation details",
    ),
  );
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const invite = await activeInvitation(req.body?.token);
  const project = invite.project._id;
  const user = req.user._id;
  if (await ProjectMember.exists({ project, user })) {
    throw new ApiError(409, "You already belong to this project");
  }

  // Only one request can claim the same link, even if two people click together.
  const claimed = await Invitation.findOneAndDelete({
    tokenHash: invite.tokenHash,
    expiresAt: { $gt: new Date() },
  });
  if (!claimed) throw new ApiError(410, "This invitation is no longer active");
  await ProjectMember.updateOne(
    { project, user },
    { $setOnInsert: { role: "member" } },
    { upsert: true },
  );
  await logActivity(
    project,
    user,
    "MEMBER_JOINED",
    "joined the project by invitation",
  );
  res.json(new ApiResponse(200, invite.project, "Project joined"));
});
