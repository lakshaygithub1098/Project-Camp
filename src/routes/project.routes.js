import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import {
  createInvitation,
  revokeInvitation,
  previewInvitation,
  acceptInvitation,
} from "../controllers/invitation.controllers.js";
import {
  listMessages,
  sendMessage,
  deleteMessage,
} from "../controllers/message.controllers.js";
import {
  addMembersToProject,
  createProject,
  deleteMember,
  getProjects,
  getActivity,
  getProjectById,
  getProjectMembers,
  updateProject,
  deleteProject,
  updateMemberRole,
} from "../controllers/project.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  createProjectValidator,
  addMembertoProjectValidator,
} from "../validators/index.js";
import {
  verifyJWT,
  requireMember,
  requireAdmin,
} from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router.post("/invitations/preview", previewInvitation);
router.post("/invitations/accept", acceptInvitation);
router
  .route("/:projectId/invitation")
  .all(requireAdmin)
  .post(createInvitation)
  .delete(revokeInvitation);

router
  .route("/:projectId/messages")
  .all(requireMember)
  .get(listMessages)
  .post(upload.array("attachments", 5), sendMessage);

router.delete("/:projectId/messages/:messageId", requireMember, deleteMessage);

router
  .route("/")
  .get(getProjects)
  .post(createProjectValidator(), validate, createProject);

router
  .route("/:projectId")
  .get(requireMember, getProjectById)
  .put(requireAdmin, createProjectValidator(), validate, updateProject)
  .delete(requireAdmin, deleteProject);

router.get("/:projectId/activity", requireMember, getActivity);

router
  .route("/:projectId/members")
  .get(requireMember, getProjectMembers)
  .post(
    requireAdmin,
    addMembertoProjectValidator(),
    validate,
    addMembersToProject,
  );

router
  .route("/:projectId/members/:userId")
  .put(requireAdmin, updateMemberRole)
  .delete(requireAdmin, deleteMember);

export default router;
