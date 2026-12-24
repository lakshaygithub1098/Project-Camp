import mongoose, { Schema } from "mongoose";

const messageSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

messageSchema.index({ project: 1, _id: -1 });
export const Message = mongoose.model("Message", messageSchema);
