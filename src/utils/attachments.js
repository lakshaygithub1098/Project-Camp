import { v2 as cloudinary } from "cloudinary";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { extname } from "node:path";
import { ApiError } from "./api-error.js";
import mongoose from "mongoose";

// Vercel has no persistent disk. Keep small uploads outside the task document.
const uploads = () => mongoose.connection.db.collection("projectcamp_uploads");

export async function downloadAttachment(req, res) {
  const file = await uploads().findOne({ _id: req.params.id });
  if (!file) throw new ApiError(404, "Attachment not found");
  res.set("X-Content-Type-Options", "nosniff");
  res.attachment(file.name).type("application/octet-stream").send(file.bytes.buffer);
}

function cloudEnabled() {
  // The SDK can read all three credentials from one server-side URL.
  if (process.env.CLOUDINARY_URL) {
    const config = cloudinary.config(true);
    if (!config.cloud_name || !config.api_key || !config.api_secret)
      throw new ApiError(503, "Cloudinary configuration is incomplete");
    return true;
  }
  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = process.env;
  if (!cloud_name && !api_key && !api_secret) return false;
  if (!cloud_name || !api_key || !api_secret)
    throw new ApiError(503, "Cloudinary configuration is incomplete");
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  return true;
}

async function storeFile(file, folder) {
  const metadata = {
    name: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
  };
  if (!cloudEnabled()) {
    if (process.env.VERCEL) {
      const id = randomUUID();
      await uploads().insertOne({ _id: id, bytes: file.buffer, name: file.originalname });
      return {
        ...metadata,
        uploadId: id,
        url: process.env.SERVER_URL + "/api/v1/attachments/" + id,
      };
    }
    // Keep local development usable without a cloud account.
    const ext = extname(file.originalname).toLowerCase();
    const safe = [
      ".png",
      ".jpg",
      ".jpeg",
      ".webp",
      ".gif",
      ".pdf",
      ".txt",
    ].includes(ext);
    const localFile = randomUUID() + (safe ? ext : ".bin");
    await mkdir("public/images", { recursive: true });
    await writeFile("public/images/" + localFile, file.buffer);
    const base =
      process.env.SERVER_URL ||
      "http://localhost:" + (process.env.PORT || 3000);
    return { ...metadata, localFile, url: base + "/images/" + localFile };
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" },
      (error, data) => (error ? reject(error) : resolve(data)),
    );
    stream.on("error", reject);
    stream.end(file.buffer);
  });
  return {
    ...metadata,
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
  };
}

export async function removeAttachments(files) {
  for (const file of files) {
    try {
      if (file.uploadId) {
        await uploads().deleteOne({ _id: file.uploadId });
      } else if (file.publicId && cloudEnabled()) {
        await cloudinary.uploader.destroy(file.publicId, {
          resource_type: file.resourceType,
          invalidate: true,
        });
      } else if (
        file.localFile &&
        /^[a-f0-9-]{36}\.[a-z]+$/.test(file.localFile)
      ) {
        await unlink("public/images/" + file.localFile);
      }
    } catch {
      console.warn(
        "Could not clean up attachment",
        file.publicId || file.localFile,
      );
    }
  }
}

export async function saveWithAttachments(record, files = []) {
  const isChat = record.constructor.modelName === "Message";
  const folder = isChat ? "projectcamp/chat" : "projectcamp/tasks";
  // Validate before uploading. Only remove files added by this request on failure.
  try {
    await record.validate();
  } catch (error) {
    if (error.name === "ValidationError")
      throw new ApiError(
        400,
        isChat ? "Check your message" : "Check the task title, status, priority and due date",
      );
    throw error;
  }
  const added = [];
  try {
    for (const file of files) added.push(await storeFile(file, folder));
    if (added.length) record.attachments.push(...added);
    await record.save();
  } catch (error) {
    await removeAttachments(added);
    if (added.length < files.length && !(error instanceof ApiError)) {
      throw new ApiError(502, "Attachment upload failed. Please try again.");
    }
    throw error;
  }
}
