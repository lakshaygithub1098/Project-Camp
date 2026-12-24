import mongoose from "mongoose";
import { Project } from "../models/project.models.js";
import { Task } from "../models/task.models.js";
import {
  saveWithAttachments,
  removeAttachments,
} from "../utils/attachments.js";
import { Comment } from "../models/comment.models.js";
import { logActivity } from "../utils/log-activity.js";
import { notify, clearNotifications } from "../utils/notify.js";
import { Subtask } from "../models/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { AvailableTaskStatuses } from "../utils/constants.js";

function buildTaskFilter(projectId, query) {
  const { search = "", status, priority, assignedTo } = query;
  const filter = { project: projectId };
  if (typeof search !== "string" || search.length > 100) {
    throw new ApiError(400, "Search must be at most 100 characters");
  }
  if (search.trim()) {
    // Escape special characters so terms like C++ are treated as plain text.
    const text = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(text, "i");
    filter.$or = [{ title: pattern }, { description: pattern }];
  }
  if (status) {
    if (!AvailableTaskStatuses.includes(status))
      throw new ApiError(400, "Invalid status");
    filter.status = status;
  }
  if (priority) {
    if (!["low", "medium", "high"].includes(priority))
      throw new ApiError(400, "Invalid priority");
    filter.priority = priority;
  }
  if (assignedTo) {
    if (!mongoose.isObjectIdOrHexString(assignedTo))
      throw new ApiError(400, "Invalid assignee");
    filter.assignedTo = assignedTo;
  }
  return filter;
}

function positiveInteger(value, max) {
  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    Number(value) > max
  ) {
    throw new ApiError(400, `Expected a whole number between 1 and ${max}`);
  }
  return Number(value);
}

const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.exists({ _id: projectId });
  if (!project) {
    throw new ApiError(404, "Project not found");
  }
  const filter = buildTaskFilter(projectId, req.query);
  const tasks = Task.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .populate("assignedTo", "avatar.url username fullName");

  // Older clients expect a plain array when no query parameters are sent.
  if (Object.keys(req.query).length === 0) {
    return res.json(
      new ApiResponse(200, await tasks, "Tasks fetched successfully"),
    );
  }

  const page = positiveInteger(req.query.page ?? "1", 1000000);
  const limit = positiveInteger(req.query.limit ?? "12", 50);
  const total = await Task.countDocuments(filter);
  const pages = Math.ceil(total / limit);
  const items = await tasks.skip((page - 1) * limit).limit(limit);
  res.json(
    new ApiResponse(200, { items, total, page, pages, limit }, "Tasks fetched"),
  );
});

async function notifyAssignee(req, task) {
  if (!task.assignedTo) return;
  await notify(
    req,
    "assignment",
    `assigned you “${task.title}”`,
    [task.assignedTo],
    task._id,
  );
}

const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, status, priority, dueDate } =
    req.body;
  const { projectId } = req.params;
  const project = await Project.exists({ _id: projectId });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const task = new Task({
    title,
    description,
    project: projectId,
    assignedTo: assignedTo || undefined,
    status: status ?? undefined,
    assignedBy: req.user._id,
    priority: priority ?? undefined,
    dueDate: dueDate ?? undefined,
  });
  await saveWithAttachments(task, req.files);
  await notifyAssignee(req, task);
  await logActivity(
    projectId,
    req.user._id,
    "TASK_CREATED",
    `created “${task.title}”`,
  );

  return res
    .status(201)
    .json(new ApiResponse(201, task, "Task created successfully"));
});

const getTaskById = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const userFields = "username fullName avatar";

  // Check the project before loading any related data.
  const task = await Task.findOne({ _id: taskId, project: projectId })
    .populate("assignedTo", userFields)
    .lean();
  if (!task) throw new ApiError(404, "Task not found");

  task.subtasks = await Subtask.find({ task: taskId })
    .populate("createdBy", userFields)
    .lean();

  res.json(new ApiResponse(200, task, "Task fetched successfully"));
});

const updateTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title, description, assignedTo, status, priority, dueDate } =
    req.body;

  const task = await Task.findOne({
    _id: taskId,
    project: projectId,
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const previousStatus = task.status;
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) {
    if (!AvailableTaskStatuses.includes(status))
      throw new ApiError(400, "Invalid task status");
    task.status = status;
  }
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (assignedTo !== undefined) {
    task.assignedTo = assignedTo || null;
  }

  const changed = task.isModified() || req.files?.length;
  const reassigned = task.isModified("assignedTo");
  await saveWithAttachments(task, req.files);
  if (reassigned) await notifyAssignee(req, task);
  if (previousStatus !== task.status) {
    await logActivity(
      projectId,
      req.user._id,
      "TASK_STATUS_CHANGED",
      `moved “${task.title}” to ${task.status.replace("_", " ")}`,
    );
  } else if (changed) {
    await logActivity(
      projectId,
      req.user._id,
      "TASK_UPDATED",
      `updated “${task.title}”`,
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task updated successfully"));
});

const deleteTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  const task = await Task.findOneAndDelete({
    _id: taskId,
    project: projectId,
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  await Promise.all([
    Subtask.deleteMany({ task: taskId }),
    Comment.deleteMany({ task: taskId }),
    removeAttachments(task.attachments),
    clearNotifications(req, { project: projectId, task: taskId }),
  ]);
  await logActivity(
    projectId,
    req.user._id,
    "TASK_DELETED",
    `deleted “${task.title}”`,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task deleted successfully"));
});

const createSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title } = req.body;

  const task = await Task.exists({
    _id: taskId,
    project: projectId,
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const subtask = await Subtask.create({
    title,
    task: taskId,
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, subtask, "Subtask created successfully"));
});

async function getProjectSubtask(projectId, subTaskId) {
  const subtask = await Subtask.findById(subTaskId);
  if (
    !subtask ||
    !(await Task.exists({ _id: subtask.task, project: projectId }))
  ) {
    throw new ApiError(404, "Subtask not found");
  }
  return subtask;
}

const updateSubTask = asyncHandler(async (req, res) => {
  const { title, isCompleted } = req.body;
  const subtask = await getProjectSubtask(
    req.params.projectId,
    req.params.subTaskId,
  );

  if (title !== undefined) subtask.title = title;
  if (isCompleted !== undefined) subtask.isCompleted = isCompleted;

  await subtask.save();

  return res
    .status(200)
    .json(new ApiResponse(200, subtask, "Subtask updated successfully"));
});

const deleteSubTask = asyncHandler(async (req, res) => {
  const subtask = await getProjectSubtask(
    req.params.projectId,
    req.params.subTaskId,
  );
  await subtask.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, subtask, "Subtask deleted successfully"));
});

export {
  createSubTask,
  createTask,
  deleteTask,
  deleteSubTask,
  getTaskById,
  getTasks,
  updateSubTask,
  updateTask,
};
