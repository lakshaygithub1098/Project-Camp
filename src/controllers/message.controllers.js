import mongoose from "mongoose";
import { Message } from "../models/message.models.js";
import { saveWithAttachments, removeAttachments } from "../utils/attachments.js";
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
  const content = req.body?.content ?? "";
  const files = req.files ?? [];
  if (
    typeof content !== "string" ||
    (!content.trim() && !files.length) ||
    content.trim().length > 2000
  ) {
    throw new ApiError(400, "Attach a file or write a message up to 2000 characters");
  }
  if (files.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024)
    throw new ApiError(400, "Choose up to 4 MB of files per message");
  const message = new Message({
    project: projectId,
    sender: req.user._id,
    content: content.trim(),
  });
  await saveWithAttachments(message, files);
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
  await removeAttachments(message.attachments);
  res.json(new ApiResponse(200, null, "Message deleted"));
});
