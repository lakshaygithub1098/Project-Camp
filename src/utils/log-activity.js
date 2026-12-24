import { Activity } from "../models/activity.models.js";

export async function logActivity(project, actor, action, description) {
  try {
    await Activity.create({ project, actor, action, description });
  } catch (error) {
    // The main change already succeeded. A failed feed entry must not trigger a retry.
    console.error("Could not record activity", action, error.message);
  }
}
