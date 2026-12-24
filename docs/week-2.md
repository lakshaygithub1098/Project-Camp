# Week 2 · Dashboard, search and pagination

## 1. Trace a dashboard request

Open [app.js](../src/app.js) and find `GET /api/v1/dashboard`. Week 1's `verifyJWT` supplies `req.user._id`. Open [dashboard.controllers.js](../src/controllers/dashboard.controllers.js) and read `getDashboard` first.

- `ProjectMember.distinct("project", { user: req.user._id })` gives one copy of each project ID for this user.
- Checking those IDs against Project removes references to deleted projects.
- `summarizeTasks(projectIds)` counts the tasks for the whole team in these projects. The individual project overview reuses this function with one project ID, after the membership check in [task.routes.js](../src/routes/task.routes.js).

Imagine you belong to App and Shared.

| Project | Task | Status |
| --- | --- | --- |
| App | Login API | todo |
| App | Test API | in_progress |
| App | Documentation | done |
| Shared | Prototype | todo |
| Private | Hidden | todo |

Read this pipeline from top to bottom.

```js
const counts = await Task.aggregate([
  { $match: { project: { $in: projectIds } } },
  { $group: { _id: "$status", count: { $sum: 1 } } },
]);
```

1. `$match` keeps the four visible tasks. `$in` means the project's ID must be in our list.
2. `$group` puts rows with the same status together. Here `_id` means the group name. The expression `"$status"` reads a field from each task.
3. `$sum: 1` adds one per task. We get two todo, one in progress and one done. A status with no tasks produces no row, so the controller starts each counter at zero.
4. Pending is 2 + 1 = 3. Completion is 1 / 4 × 100 = 25%. With no tasks, the controller returns 0% to avoid dividing by zero.

The dashboard also fetches six recent tasks and five upcoming deadlines. Open tasks due before the current UTC calendar day count as overdue. Finished tasks and missing dates do not count. One HTTP request runs several database queries. The number of queries does not grow by one for every project.

## 2. Trace a task search

Open [task.controllers.js](../src/controllers/task.controllers.js) and read `buildTaskFilter` and `getTasks`.

```http
GET /api/v1/tasks/:projectId?search=login&priority=high&status=todo&page=2&limit=5
```

- `req.params.projectId` comes from the path. The membership middleware checks access.
- `req.query` holds the values after the question mark. Express receives page and limit as strings.
- The filter always includes the project ID. Title OR description can contain “login”. The priority AND status must also match. An optional `assignedTo` takes a user ID.
- Search ignores case. Escaping special characters allows literal searches such as “C++”. The board waits 300 milliseconds after typing before searching.
- The backend checks allowed statuses, priorities, IDs and page sizes. The default is 12 tasks per page, capped at 50. With no query parameters, older clients still receive the original array.

## 3. Calculate a page

Imagine 13 tasks match and the page size is 5.

| Page | Skip | Matching tasks returned |
| --- | ---: | --- |
| 1 | 0 | 1–5 |
| 2 | 5 | 6–10 |
| 3 | 10 | 11–13 |

```js
const total = await Task.countDocuments(filter);
const pages = Math.ceil(total / limit);
const items = await tasks.skip((page - 1) * limit).limit(limit);
```

The count and list use the same filter. Sorting by creation time and then ID keeps ties consistent. The board splits just this page into columns. The project tab uses the full summary, so its count stays the same when you search.

The [task indexes](../src/models/task.models.js) support project filtering, ordering and status counts. A substring search can still scan many tasks, and large skips cost more work. For a small team, this approach is straightforward. If new tasks arrive between page requests, the page boundaries can move.

## 4. Check your understanding

Run `npm test`. Open [week2.test.js](../test/week2.test.js) to see the example projects above. The test database is temporary.

- Why does a search for “login” return two rows? Read the second task's description.
- What happens if the shared Prototype becomes done? Completion rises to 50%, pending drops to two.
- With 26 matches and 12 per page, what does page 3 return? Skip 24 and return the last two.
- In the browser, open Network, visit Dashboard, then search in a project's Tasks tab. Compare the summary object with the paginated response. Watch how the URL changes when you select a priority.
