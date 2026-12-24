import mongoose from "mongoose";
import { Project } from "../models/project.models.js";
import { ProjectNote } from "../models/note.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";

const getNotes = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.exists({ _id: projectId });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const notes = await ProjectNote.find({
    project: projectId,
  })
    .populate("createdBy", "username fullName avatar")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, notes, "Notes fetched successfully"));
});

const createNote = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { content } = req.body;

  const project = await Project.exists({ _id: projectId });
  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const note = await ProjectNote.create({
    project: projectId,
    createdBy: req.user._id,
    content,
  });

  await note.populate("createdBy", "username fullName avatar");

  return res
    .status(201)
    .json(new ApiResponse(201, note, "Note created successfully"));
});

// Membership was checked on the route. The note must belong to that same project.
export const loadNote = asyncHandler(async (req, res, next) => {
  const { projectId, noteId } = req.params;
  if (!mongoose.isObjectIdOrHexString(noteId))
    throw new ApiError(400, "Invalid note ID");
  req.note = await ProjectNote.findOne({ _id: noteId, project: projectId });
  if (!req.note) throw new ApiError(404, "Note not found");
  next();
});

const getNoteById = asyncHandler(async (req, res) => {
  await req.note.populate("createdBy", "username fullName avatar");
  res.json(new ApiResponse(200, req.note, "Note fetched successfully"));
});

const updateNote = asyncHandler(async (req, res) => {
  if (typeof req.body?.content !== "string" || !req.body.content.trim())
    throw new ApiError(400, "Note content is required");
  req.note.content = req.body.content;
  await req.note.save();
  await req.note.populate("createdBy", "username fullName avatar");
  res.json(new ApiResponse(200, req.note, "Note updated successfully"));
});

const deleteNote = asyncHandler(async (req, res) => {
  await req.note.deleteOne();
  res.json(new ApiResponse(200, req.note, "Note deleted successfully"));
});

export { getNotes, createNote, getNoteById, updateNote, deleteNote };
