import mongoose, { Schema } from "mongoose";

const invitationSchema = new Schema({
  project: {
    type: Schema.Types.ObjectId,
    ref: "Project",
    required: true,
    unique: true,
  },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const Invitation = mongoose.model("Invitation", invitationSchema);
