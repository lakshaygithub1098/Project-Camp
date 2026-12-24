import { User } from "../models/user.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    throw new ApiError(401, "Unauthorized request");
  }

  try {
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const user = await User.findById(decodedToken?._id).select(
      "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    if (!user) {
      throw new ApiError(401, "Invalid access token");
    }
    req.user = user;
    next();
  } catch (error) {
    throw new ApiError(401, "Invalid access token");
  }
});

function requireRole(roles) {
  return asyncHandler(async (req, res, next) => {
    const { projectId } = req.params;

    if (!mongoose.isObjectIdOrHexString(projectId)) {
      throw new ApiError(400, "Invalid project ID");
    }

    const membership = await ProjectMember.findOne({
      project: projectId,
      user: req.user._id,
    }).select("role");

    if (!membership) {
      throw new ApiError(403, "Project membership required");
    }
    if (!roles.includes(membership.role)) {
      throw new ApiError(
        403,
        "You do not have permission to perform this action",
      );
    }
    next();
  });
}

// A user's role belongs to a project, not to their account.
export const requireMember = requireRole(AvailableUserRole);
export const requireTaskManager = requireRole([
  UserRolesEnum.ADMIN,
  UserRolesEnum.PROJECT_ADMIN,
]);
export const requireAdmin = requireRole([UserRolesEnum.ADMIN]);
