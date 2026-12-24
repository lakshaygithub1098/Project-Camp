import mongoose, { Schema } from "mongoose";

const activitySchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true },
);

activitySchema.index({ project: 1, createdAt: -1, _id: -1 });
export const Activity = mongoose.model("Activity", activitySchema);
