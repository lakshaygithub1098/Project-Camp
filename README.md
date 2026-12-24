# ProjectCamp

A collaborative project management app (simplified Jira/Trello) built with React, JavaScript, Express, and MongoDB.

## Live Deployment

| Service | URL | Host |
|---|---|---|
| **Frontend** (React + Vite) | https://project-camp-fnza.vercel.app | Vercel |
| **Backend API** (Express + MongoDB) | https://projectcamp-workspace-api.vercel.app | Vercel |
| **Database** | MongoDB Atlas | Atlas free tier |

**[Open the app →](https://project-camp-fnza.vercel.app)**

The API is mounted at `/api/v1` — health check: [`/api/v1/healthcheck`](https://projectcamp-workspace-api.vercel.app/api/v1/healthcheck)

> Chat uses WebSocket connections. Socket.IO reconnects when a Vercel function reaches its time limit.

## Running Locally

| Server | URL |
|---|---|
| Backend | http://localhost:8000 |
| Frontend | http://localhost:5173 |

Point `client/.env` at `VITE_API_BASE_URL=http://localhost:8000/api/v1` to develop against a local backend instead of the hosted one.

For testing on another laptop on trusted Wi-Fi, run `npm run dev` and `npm --prefix client run dev:lan` on the host. Open `http://<host-Wi-Fi-IPv4>:5173/register` on the other device. Vite forwards API and Socket.IO requests to the local backend. Check `/api/v1/healthcheck` on the same frontend address if signup fails. Use test credentials on local HTTP.

---

## How the backend works

A project is the shared space for a team. Each project has its own tasks, members, chat and notes. The dashboard summarizes work across projects. The Inbox holds each user's private notifications.

### 1. Who can change a task?

Open [task routes](src/routes/task.routes.js) and [auth middleware](src/middlewares/auth.middleware.js) together.

1. Express runs `verifyJWT` to identify the signed-in user. A missing or invalid login returns **401**.
2. The permission middleware looks up the user's membership for the project in the URL. A user can have different roles in different projects. Insufficient permission returns **403**.
3. The controller looks up the task using both its ID and the project ID. A task outside that project returns **404**.

| Middleware | Allowed roles | Example |
|---|---|---|
| `requireMember` | All project members | Read tasks and notes, add a comment |
| `requireTaskManager` | Admin and project admin | Create, move or delete tasks |
| `requireAdmin` | Admin | Invite people, change roles or edit notes |

The UI hides unavailable actions. Express enforces the rules even when a request comes directly from an API client.

### 2. What happens when I move a card?

Drag a task to **Done**, then reload the page.

1. The [board](client/src/pages/projects/ProjectTasks.jsx) sends the new status to `PUT /api/v1/tasks/:projectId/t/:taskId`.
2. After the permission checks, [updateTask](src/controllers/task.controllers.js) validates the status, saves the task and records the change in project activity.
3. The next board request reads the saved status from MongoDB. The [dashboard](src/controllers/dashboard.controllers.js) groups tasks by status to calculate completion.

For a task detail view, `getTaskById` loads one task and its subtasks. Mongoose `populate` replaces user IDs with selected profile fields. This uses several small queries. The dashboard still uses MongoDB aggregation for counting many tasks.

### 3. How does a teammate receive a message?

Open the same project in two accounts. Send a message while both are in Chat. Then leave Chat in the second account and send another message.

1. The [message controller](src/controllers/message.controllers.js) saves the message in MongoDB over HTTP. This provides history after a reload.
2. [Socket.IO](src/chat.js) sends the saved message to connected members in the project's room.
3. [notify](src/utils/notify.js) saves an alert for teammates without a visible chat tab. It tells each recipient's private socket room to refresh the Inbox. The sender is excluded.

### Tests and deeper walkthroughs

Run `npm test` from the repository root. Tests use a disposable MongoDB instance. The first run may download a MongoDB binary. [Project access tests](test/project-access.test.js) show how different roles and project boundaries are checked.

- [Comments and activity](docs/week-1.md)
- [Dashboard, search and pagination](docs/week-2.md)
- [Chat and message history](docs/week-3.md)
- [Presence, typing and notifications](docs/week-4.md)
- [Invitations, attachments and Kanban](docs/week-5.md)

## Configuration

### Production (set in the Vercel backend project)
```bash
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/projectcamp?retryWrites=true&w=majority
ACCESS_TOKEN_SECRET=<your-generated-secret>
REFRESH_TOKEN_SECRET=<your-generated-secret>
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_EXPIRY=10d
CORS_ORIGIN=https://project-camp-fnza.vercel.app
SERVER_URL=https://projectcamp-workspace-api.vercel.app
FORGOT_PASSWORD_REDIRECT_URL=https://project-camp-fnza.vercel.app/reset-password
# Without SMTP credentials the app skips email delivery.
```

`CORS_ORIGIN` must match the Vercel URL exactly, with no trailing slash, or the browser blocks every request.

### Production frontend (set in the Vercel dashboard)
```bash
VITE_API_BASE_URL=https://projectcamp-workspace-api.vercel.app/api/v1
```

Vercel's **Root Directory** must be set to `client`, since the frontend lives in a subfolder of this repo.

### Local (`.env` at the repo root, `client/.env` for the frontend)
```bash
PORT=8000
CORS_ORIGIN=http://localhost:5173
SERVER_URL=http://localhost:8000
FORGOT_PASSWORD_REDIRECT_URL=http://localhost:5173/reset-password
```
```bash
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

**`.gitignore`** (backend root, prevents credential leaks)

**`.env.example`** (committable template with secrets blanked)

---

## Limitations

- Password reset emails require SMTP credentials. New accounts can sign in immediately.
- Project activity shows recent changes. Older changes are not backfilled.
- Profile details are read-only. Users can change their passwords.
- See the deployment notes below for attachment storage and hosting limitations.

## Running It Yourself

```bash
# Backend (repo root)
npm install
npm run dev

# Frontend (separate terminal)
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

---

## First-Time Usage

Open the [live app](https://project-camp-fnza.vercel.app) (or http://localhost:5173 if running locally).

1. Click **Register** and create an account.
2. Sign in and create a project. The creator becomes its admin.
3. Invite another account through **Members**. Assign a task, move it on the board and check **Overview** for the change.
4. Open **Chat** and click the paperclip to attach up to five files (4 MB total) with an optional caption. Any project member can send files. Anyone with a file link can open it.

---

## Deployment

Two Vercel projects build from the same GitHub main branch.

1. **Backend** — use the repository root with the Other preset. [vercel.json](vercel.json) routes HTTP and Socket.IO to [api/index.js](api/index.js). Set the Atlas URI, JWT secrets and expiries, server URL, frontend origin and reset URL in the backend environment. Check [API health](https://projectcamp-workspace-api.vercel.app/api/v1/healthcheck).
2. **Frontend** — use the Vite preset with root directory `client`. Set `VITE_API_BASE_URL=https://projectcamp-workspace-api.vercel.app/api/v1` before building. Never put backend secrets in the frontend environment.
3. **Chat** — the Socket.IO MongoDB adapter uses Atlas change streams to relay events between instances. Temporary events expire after two minutes. Message history lives in a separate collection.
4. **Uploads** — set `CLOUDINARY_URL` as a sensitive backend variable and redeploy to store new uploads in Cloudinary. Without it or the three separate credentials, Vercel saves small files in Atlas and local development uses disk. The hosted form limits uploads to 4 MB total per save. Anyone with an attachment URL can download it.
5. **Email** — configure an SMTP provider for password resets. Registration also works without SMTP.
