import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ProjectMember } from "./models/projectmember.models.js";
import { User } from "./models/user.models.js";
import { Project } from "./models/project.models.js";
import { trackPresence } from "./presence.js";

export function projectRoom(projectId) {
  return "project:" + String(projectId).toLowerCase();
}

export function setupChat(io) {
  // Socket connections have their own handshake, separate from Express routes.
  io.use(async (socket, next) => {
    const { token, projectId, inbox } = socket.handshake.auth ?? {};
    if (inbox !== true && !mongoose.isObjectIdOrHexString(projectId)) {
      return next(new Error("Invalid project ID"));
    }
    try {
      const claims = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      const user = await User.findById(claims._id).select("username fullName");
      if (!user) return next(new Error("Sign in again"));
      socket.data.userId = user.id;
      socket.data.name = user.fullName || user.username;
      socket.data.expiresAt = claims.exp;
      // An inbox connection can only join the verified user's private room.
      if (inbox === true) return next();

      const project = await Project.exists({ _id: projectId });
      const membership = await ProjectMember.exists({
        user: user._id,
        project: projectId,
      });
      if (!project || !membership) {
        return next(new Error("Project membership required"));
      }
      socket.data.projectId = projectId;
      next();
    } catch (error) {
      next(
        new Error(
          error.name === "TokenExpiredError"
            ? "Token expired"
            : "Chat connection denied",
        ),
      );
    }
  });

  io.on("connection", (socket) => {
    if (socket.data.projectId) {
      trackPresence(io, socket, projectRoom(socket.data.projectId));
    } else {
      socket.join("inbox:" + socket.data.userId);
    }
    // A long-lived connection should not outlive its access token.
    if (socket.data.expiresAt) {
      const remaining = socket.data.expiresAt * 1000 - Date.now();
      const timer = setTimeout(
        () => {
          socket.emit("session:expired");
          socket.disconnect();
        },
        Math.min(remaining, 2147483647),
      );
      socket.on("disconnect", () => clearTimeout(timer));
    }
  });
}

// A user can have the same project open in multiple browser tabs.
export function disconnectChat(io, projectId, userId) {
  const room = projectRoom(projectId);
  for (const socket of io.sockets.sockets.values()) {
    if (
      socket.rooms.has(room) &&
      (!userId || socket.data.userId === String(userId).toLowerCase())
    ) {
      socket.emit("chat:removed");
      socket.disconnect();
    }
  }
}
