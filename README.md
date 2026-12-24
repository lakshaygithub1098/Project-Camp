# ProjectCamp

A collaborative project management app (simplified Jira/Trello) built with React, JavaScript, Express, and MongoDB.

## Live Deployment

| Service | URL | Host |
|---|---|---|
| **Frontend** (React + Vite) | https://project-camp-fnza.vercel.app | Vercel |
| **Backend API** (Express + MongoDB) | https://project-camp-server.onrender.com | Render |
| **Database** | MongoDB Atlas | Atlas free tier |

**[Open the app →](https://project-camp-fnza.vercel.app)**

The API is mounted at `/api/v1` — health check: [`/api/v1/healthcheck`](https://project-camp-server.onrender.com/api/v1/healthcheck)

> The Render free tier sleeps after 15 minutes of inactivity. The first request after a sleep takes 30–60 seconds to wake the server; subsequent requests are fast.

## Running Locally

| Server | URL |
|---|---|
| Backend | http://localhost:8000 |
| Frontend | http://localhost:5173 |

Point `client/.env` at `VITE_API_BASE_URL=http://localhost:8000/api/v1` to develop against a local backend instead of the hosted one.

For testing on another laptop on trusted Wi-Fi, run `npm run dev` and `npm --prefix client run dev:lan` on the host. Open `http://<host-Wi-Fi-IPv4>:5173/register` on the other device. Vite forwards API and Socket.IO requests to the local backend. Check `/api/v1/healthcheck` on the same frontend address if signup fails. Use test credentials on local HTTP. Missing Mailtrap credentials skip verification mail without blocking signup.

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

### Production (set in the Render dashboard)
```bash
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/projectcamp?retryWrites=true&w=majority
ACCESS_TOKEN_SECRET=<your-generated-secret>
REFRESH_TOKEN_SECRET=<your-generated-secret>
CORS_ORIGIN=https://project-camp-fnza.vercel.app
SERVER_URL=https://project-camp-server.onrender.com
FORGOT_PASSWORD_REDIRECT_URL=https://project-camp-fnza.vercel.app/reset-password
# Mailtrap left blank — mail sends will log failures but not crash
```

`CORS_ORIGIN` must match the Vercel URL exactly, with no trailing slash, or the browser blocks every request.

### Production frontend (set in the Vercel dashboard)
```bash
VITE_API_BASE_URL=https://project-camp-server.onrender.com/api/v1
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

- Verification and reset emails require mail credentials. Local registration can succeed without sending email.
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
4. Open **Chat** to send a message. Open **Notes** in that project to record a decision.

---

## Deployment

Already deployed — backend on Render, frontend on Vercel. Both read config from environment variables, so no code changes are needed between local and production. The steps below document how it was set up, in case you need to redeploy or fork it.

### 1. Backend — Render

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Web Service** → connect this GitHub repo.
2. Render reads [render.yaml](render.yaml) and prefills: runtime Node, build `npm install`, start `node src/index.js`, health check `/api/v1/healthcheck`. Leave **Root Directory** blank.
3. Add the secret env vars (the ones marked `sync: false`):

   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string |
   | `ACCESS_TOKEN_SECRET` | fresh 64-byte hex |
   | `REFRESH_TOKEN_SECRET` | a different 64-byte hex |
   | `CORS_ORIGIN` | `https://project-camp-fnza.vercel.app` |
   | `SERVER_URL` | `https://project-camp-server.onrender.com` |
   | `FORGOT_PASSWORD_REDIRECT_URL` | `https://project-camp-fnza.vercel.app/reset-password` |
   | `MAILTRAP_SMTP_USER` / `_PASS` | leave blank unless using Mailtrap |

   Generate secrets with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
4. In **Atlas → Network Access**, add `0.0.0.0/0`. Render's free tier has no static outbound IP, so an IP allowlist will otherwise reject every connection.
5. Deploy, then verify: `curl https://project-camp-server.onrender.com/api/v1/healthcheck`

`CORS_ORIGIN` is a chicken-and-egg with step 2 — set it to a placeholder now and correct it once Vercel gives you the real URL.

### 2. Frontend — Vercel

1. [vercel.com/new](https://vercel.com/new) → import this repo.
2. Set **Root Directory** to `client`. Vercel then auto-detects Vite (build `npm run build`, output `dist`).
3. Add one env var: `VITE_API_BASE_URL` = `https://project-camp-server.onrender.com/api/v1` — the `/api/v1` suffix is required.
4. Deploy. [client/vercel.json](client/vercel.json) rewrites all paths to `index.html` so React Router deep links survive a refresh.

Vite inlines `VITE_*` vars at build time, so changing this value requires a redeploy, not just a restart.

### 3. Close the loop

Go back to Render and set `CORS_ORIGIN` to `https://project-camp-fnza.vercel.app` (no trailing slash). Render restarts automatically. Without this the browser blocks every request.

### Free-tier caveats

- Render free services sleep after ~15 min idle; the first request then takes 30–60s. Expect a slow first load.
- For persistent new attachments, configure the three Cloudinary variables in the backend environment. Without them, files use local disk and may disappear after a deployment. Attachment URLs are public to anyone who has the link.

## Production Checklist (When You Deploy)

- [ ] Generate fresh JWT secrets for production
- [ ] Switch `MONGO_URI` to a dedicated production cluster
- [ ] Replace Mailtrap with a real email service (SendGrid, AWS SES, Mailgun)
- [ ] Set `NODE_ENV=production` and `CORS_ORIGIN` to your deployed frontend URL
- [ ] Review dependency audit results before deploying
- [ ] Add a reverse proxy (nginx) and HTTPS certificates
- [ ] Consider an `.nvmrc` or `engines` field to lock Node version (currently running 25.8.1)
