import { useEffect, useRef, useState } from 'react';
import { createLiveSocket } from '@/lib/live-socket';
import { chatService } from '@/services/chat.service';

// The same message can arrive through history and a live event.
function mergeMessages(current, incoming) {
  const byId = new Map(current.map((message) => [message._id, message]));
  for (const message of incoming) byId.set(message._id, message);
  return [...byId.values()].sort((a, b) => a._id.localeCompare(b._id));
}

export function useProjectChat(projectId) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('Connecting…');
  const [attempt, setAttempt] = useState(0);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const session = useRef(null);
  const [members, setMembers] = useState([]);
  const connection = useRef(null);
  const lastTyping = useRef(0);

  function typing(active) {
    const socket = connection.current;
    if (!socket?.connected) return;
    // Send at most one heartbeat per second while someone is typing.
    if (active && Date.now() - lastTyping.current < 1000) return;
    lastTyping.current = active ? Date.now() : 0;
    socket.emit('typing', active);
  }

  useEffect(() => {
    const { socket, close } = createLiveSocket({ projectId }, setStatus);
    connection.current = socket;
    function reportVisibility() {
      if (socket.connected) socket.emit('chat:visible', !document.hidden);
    }
    document.addEventListener('visibilitychange', reportVisibility);
    socket.on('presence:update', setMembers);
    socket.on('connect', async () => {
      reportVisibility();
      // Reload after reconnecting to catch messages sent while offline.
      const current = { deleted: new Set(), before: null };
      session.current = current;
      setMessages([]);
      setHasOlder(false);
      setLoadingOlder(false);
      setStatus('Loading history…');
      try {
        const rows = await chatService.history(projectId);
        if (session.current !== current) return;
        current.before = rows[0]?._id;
        setMessages((live) =>
          mergeMessages(
            live,
            rows.filter((row) => !current.deleted.has(row._id)),
          ),
        );
        setHasOlder(rows.length === 50);
        setStatus('Connected');
      } catch {
        if (session.current === current) setStatus('Could not load chat');
      }
    });
    socket.on('message:new', (message) => {
      setMessages((previous) => mergeMessages(previous, [message]));
    });
    socket.on('message:deleted', (id) => {
      session.current?.deleted.add(id);
      setMessages((previous) => previous.filter((message) => message._id !== id));
    });
    socket.on('chat:removed', () => {
      session.current = null;
      setMessages([]);
      setHasOlder(false);
      setStatus('Chat access removed');
    });
    socket.on('disconnect', (reason) => {
      setMembers([]);
      session.current = null;
      if (reason !== 'io server disconnect') setStatus('Reconnecting…');
    });

    socket.connect();
    return () => {
      document.removeEventListener('visibilitychange', reportVisibility);
      connection.current = null;
      session.current = null;
      close();
    };
  }, [projectId, attempt]);

  async function loadOlder() {
    const current = session.current;
    if (!current?.before || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const rows = await chatService.history(projectId, current.before);
      if (session.current !== current) return;
      current.before = rows[0]?._id;
      setMessages((live) =>
        mergeMessages(
          live,
          rows.filter((row) => !current.deleted.has(row._id)),
        ),
      );
      setHasOlder(rows.length === 50);
    } finally {
      if (session.current === current) setLoadingOlder(false);
    }
  }
  return {
    members,
    typing,
    messages,
    status,
    hasOlder,
    loadingOlder,
    loadOlder,
    retry: () => setAttempt((n) => n + 1),
  };
}
