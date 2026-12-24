import { Comment } from "../models/comment.models.js";
import { Task } from "../models/task.models.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import { logActivity } from "../utils/log-activity.js";
import { notify } from "../utils/notify.js";

// Membership was checked for projectId. Now verify that taskId belongs to it.
export const loadCommentTask = asyncHandler(async (req, res, next) => {
  const { projectId, taskId } = req.params;
  req.task = await Task.findOne({ _id: taskId, project: projectId }).select(
    "title assignedTo assignedBy",
  );
  if (!req.task) throw new ApiError(404, "Task not found");
  next();
});

export const listComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ task: req.task._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate("createdBy", "username fullName avatar.url");

  res.json(new ApiResponse(200, comments, "Comments fetched"));
});

export const createComment = asyncHandler(async (req, res) => {
  const content = req.body?.content;
  if (
    typeof content !== "string" ||
    !content.trim() ||
    content.trim().length > 2000
  ) {
    throw new ApiError(400, "Write a comment between 1 and 2000 characters");
  }

  const comment = await Comment.create({
    task: req.task._id,
    createdBy: req.user._id,
    content: content.trim(),
  });
  await notify(
    req,
    "comment",
    `commented on “${req.task.title}”`,
    [req.task.assignedTo, req.task.assignedBy],
    req.task._id,
  );
  await logActivity(
    req.params.projectId,
    req.user._id,
    "COMMENT_ADDED",
    `commented on “${req.task.title}”`,
  );
  res.status(201).json(new ApiResponse(201, comment, "Comment posted"));
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findOneAndDelete({
    _id: req.params.commentId,
    task: req.task._id,
    createdBy: req.user._id,
  });
  if (!comment)
    throw new ApiError(404, "Comment not found for this author and task");

  await logActivity(
    req.params.projectId,
    req.user._id,
    "COMMENT_DELETED",
    `deleted a comment on “${req.task.title}”`,
  );
  res.json(new ApiResponse(200, null, "Comment deleted"));
});
