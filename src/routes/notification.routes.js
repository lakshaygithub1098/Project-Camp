import { Router } from "express";
import mongoose from "mongoose";
import { Notification } from "../models/notification.models.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import { refreshInbox } from "../utils/notify.js";

const router = Router();
router.use(verifyJWT);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const recipient = req.user._id;
    const filter = { recipient };
    if (req.query.unread === "true") filter.read = false;
    const items = await Notification.find(filter)
      .sort({ _id: -1 })
      .limit(50)
      .populate("project", "name");
    const unread = await Notification.countDocuments({
      recipient,
      read: false,
    });
    res.json(new ApiResponse(200, { items, unread }, "Notifications loaded"));
  }),
);

router.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { read: true },
    );
    refreshInbox(req.app.get("io"), req.user._id);
    res.json(new ApiResponse(200, null, "All notifications marked read"));
  }),
);

router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id))
    return next(new ApiError(400, "Invalid notification ID"));
  next();
});

router.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { read: true },
    );
    if (!item) throw new ApiError(404, "Notification not found");
    refreshInbox(req.app.get("io"), req.user._id);
    res.json(new ApiResponse(200, null, "Notification marked read"));
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const item = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user._id,
    });
    if (!item) throw new ApiError(404, "Notification not found");
    refreshInbox(req.app.get("io"), req.user._id);
    res.json(new ApiResponse(200, null, "Notification deleted"));
  }),
);

export default router;
