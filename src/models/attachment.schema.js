import { Schema } from "mongoose";

export const attachmentSchema = new Schema({
  url: String,
  name: String,
  publicId: String,
  resourceType: String,
  localFile: String,
  uploadId: String,
  mimetype: String,
  size: Number,
});
