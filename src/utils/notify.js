import { Notification } from "../models/notification.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { projectRoom } from "../chat.js";
import { onlineMembers } from "../presence.js";

export function refreshInbox(io, userId) {
  io.to("inbox:" + String(userId).toLowerCase()).emit("notifications:changed");
}

// The project action has already succeeded. A notification failure shouldn't
// make the user submit the same task, comment or message a second time.
export async function notify(req, type, text, recipients, task) {
  try {
    const project = req.params.projectId;
    const io = req.app.get("io");
    const filter = { project };
    if (type !== "chat") filter.user = { $in: recipients.filter(Boolean) };
    const members = await ProjectMember.distinct("user", filter);
    const skip = new Set([String(req.user._id)]);
    if (type === "chat") {
      // Skip a member only if at least one of their chat tabs is visible.
      for (const member of await onlineMembers(io, projectRoom(project), true))
        skip.add(member.userId);
    }
    const rows = members
      .filter((id) => !skip.has(String(id)))
      .map((recipient) => ({
        recipient,
        project,
        task,
        type,
        text: `@${req.user.username} ${text}`,
      }));
    if (!rows.length) return;
    await Notification.insertMany(rows);
    for (const row of rows) refreshInbox(io, row.recipient);
  } catch (error) {
    console.error("Could not save notification", error.message);
  }
}

export async function clearNotifications(req, filter) {
  const io = req.app.get("io");
  const recipients = await Notification.distinct("recipient", filter);
  await Notification.deleteMany(filter);
  for (const recipient of recipients) refreshInbox(io, recipient);
}
