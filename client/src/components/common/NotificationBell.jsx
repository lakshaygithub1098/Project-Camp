import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { createLiveSocket } from '@/lib/live-socket';

export function NotificationBell() {
  const { user } = useAuth();
  const client = useQueryClient();
  const { unread } = useNotifications();
  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;
    const { socket, close } = createLiveSocket({ inbox: true });
    const refresh = () => client.invalidateQueries({ queryKey: ['notifications', userId] });
    socket.on('connect', refresh);
    socket.on('notifications:changed', refresh);
    socket.connect();
    return close;
  }, [client, userId]);

  return (
    <Link
      to="/notifications"
      aria-label={`Notifications, ${unread} unread`}
      className="relative grid h-9 w-9 place-items-center rounded-md text-white/90 hover:bg-white/15 hover:text-white"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {unread > 0 && (
        <span className="absolute right-0 top-0 rounded-full bg-[#e01e5a] px-1.5 text-[11px] font-bold text-white">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}
