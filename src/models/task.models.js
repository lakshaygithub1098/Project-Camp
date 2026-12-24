import mongoose, { Schema } from "mongoose";
import { AvailableTaskStatuses, TaskStatusEnum } from "../utils/constants.js";

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    status: {
      type: String,
      enum: AvailableTaskStatuses,
      default: TaskStatusEnum.TODO,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
    },
    dueDate: {
      type: Date,
    },
    attachments: {
      type: [
        {
          url: String,
          name: String,
          publicId: String,
          resourceType: String,
          localFile: String,
          uploadId: String,
          mimetype: String,
          size: Number,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

taskSchema.index({ project: 1, createdAt: -1, _id: -1 });
taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ project: 1, updatedAt: -1, _id: -1 });

export const Task = mongoose.model("Task", taskSchema);
