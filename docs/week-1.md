# Week 1 · Follow a comment from React to MongoDB

Imagine Neha opens the Login task in the Hackathon project and writes “I tested the reset link.” How does the server know who wrote it and where it belongs?

## 1. Follow the request

Open these files in order. Search for the function names as you go.

1. [CommentList](../client/src/components/tasks/CommentList.jsx) keeps the draft in React state. Submitting calls the mutation in [useComments](../client/src/hooks/useComments.js). The service sends only the text in the JSON body. The project and task IDs travel in the URL.
2. [app.js](../src/app.js) parses the JSON into `req.body` and passes requests starting with `/api/v1/tasks` to the [task router](../src/routes/task.routes.js). Express puts named URL parts in `req.params`.
3. [verifyJWT](../src/middlewares/auth.middleware.js) checks the token, loads Neha and stores her on `req.user`. This answers “Who is making this request?” A missing or invalid token returns 401.
4. In the same file, `requireMember` checks her membership and role. This answers “Can she access Hackathon?” A logged-in outsider gets 403.
5. [loadCommentTask](../src/controllers/comment.controllers.js) looks up the task using both its ID and the project ID. Otherwise, a valid membership in Hackathon could be used with a task ID from another team. No match returns 404. On success, `next()` lets Express run the next handler with the task saved on `req.task`.
6. In the same controller, `createComment` rejects blank, non-text and oversized input. It awaits the database write, records the activity and returns 201 Created. The author comes from `req.user._id`. An extra author field sent by a client has no effect.
7. React Query marks the cached comments for that task as stale and fetches the list again. That is why the new comment appears without reloading the whole page.

## 2. Read the model and query together

The [comment schema](../src/models/comment.models.js) stores a task ID, a user ID and text. Mongoose adds creation and update times through `timestamps: true`. A separate collection lets a discussion grow without enlarging the task document on every reply.

```js
const comments = await Comment.find({ task: req.task._id })
  .sort({ createdAt: 1, _id: 1 })
  .populate("createdBy", "username fullName avatar.url");
```

- `find` selects comments for this task.
- `sort` puts the oldest first. The ID breaks ties when timestamps match.
- `populate` loads the author's public profile fields for display. The stored comment still holds only the user ID.
- The compound index puts the task first and the sort fields next, matching this query.

For deletion, read `deleteComment`. All three conditions in `findOneAndDelete` must match the same row. The comment must exist, belong to this task and belong to the caller. A failed match returns 404 and leaves the data unchanged.

## 3. Explain the activity feed

Read [logActivity](../src/utils/log-activity.js), the [activity schema](../src/models/activity.models.js) and [getActivity](../src/controllers/project.controllers.js).

The task, comment and project controllers call the same helper after a successful change. An event stores the project, actor, action code and readable description. A comment event names the task without copying the discussion text. The overview fetches the newest 20 events when opened or refreshed.

The main write and the feed write are separate. If saving the feed entry fails, the server logs the error and still returns success for the original change. This avoids encouraging a retry that might create a duplicate comment. The trade-off is that a feed entry can be missing. Project deletion also uses separate cleanup queries, so a failure can leave some related records behind.

## 4. Run it and practise

Run `npm test` from the project root. [The workflow test](../test/week1.test.js) starts Express on a temporary port and uses disposable MongoDB data. It signs tokens for test users, so the login screen and email flow are outside this test.

For a manual demo, use `npm run dev` in the root and `npm --prefix client run dev` in another terminal with the local environment configured. Use a practice project.

1. Open Task Details and submit a comment with the browser Network panel open. Find the POST and the following GET. Compare their response shapes.
2. Open Project Overview. Find the event. Delete your comment and revisit the overview. Explain why the event remains.
3. Find the test that submits a different user's ID. Predict the stored author, then check the assertion.

**Interview practice** — If a teammate can already see the task, why does the API check their membership again? A client can send requests independently of the page, and the user's access might have changed since the page loaded.
