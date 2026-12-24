import mongoose from "mongoose";
import { Message } from "../models/message.models.js";
import { projectRoom } from "../chat.js";
import { notify } from "../utils/notify.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";

const senderFields = "username fullName avatar.url";

export const listMessages = asyncHandler(async (req, res) => {
  const filter = { project: req.params.projectId };
  const { before } = req.query;
  if (before !== undefined) {
    if (!mongoose.isObjectIdOrHexString(before))
      throw new ApiError(400, "Invalid message ID");
    filter._id = { $lt: before };
  }
  // Fetch the newest first, then display them in reading order.
  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(50)
    .populate("sender", senderFields);
  res.json(new ApiResponse(200, messages.reverse(), "Messages loaded"));
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const content = req.body?.content;
  if (
    typeof content !== "string" ||
    !content.trim() ||
    content.trim().length > 2000
  ) {
    throw new ApiError(400, "Write a message between 1 and 2000 characters");
  }
  const message = await Message.create({
    project: projectId,
    sender: req.user._id,
    content: content.trim(),
  });
  await message.populate("sender", senderFields);

  const io = req.app.get("io");
  io.to(projectRoom(projectId)).emit("message:new", message);
  await notify(req, "chat", "sent a message in project chat");
  res.status(201).json(new ApiResponse(201, message, "Message sent"));
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const { projectId, messageId } = req.params;
  if (!mongoose.isObjectIdOrHexString(messageId))
    throw new ApiError(400, "Invalid message ID");
  const message = await Message.findOneAndDelete({
    _id: messageId,
    project: projectId,
    sender: req.user._id,
  });
  if (!message) throw new ApiError(404, "Message not found for this sender");

  const io = req.app.get("io");
  io.to(projectRoom(projectId)).emit("message:deleted", message.id);
  res.json(new ApiResponse(200, null, "Message deleted"));
});
