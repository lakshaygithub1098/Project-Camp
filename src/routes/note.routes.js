import { Router } from "express";
import {
  loadNote,
  createNote,
  deleteNote,
  getNoteById,
  getNotes,
  updateNote,
} from "../controllers/note.controllers.js";
import {
  verifyJWT,
  requireMember,
  requireAdmin,
} from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/:projectId")
  .get(requireMember, getNotes)
  .post(requireAdmin, createNote);

router
  .route("/:projectId/n/:noteId")
  .get(requireMember, loadNote, getNoteById)
  .put(requireAdmin, loadNote, updateNote)
  .delete(requireAdmin, loadNote, deleteNote);

export default router;
