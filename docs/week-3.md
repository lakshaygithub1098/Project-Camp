# Week 3 · Your first Socket.IO group chat

Imagine Lakshay and Rahul both have the same project open. Lakshay posts “Login API is ready.” The HTTP response goes back to Lakshay. How does Rahul's screen change if he never clicked Refresh?

## 1. Start with two lines

```js
// Server
io.to(projectRoom(projectId)).emit("message:new", message);

// Browser
socket.on("message:new", message => console.log(message.content));
```

An **event** has a name and can carry data. Here the name is `message:new` and the data is a saved message. Think of `on` as registering a listener, like a button's click handler. The callback runs later, when the event arrives. Calling `emit` sends the event. The names must match.

Socket.IO is a library for two-way communication. It can use WebSocket or HTTP long-polling underneath. In this project we use the live connection for server updates. Express handles the requests to save, read and delete messages.

## 2. Start one server

Read [server.js](../src/server.js). Node's HTTP server runs Express and Socket.IO on the same port.

```js
const server = createHttpServer(app);
const io = new Server(server, options);
app.set("io", io);
```

- `app` handles familiar HTTP requests.
- `io` manages all the live connections. The options allow your frontend's origin.
- `app.set` stores the Socket.IO server so a controller can retrieve it using `req.app.get("io")`.

The backend package is `socket.io`. The React app uses `socket.io-client`. We installed the client as a backend development dependency too, so tests can connect without a browser.

## 3. Open the Chat tab

Read [chat.js](../src/chat.js) alongside [useProjectChat.js](../client/src/hooks/useProjectChat.js).

1. React starts a connection with the access token and project ID. The opening exchange is called a handshake.
2. Socket.IO runs `io.use` before accepting the connection. Express's route middleware does not automatically run for a socket. The server checks the signed token, user, project and membership. A rejected connection triggers `connect_error`.
3. After `next()`, the connection handler receives one `socket`. This represents a connected client. Two tabs for one user can have two sockets.
4. The server calls `socket.join(projectRoom(projectId))`. A room is a named group of connections. A project called App might have a room like `project:65ab...`. Only the server chooses the room after authorization.
5. The browser requests the latest 50 saved messages. When you leave the tab, React removes listeners and disconnects the socket.

## 4. Follow one message

Read [project.routes.js](../src/routes/project.routes.js), [message.controllers.js](../src/controllers/message.controllers.js) and [message.models.js](../src/models/message.models.js).

| Step | What happens |
| --- | --- |
| 1 | Lakshay's browser sends a POST with the content. |
| 2 | Express checks his JWT, membership and message length. |
| 3 | MongoDB stores the project, sender, content and timestamps. The sender comes from the verified login. |
| 4 | Mongoose populates the sender's display fields. |
| 5 | Socket.IO sends the saved message to the project's room, including Lakshay's tab. |
| 6 | Each listener updates React state. Express also returns 201 to Lakshay. |

Why save first? If the write fails, the broadcast never runs. A successful message has a database ID. The React hook uses that ID to avoid displaying the same row twice if it arrives through both history and a live event.

## 5. History, deletion and reconnecting

All routes start with `/api/v1/projects/:projectId/messages`.

| HTTP request | Purpose | Live event |
| --- | --- | --- |
| GET | Latest 50 messages in reading order | None |
| GET with `?before=<oldestId>` | Earlier messages | None |
| POST with `{"content":"Hello"}` | Save a message of 1–2,000 characters after trimming | `message:new` with the saved row |
| DELETE with `/:messageId` | Remove your own message | `message:deleted` with its ID |

The oldest ID acts as a bookmark. The next query asks for smaller IDs in this project. This single-server app uses server-generated MongoDB ObjectIds for ordering. New messages won't change the bookmark.

If Rahul goes offline, the server can still save Lakshay's messages. On reconnect, the client fetches the latest batch again. Rahul can load earlier batches if needed. When an admin removes a member, the backend disconnects that member's open project chats. Token expiry also ends the connection and the frontend tries to restore the login.

Rooms live in this server process. Running several backend instances would require additional coordination. This version does not guarantee delivery during a network failure. MongoDB supplies the saved history.

## 6. Try the demo

1. Run `npm run dev` at the repository root and `npm --prefix client run dev` in another terminal. Use a configured local database and make sure the client's API URL points to your local backend.
2. Open the frontend in a normal and a private browser window. This keeps the two logins separate. Sign in with two test accounts in the same project.
3. Open **Chat** on both sides. Wait for **Connected**. Send a message and watch the other window. Use Shift + Enter to insert a new line.
4. Close the second window. Send another message. Reopen Chat with the second account and check history.
5. Delete a message from the sender's window. Watch it disappear from both. The other account has no delete button for it.
6. Run `node --test test/week3.test.js` for the [automated chat tests](../test/week3.test.js). They use real Socket.IO clients and disposable MongoDB data.

**Interview practice** — If you removed only the line containing `emit("message:new", message)`, what would break? The message would still be saved and the sender would receive HTTP 201. Neither open tab would see it live because both use the socket event to render the new row. Loading history would reveal it.
