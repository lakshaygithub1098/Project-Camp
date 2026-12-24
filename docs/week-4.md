# Week 4 · Online members, typing and notifications

Imagine Rahul has ProjectCamp open on the dashboard. He can receive a private alert about your project. When he opens its Chat tab, his name also appears in the project's online list. If he types a draft, you see his name and a typing indicator. You only see the message text once he sends it.

## 1. Two kinds of rooms

Open [chat.js](../src/chat.js). Week 3 introduced `socket.join()`. This week we use it for two purposes.

| Connection | Who gets updates? | Lifetime |
| --- | --- | --- |
| Project room | Verified members with this project chat open | While Chat is connected |
| Private inbox room | Only the signed-in user's own tabs | While signed in to the dashboard layout |

The server verifies the access token first. It derives the inbox room from the verified user ID. A project connection must also pass the project membership check. Each open Chat page uses both connections, so the inbox keeps working when you switch projects. The private socket never counts as a chat participant.

## 2. Count people instead of tabs

Open [presence.js](../src/presence.js) and read `onlineMembers`.

1. Socket.IO keeps a set of connection IDs for each room.
2. For each ID we look up the connection's `socket.data`. This holds the verified user ID, display name and typing flag.
3. A JavaScript Map uses the user ID as its key. A second tab with the same key belongs to the same person. Two different people with identical names keep their own rows.
4. `publish()` sends `presence:update` to the room. React gets the new list and renders it. On disconnect, Socket.IO has already removed that tab from the room, so we calculate the list again.

Example — Lakshay has one tab and Rahul has two. Three sockets produce two names. Closing one of Rahul's tabs leaves him online. Closing his last tab removes his name.

## 3. A typing indicator is a temporary event

Open [useProjectChat.js](../client/src/hooks/useProjectChat.js) and find `typing(active)`. While text is being entered, the browser sends at most one positive signal per second. The event contains a boolean. Draft text stays in the browser.

```js
socket.emit("typing", true);
```

The server listens using `socket.on("typing", setTyping)`. Read `setTyping` in [presence.js](../src/presence.js).

- A positive signal starts a three-second timer. A later signal cancels that timer and starts a fresh one.
- When the flag changes, the room receives an updated member list. Repeated positive signals extend the timer without another broadcast.
- Sending the message, clearing the draft or leaving the field sends false. If that event never arrives, the timeout clears the flag. Disconnecting also clears the timer.
- React filters out your own user ID. If someone has multiple tabs, any typing tab can turn their indicator on.

Why a timer? Imagine Rahul closes his laptop midway through a sentence. His browser may never send the stop event.

## 4. Save notifications so people can catch up

Start at [task.controllers.js](../src/controllers/task.controllers.js). Search for `notify(req` or `"assignment"`. Follow the call into [notify.js](../src/utils/notify.js) and the [notification model](../src/models/notification.models.js).

| What happened | Recipients |
| --- | --- |
| Added to a project | The added member |
| New task assignment or reassignment | The new assignee |
| Task comment | The assignee and task creator |
| New chat message | Project members without a connected tab in that chat |

The helper checks current membership, removes duplicates and skips the person who acted. It saves one unread row per recipient. A missed-chat alert contains the sender's username and a description. The message body stays in chat history.

Once MongoDB saves the rows, the server emits `notifications:changed` to each recipient's private room. The [bell](../client/src/components/common/NotificationBell.jsx) hears the signal and asks React Query to reload the inbox. A reconnect also triggers a refresh. If the user was offline, the saved rows are still available.

## 5. Keep the inbox private

Open [notification.routes.js](../src/routes/notification.routes.js).

| Method | URL | Purpose |
| --- | --- | --- |
| GET | /api/v1/notifications | Latest 50 items and unread count across the inbox |
| PATCH | /api/v1/notifications/:id/read | Mark one item read |
| PATCH | /api/v1/notifications/read-all | Mark all of the user's items read, including older ones |
| DELETE | /api/v1/notifications/:id | Dismiss one item |

Read the filter `{ _id: req.params.id, recipient: req.user._id }`. Both values must match. Knowing another person's notification ID cannot give you permission to change their inbox. Links open the related task, chat or project. Deleted tasks and projects have their alerts cleared, and removing a member clears that person's alerts for the project.

## Try it in two windows

1. Start the API with `npm run dev` and React with `npm --prefix client run dev`. Use two test accounts in the same project, one in a private window.
2. Open Chat in both windows. Open a second tab for Rahul. Expect two names.
3. Type without sending. In the other account watch the indicator disappear after about three seconds of inactivity.
4. Close both of Rahul's chat tabs and leave him on Dashboard. Send him a project message. Click the bell in Rahul's window and open the alert.
5. Run `node --test test/week4.test.js` to see the [integration tests](../test/week4.test.js) exercise these flows.

## Trade-offs to explain in an interview

Online means a connected chat tab. A background tab counts, even if the user is looking elsewhere. Room membership is held in one Node process. A multi-server deployment would need shared coordination. Notifications are best effort. If the alert write fails, the original task or message still succeeds and the server logs the failure.

**Practice question** — Why store a notification in MongoDB but leave typing in memory? A notification must survive a disconnect. An old typing flag becomes misleading within seconds.
