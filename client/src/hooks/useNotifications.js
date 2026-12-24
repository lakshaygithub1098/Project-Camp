import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { request } from '@/lib/http';
import { useAuth } from '@/hooks/useAuth';
import { normalizeApiError } from '@/lib/api-error';

export function useNotifications(onlyUnread = false) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['notifications', user?._id];
  const query = useQuery({
    queryKey: [...queryKey, onlyUnread],
    queryFn: () => request({ method: 'GET', url: onlyUnread ? '/notifications?unread=true' : '/notifications' }),
    enabled: Boolean(user?._id),
    staleTime: 0,
  });
  const change = useMutation({
    mutationFn: ({ path, method = 'PATCH' }) =>
      request({ method, url: '/notifications/' + path }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
  return {
    query,
    unread: query.data?.unread ?? 0,
    items: query.data?.items ?? [],
    markRead: (id) => change.mutate({ path: id + '/read' }),
    markAll: () => change.mutate({ path: 'read-all' }),
    remove: (id) => change.mutate({ path: id, method: 'DELETE' }),
  };
}
