# Week 5 · Invite a teammate, attach a file and move a task

## 1. Invite Rahul

Open **Project → Members → Create link** as an admin. Copy the link before leaving. Each project has one active link. Replacing it or selecting **Revoke active link** invalidates the old one. Anyone with a valid link can join as a regular member, so share it privately. One successful join consumes it.

Follow the request in [project.routes.js](../src/routes/project.routes.js) and [invitation.controllers.js](../src/controllers/invitation.controllers.js).

| Method | Path after /api/v1 | What happens |
| --- | --- | --- |
| POST | /projects/:projectId/invitation | Admin creates or replaces the link |
| DELETE | /projects/:projectId/invitation | Admin revokes it |
| POST | /projects/invitations/preview | Signed-in user checks the project name |
| POST | /projects/invitations/accept | Signed-in user confirms joining |

1. Node generates 32 random bytes and represents them as a 64-character hexadecimal string. The server returns the original token once. React builds the URL using the current frontend origin.
2. [Invitation](../src/models/invitation.models.js) stores the project ID, a SHA-256 hash of the token and a 24-hour expiry. The database does not need the original token.
3. When Rahul opens the link, the app remembers the invitation during login or registration. It sends the token in the request body. The server hashes it again to find the matching record. The query also requires a future expiration date. MongoDB's TTL index removes expired records in the background, which can take time.
4. Previewing the project leaves the token usable. Clicking **Join project** checks membership first. An existing member cannot accidentally use up the invitation.
5. The server calls `findOneAndDelete` with the hash and expiry. If Rahul and Aman click simultaneously, only one can get that record. The winner receives a membership with the role chosen by the server. The join also appears in project activity.

**Trade-off** — claiming the invitation and creating membership are separate database writes. If the membership write fails after the claim, an admin can generate a replacement. A transaction would make those writes succeed or fail together.

## 2. Attach a design to a task

### Cloudinary configuration

Install dependencies in both folders after cloning or pulling the update. This workspace already has them installed.

```sh
npm install
npm --prefix client install
```

Put these values in the root backend `.env` using your own Cloudinary account. Keep the API secret out of Git, frontend variables and chat. Restart the backend after changes. Set the same variables in your backend host when deploying.

```dotenv
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

With all three unset, the app uses local storage in `public/images`. For that mode, set `SERVER_URL` to the backend origin, such as `http://localhost:8000` for port 8000. With only some cloud variables set, uploading returns a configuration error. Existing local files are not migrated. Both storage modes use shareable URLs. Do not attach confidential files.

### Follow the code

1. [TaskFormModal](../client/src/components/tasks/TaskFormModal.jsx) collects files on create or edit. The service sends a multipart form with a repeated field named `attachments`.
2. [Task routes](../src/routes/task.routes.js) check authentication and role before [Multer](../src/middlewares/multer.middleware.js) parses the form. Text goes into `req.body` and file bytes into `req.files`. A single request allows five files of up to 5 MB each.
3. [saveWithAttachments](../src/utils/attachments.js) validates the task, then uploads each file. With cloud credentials configured, `upload_stream` accepts the file buffer. Cloudinary returns a secure URL, a public ID and the resource type. MongoDB stores those details plus the original name, MIME type and size.
4. The task is saved after the uploads. If the second upload fails, the helper tries to remove the first new file. Existing attachments stay on the task. Deleting a task or project also attempts to clean up files managed by this version.

**Try it** — attach a small non-sensitive image. Reload Task Details and open its link. With cloud credentials configured, check that the link is a Cloudinary URL. The automated suite simulates the cloud provider and exercises local storage separately.

## 3. Move a task to Done

Read [ProjectTasks](../client/src/pages/projects/ProjectTasks.jsx), [TaskCard](../client/src/components/tasks/TaskCard.jsx) and [useUpdateTaskStatus](../client/src/hooks/useTasks.js).

- A card is draggable and uses its task ID. Each column is droppable and uses a status such as `done`.
- When the drag ends, `active.id` tells us which task moved and `over.id` gives the destination. Dropping outside or in the same column does nothing.
- React Query saves a snapshot and moves the card immediately. The service sends a PUT request to `/api/v1/tasks/:projectId/t/:taskId` with the status field.
- Express checks the admin or project admin role. [updateTask](../src/controllers/task.controllers.js) finds the task by both project and task IDs, checks the allowed status, saves the change and records the move in activity.
- If the request fails, React Query restores the snapshot. On completion it refreshes the board and details.

The column status persists. Within each column tasks stay newest first. When a status filter hides the other columns, use the status menu. Another user's open board needs to refetch to see the change.

## Interview practice

1. Why does previewing the invitation leave it active? Link previews and opening the page should never join a project automatically.
2. Why keep a Cloudinary public ID alongside the URL? The URL serves the file. The ID and resource type identify the asset for cleanup.
3. Why can you still move a task with the status menu? Both interfaces call the same update function. Dragging is one way to select a new status.

Run `node --test test/week5.test.js` for the Week 5 API tests or `npm test` for all five weeks.
