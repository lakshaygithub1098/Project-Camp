import mongoose, { Schema } from "mongoose";

const commentSchema = new Schema(
  {
    task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

commentSchema.index({ task: 1, createdAt: 1, _id: 1 });
export const Comment = mongoose.model("Comment", commentSchema);
