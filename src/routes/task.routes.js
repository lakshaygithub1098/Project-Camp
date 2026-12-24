import { Router } from "express";
import { getProjectSummary } from "../controllers/dashboard.controllers.js";
import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";
import {
  createComment,
  deleteComment,
  listComments,
  loadCommentTask,
} from "../controllers/comment.controllers.js";
import {
  createSubTask,
  createTask,
  deleteTask,
  deleteSubTask,
  getTaskById,
  getTasks,
  updateSubTask,
  updateTask,
} from "../controllers/task.controllers.js";
import {
  verifyJWT,
  requireMember,
  requireTaskManager,
} from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();
router.use(verifyJWT);
router.get("/:projectId/summary", requireMember, getProjectSummary);

for (const param of ["taskId", "commentId", "subTaskId"]) {
  router.param(param, (req, res, next, value) => {
    if (!mongoose.isObjectIdOrHexString(value)) {
      return next(new ApiError(400, `Invalid ${param}`));
    }
    next();
  });
}

router
  .route("/:projectId/t/:taskId/comments")
  .all(requireMember, loadCommentTask)
  .get(listComments)
  .post(createComment);

router.delete(
  "/:projectId/t/:taskId/comments/:commentId",
  requireMember,
  loadCommentTask,
  deleteComment,
);

router
  .route("/:projectId")
  .get(requireMember, getTasks)
  .post(requireTaskManager, upload.array("attachments", 5), createTask);

router
  .route("/:projectId/t/:taskId")
  .get(requireMember, getTaskById)
  .put(requireTaskManager, upload.array("attachments", 5), updateTask)
  .delete(requireTaskManager, deleteTask);

router
  .route("/:projectId/t/:taskId/subtasks")
  .post(requireTaskManager, createSubTask);

router
  .route("/:projectId/st/:subTaskId")
  .put(requireMember, updateSubTask)
  .delete(requireTaskManager, deleteSubTask);

export default router;
