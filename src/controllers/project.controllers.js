import { User } from "../models/user.models.js";
import { Invitation } from "../models/invitation.models.js";
import { removeAttachments } from "../utils/attachments.js";
import { Message } from "../models/message.models.js";
import { disconnectChat } from "../chat.js";
import { notify, clearNotifications } from "../utils/notify.js";
import { Project } from "../models/project.models.js";
import { Activity } from "../models/activity.models.js";
import { Comment } from "../models/comment.models.js";
import { Task } from "../models/task.models.js";
import { Subtask } from "../models/subtask.models.js";
import { ProjectNote } from "../models/note.models.js";
import { logActivity } from "../utils/log-activity.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";

export const getActivity = asyncHandler(async (req, res) => {
  const activities = await Activity.find({ project: req.params.projectId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(20)
    .populate("actor", "username fullName avatar.url");
  res.json(new ApiResponse(200, activities, "Recent project activity"));
});

const getProjects = asyncHandler(async (req, res) => {
  const projects = await ProjectMember.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user._id),
      },
    },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "project",
        pipeline: [
          {
            $lookup: {
              from: "projectmembers",
              localField: "_id",
              foreignField: "project",
              as: "projectmembers",
            },
          },
          {
            $addFields: {
              members: {
                $size: "$projectmembers",
              },
            },
          },
        ],
      },
    },
    {
      $unwind: "$project",
    },
    {
      $project: {
        project: {
          _id: 1,
          name: 1,
          description: 1,
          members: 1,
          createdAt: 1,
          createdBy: 1,
        },
        role: 1,
        _id: 0,
      },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, projects, "Projects fetched successfully"));
});

const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project fetched successfully"));
});

const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const project = await Project.create({
    name,
    description,
    createdBy: new mongoose.Types.ObjectId(req.user._id),
  });

  await ProjectMember.create({
    user: new mongoose.Types.ObjectId(req.user._id),
    project: new mongoose.Types.ObjectId(project._id),
    role: UserRolesEnum.ADMIN,
  });
  await logActivity(
    project._id,
    req.user._id,
    "PROJECT_CREATED",
    "created the project",
  );

  return res
    .status(201)
    .json(new ApiResponse(201, project, "Project created Successfully"));
});

const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const { projectId } = req.params;

  const project = await Project.findByIdAndUpdate(
    projectId,
    {
      name,
      description,
    },
    { new: true },
  );

  if (!project) {
    throw new ApiError(404, "Project not found");
  }
  await logActivity(
    projectId,
    req.user._id,
    "PROJECT_UPDATED",
    "updated project details",
  );
  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project updated successfully"));
});

const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findByIdAndDelete(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }
  disconnectChat(req.app.get("io"), projectId);
  const tasks = await Task.find({ project: projectId }).select("attachments");
  const uploads = await Message.find({ project: projectId, "attachments.0": { $exists: true } }).select("attachments");
  const taskIds = tasks.map((task) => task._id);
  await Promise.all([
    removeAttachments([...tasks, ...uploads].flatMap((item) => item.attachments)),
    Message.deleteMany({ project: projectId }),
    Invitation.deleteOne({ project: projectId }),
    clearNotifications(req, { project: projectId }),
    Comment.deleteMany({ task: { $in: taskIds } }),
    Subtask.deleteMany({ task: { $in: taskIds } }),
    Task.deleteMany({ project: projectId }),
    ProjectNote.deleteMany({ project: projectId }),
    Activity.deleteMany({ project: projectId }),
    ProjectMember.deleteMany({ project: projectId }),
  ]);
  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project deleted successfully"));
});

const addMembersToProject = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const { projectId } = req.params;
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User does not exists");
  }

  const result = await ProjectMember.updateOne(
    { user: user._id, project: projectId },
    { $setOnInsert: { role } },
    { upsert: true },
  );
  if (!result.upsertedCount)
    throw new ApiError(409, "Already a project member");
  await notify(req, "project", "added you to the project", [user._id]);
  await logActivity(
    projectId,
    req.user._id,
    "MEMBER_ADDED",
    `added @${user.username} to the project`,
  );

  return res
    .status(201)
    .json(new ApiResponse(201, {}, "Project member added successfully"));
});

const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const projectMembers = await ProjectMember.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(projectId),
      },
    },

    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "user",
        pipeline: [
          {
            $project: {
              _id: 1,
              username: 1,
              email: 1,
              fullName: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        user: {
          $arrayElemAt: ["$user", 0],
        },
      },
    },
    {
      $project: {
        project: 1,
        user: 1,
        role: 1,
        createdAt: 1,
        updatedAt: 1,
        _id: 0,
      },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, projectMembers, "Project members fetched"));
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const { newRole } = req.body;

  if (!AvailableUserRole.includes(newRole)) {
    throw new ApiError(400, "Invalid Role");
  }

  let projectMember = await ProjectMember.findOne({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId),
  });

  if (!projectMember) {
    throw new ApiError(400, "Project member not found");
  }

  const oldRole = projectMember.role;
  projectMember = await ProjectMember.findByIdAndUpdate(
    projectMember._id,
    {
      role: newRole,
    },
    { new: true },
  );

  if (!projectMember) {
    throw new ApiError(400, "Project member not found");
  }

  if (oldRole !== newRole) {
    const user = await User.findById(userId).select("username");
    await logActivity(
      projectId,
      req.user._id,
      "MEMBER_ROLE_CHANGED",
      `changed ${user ? "@" + user.username : "a member"}’s role to ${newRole.replace("_", " ")}`,
    );
  }
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projectMember,
        "Project member role updated successfully",
      ),
    );
});

const deleteMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;

  let projectMember = await ProjectMember.findOne({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId),
  });

  if (!projectMember) {
    throw new ApiError(400, "Project member not found");
  }

  projectMember = await ProjectMember.findByIdAndDelete(projectMember._id);

  if (!projectMember) {
    throw new ApiError(400, "Project member not found");
  }

  disconnectChat(req.app.get("io"), projectId, userId);
  await clearNotifications(req, { project: projectId, recipient: userId });
  const user = await User.findById(userId).select("username");
  await logActivity(
    projectId,
    req.user._id,
    "MEMBER_REMOVED",
    `removed ${user ? "@" + user.username : "a member"} from the project`,
  );
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projectMember,
        "Project member deleted successfully",
      ),
    );
});

export {
  addMembersToProject,
  createProject,
  deleteMember,
  getProjects,
  getProjectById,
  getProjectMembers,
  updateProject,
  deleteProject,
  updateMemberRole,
};
