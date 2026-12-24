// Socket.IO already tracks connections. Group tabs by user before broadcasting.
export function onlineMembers(io, room, visibleOnly = false) {
  const members = new Map();
  for (const socketId of io.sockets.adapter.rooms.get(room) ?? []) {
    const { userId, name, typing, visible } = io.sockets.sockets.get(socketId).data;
    if (visibleOnly && !visible) continue;
    if (!members.has(userId))
      members.set(userId, { userId, name, typing: false });
    if (typing) members.get(userId).typing = true;
  }
  return [...members.values()];
}

export function trackPresence(io, socket, room) {
  function publish() {
    io.to(room).emit("presence:update", onlineMembers(io, room));
  }

  socket.join(room);
  socket.data.typing = false;
  socket.data.visible = true;
  socket.on("chat:visible", (visible) => {
    if (typeof visible === "boolean") socket.data.visible = visible;
  });
  publish();

  let timer;
  function setTyping(typing) {
    if (typeof typing !== "boolean") return;
    clearTimeout(timer);
    // A lost stop event must not leave someone typing forever.
    if (typing) timer = setTimeout(() => setTyping(false), 3000);
    if (socket.data.typing === typing) return;
    socket.data.typing = typing;
    publish();
  }

  socket.on("typing", setTyping);
  socket.on("disconnect", () => {
    clearTimeout(timer);
    publish();
  });
}
