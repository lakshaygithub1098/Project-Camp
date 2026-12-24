import mongoose from "mongoose";
import { ProjectMember } from "../models/projectmember.models.js";
import { Project } from "../models/project.models.js";
import { Task } from "../models/task.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";

// Both dashboards count tasks the same way. Only the project IDs change.
async function summarizeTasks(projectIds) {
  const filter = { project: { $in: projectIds } };
  const counts = await Task.aggregate([
    { $match: filter },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  // MongoDB omits groups that have zero tasks.
  const byStatus = { todo: 0, in_progress: 0, done: 0 };
  for (const row of counts) {
    byStatus[row._id] = row.count;
  }
  const pending = byStatus.todo + byStatus.in_progress;
  const total = pending + byStatus.done;
  const completion = total ? Math.round((byStatus.done / total) * 100) : 0;
  const recentTasks = await Task.find(filter)
    .select("title project updatedAt assignedTo status")
    .sort({ updatedAt: -1, _id: -1 })
    .limit(6)
    .populate("assignedTo", "username fullName");

  return { total, byStatus, pending, completion, recentTasks };
}

export const getDashboard = asyncHandler(async (req, res) => {
  // Only count existing projects that the authenticated user belongs to.
  const memberships = await ProjectMember.distinct("project", {
    user: req.user._id,
  });
  const projectIds = await Project.distinct("_id", {
    _id: { $in: memberships },
  });
  const summary = await summarizeTasks(projectIds);

  // The form stores date-only deadlines at midnight UTC. Today isn't overdue.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const open = { project: { $in: projectIds }, status: { $ne: "done" } };
  const overdue = await Task.countDocuments({
    ...open,
    dueDate: { $lt: today },
  });
  const upcoming = await Task.find({ ...open, dueDate: { $gte: today } })
    .select("title project dueDate")
    .sort({ dueDate: 1, _id: 1 })
    .limit(5);

  res.json(
    new ApiResponse(
      200,
      {
        projectCount: projectIds.length,
        ...summary,
        overdue,
        upcoming,
      },
      "Dashboard loaded",
    ),
  );
});

export const getProjectSummary = asyncHandler(async (req, res) => {
  // Aggregation needs an ObjectId, while URL parameters are strings.
  const projectId = new mongoose.Types.ObjectId(req.params.projectId);
  const summary = await summarizeTasks([projectId]);
  res.json(new ApiResponse(200, summary, "Project summary loaded"));
});
