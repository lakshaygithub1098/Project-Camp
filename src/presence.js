// Socket.IO already tracks connections. Group tabs by user before broadcasting.
export async function onlineMembers(io, room, visibleOnly = false) {
  const members = new Map();
  // A second tab or teammate can be connected to another server.
  const sockets = await io.in(room).fetchSockets().catch(() => io.local.in(room).fetchSockets());
  for (const { data } of sockets) {
    const { userId, name, typing, visible } = data;
    if (visibleOnly && !visible) continue;
    if (!members.has(userId))
      members.set(userId, { userId, name, typing: false });
    if (typing) members.get(userId).typing = true;
  }
  return [...members.values()];
}

export function trackPresence(io, socket, room) {
  async function publish() {
    io.to(room).emit("presence:update", await onlineMembers(io, room));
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
